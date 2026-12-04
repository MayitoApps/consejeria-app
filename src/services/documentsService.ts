import {
  collection,
  doc,
  addDoc,
  deleteDoc,
  query,
  orderBy,
  onSnapshot
} from 'firebase/firestore';
import {
  ref,
  uploadBytesResumable,
  getDownloadURL,
  deleteObject
} from 'firebase/storage';
import { db, storage, isFirebaseConfigured } from '../config/firebase';
import { DocumentTopic } from '../types';

const DOCUMENTS_COLLECTION = 'documents';

/**
 * Sube un archivo a Firebase Storage reportando porcentaje de progreso.
 */
const uploadFileWithProgress = (
  storagePath: string,
  file: File,
  onProgress?: (pct: number) => void
): Promise<string> => {
  return new Promise((resolve, reject) => {
    if (!storage) {
      reject(new Error('Firebase Storage no está inicializado.'));
      return;
    }
    const fileRef = ref(storage, storagePath);
    const task = uploadBytesResumable(fileRef, file, {
      contentType: file.type || undefined
    });

    task.on(
      'state_changed',
      (snapshot) => {
        if (onProgress && snapshot.totalBytes > 0) {
          const pct = Math.round((snapshot.bytesTransferred / snapshot.totalBytes) * 100);
          onProgress(pct);
        }
      },
      (error) => reject(error),
      async () => {
        try {
          const url = await getDownloadURL(task.snapshot.ref);
          resolve(url);
        } catch (err) {
          reject(err);
        }
      }
    );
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
 * Sube el PDF y el audio a Firebase Storage y registra el tema en Firestore.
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
  if (!isFirebaseConfigured || !db || !storage) {
    throw new Error('Firebase Firestore o Storage no están configurados.');
  }

  const folderId = `doc_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  const safePdfName = pdfFile.name.replace(/[^a-zA-Z0-9._-]/g, '_');
  const safeAudioName = audioFile.name.replace(/[^a-zA-Z0-9._-]/g, '_');

  const pdfStoragePath = `documents/${folderId}/pdf_${safePdfName}`;
  const audioStoragePath = `documents/${folderId}/audio_${safeAudioName}`;

  const pdfUrl = await uploadFileWithProgress(pdfStoragePath, pdfFile, (pct) => {
    onProgress?.('pdf', pct);
  });

  const audioUrl = await uploadFileWithProgress(audioStoragePath, audioFile, (pct) => {
    onProgress?.('audio', pct);
  });

  onProgress?.('saving', 100);
  const now = new Date().toISOString();

  const docRef = await addDoc(collection(db, DOCUMENTS_COLLECTION), {
    title: title.trim(),
    description: description?.trim() || '',
    category: category?.trim() || 'Enseñanza Pastoral',
    pdfUrl,
    pdfFileName: pdfFile.name,
    pdfSizeBytes: pdfFile.size,
    pdfStoragePath,
    audioUrl,
    audioFileName: audioFile.name,
    audioDurationSec: audioDurationSec || 0,
    audioStoragePath,
    createdBy,
    createdAt: now,
    updatedAt: now
  });

  return docRef.id;
};

/**
 * Elimina un tema de Firestore y sus archivos asociados en Storage.
 */
export const deleteDocumentTopic = async (item: DocumentTopic): Promise<void> => {
  if (!isFirebaseConfigured || !db) return;

  await deleteDoc(doc(db, DOCUMENTS_COLLECTION, item.id));

  if (storage) {
    const deleteTasks: Promise<void>[] = [];
    if (item.pdfStoragePath) {
      deleteTasks.push(deleteObject(ref(storage, item.pdfStoragePath)).catch(() => {}));
    }
    if (item.audioStoragePath) {
      deleteTasks.push(deleteObject(ref(storage, item.audioStoragePath)).catch(() => {}));
    }
    await Promise.all(deleteTasks);
  }
};
