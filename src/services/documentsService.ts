import {
  collection,
  doc,
  addDoc,
  deleteDoc,
  query,
  orderBy,
  onSnapshot
} from 'firebase/firestore';
import { db, isFirebaseConfigured } from '../config/firebase';
import { DocumentTopic } from '../types';

const DOCUMENTS_COLLECTION = 'documents';
const CLOUDINARY_CLOUD_NAME = import.meta.env.VITE_CLOUDINARY_CLOUD_NAME || 'nv7j9cfw';
const CLOUDINARY_UPLOAD_PRESET = import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET || 'ancla_docs';

/**
 * Sube un archivo a Cloudinary mediante preset unsigned reportando progreso en tiempo real.
 */
const uploadToCloudinary = (
  file: File,
  resourceType: 'auto' | 'raw' | 'video',
  onProgress?: (pct: number) => void
): Promise<{ secureUrl: string; publicId: string }> => {
  return new Promise((resolve, reject) => {
    if (!CLOUDINARY_CLOUD_NAME || !CLOUDINARY_UPLOAD_PRESET) {
      reject(new Error('Cloudinary no está configurado.'));
      return;
    }

    const url = `https://api.cloudinary.com/v1_1/${CLOUDINARY_CLOUD_NAME}/${resourceType}/upload`;
    const formData = new FormData();
    formData.append('file', file);
    formData.append('upload_preset', CLOUDINARY_UPLOAD_PRESET);

    const xhr = new XMLHttpRequest();
    xhr.open('POST', url, true);

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable && onProgress) {
        const pct = Math.round((event.loaded / event.total) * 100);
        onProgress(pct);
      }
    };

    xhr.onload = () => {
      try {
        const res = JSON.parse(xhr.responseText);
        if (xhr.status >= 200 && xhr.status < 300 && res.secure_url) {
          resolve({
            secureUrl: res.secure_url,
            publicId: res.public_id || ''
          });
        } else {
          const msg = res?.error?.message || `Error al subir archivo (${xhr.status})`;
          reject(new Error(msg));
        }
      } catch {
        reject(new Error(`Respuesta inválida de Cloudinary (${xhr.status})`));
      }
    };

    xhr.onerror = () => reject(new Error('Error de red al subir el archivo a Cloudinary.'));
    xhr.send(formData);
  });
};

/**
 * Escucha en tiempo real la lista de temas/documentos.
 */
export const subscribeToDocuments = (
  callback: (docs: DocumentTopic[]) => void,
  onError?: (err: Error) => void
): (() => void) => {
  if (!isFirebaseConfigured || !db) {
    callback([]);
    return () => {};
  }

  try {
    const q = query(collection(db, DOCUMENTS_COLLECTION), orderBy('createdAt', 'desc'));
    return onSnapshot(
      q,
      (snapshot) => {
        const items: DocumentTopic[] = snapshot.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<DocumentTopic, 'id'>)
        }));
        callback(items);
      },
      (err) => {
        console.error('Error al escuchar documentos:', err);
        if (onError) onError(err);
      }
    );
  } catch (err: any) {
    console.error('Error al inicializar suscripción de documentos:', err);
    if (onError) onError(err);
    return () => {};
  }
};

export interface CreateDocumentInput {
  title: string;
  description?: string;
  category?: string;
  pdfFile: File;
  audioFile: File;
  audioDurationSec?: number;
  createdBy: string;
  onProgress?: (stage: 'pdf' | 'audio' | 'saving', pct: number) => void;
}

/**
 * Sube el PDF y el audio a Cloudinary y registra el tema en Firestore.
 */
export const createDocumentTopic = async ({
  title,
  description,
  category,
  pdfFile,
  audioFile,
  audioDurationSec,
  createdBy,
  onProgress
}: CreateDocumentInput): Promise<string> => {
  if (!isFirebaseConfigured || !db) {
    throw new Error('Firebase Firestore no está configurado.');
  }

  const pdfUpload = await uploadToCloudinary(pdfFile, 'auto', (pct) => {
    onProgress?.('pdf', pct);
  });

  const audioUpload = await uploadToCloudinary(audioFile, 'video', (pct) => {
    onProgress?.('audio', pct);
  });

  onProgress?.('saving', 100);
  const now = new Date().toISOString();

  const docRef = await addDoc(collection(db, DOCUMENTS_COLLECTION), {
    title: title.trim(),
    description: description?.trim() || '',
    category: category?.trim() || 'Enseñanza Pastoral',
    pdfUrl: pdfUpload.secureUrl,
    pdfFileName: pdfFile.name,
    pdfSizeBytes: pdfFile.size,
    pdfStoragePath: pdfUpload.publicId,
    audioUrl: audioUpload.secureUrl,
    audioFileName: audioFile.name,
    audioDurationSec: audioDurationSec || 0,
    audioStoragePath: audioUpload.publicId,
    createdBy,
    createdAt: now,
    updatedAt: now
  });

  return docRef.id;
};

/**
 * Elimina un tema de Firestore.
 */
export const deleteDocumentTopic = async (item: DocumentTopic): Promise<void> => {
  if (!isFirebaseConfigured || !db) return;
  await deleteDoc(doc(db, DOCUMENTS_COLLECTION, item.id));
};
