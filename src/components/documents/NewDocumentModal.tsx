import React, { useState, useEffect } from 'react';
import { X, Upload, FileText, Music, Save, AlertCircle, CheckCircle2, Edit3 } from 'lucide-react';
import { DocumentTopic } from '../../types';
import { createDocumentTopic, updateDocumentTopic } from '../../services/documentsService';

interface NewDocumentModalProps {
  isOpen: boolean;
  onClose: () => void;
  userEmail: string;
  initialData?: DocumentTopic | null;
}

const CATEGORIES = [
  'Enseñanza Pastoral',
  'Consejería Bíblica',
  'Matrimonio y Familia',
  'Discipulado',
  'Estudio Exegético',
  'Recursos Prácticos'
];

const formatBytes = (bytes: number): string => {
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
};

const formatDuration = (sec: number): string => {
  if (!sec) return '';
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${s.toString().padStart(2, '0')} min`;
};

export const NewDocumentModal: React.FC<NewDocumentModalProps> = ({
  isOpen,
  onClose,
  userEmail,
  initialData
}) => {
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState(CATEGORIES[0]);
  const [description, setDescription] = useState('');
  const [pdfFile, setPdfFile] = useState<File | null>(null);
  const [audioFile, setAudioFile] = useState<File | null>(null);
  const [audioDurationSec, setAudioDurationSec] = useState<number>(0);

  const [isSaving, setIsSaving] = useState(false);
  const [uploadStatus, setUploadStatus] = useState<string>('');
  const [uploadPct, setUploadPct] = useState<number>(0);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const isEditMode = Boolean(initialData);

  useEffect(() => {
    if (!isOpen) return;
    if (initialData) {
      setTitle(initialData.title || '');
      setCategory(initialData.category || CATEGORIES[0]);
      setDescription(initialData.description || '');
      setPdfFile(null);
      setAudioFile(null);
      setAudioDurationSec(initialData.audioDurationSec || 0);
      setErrorMsg(null);
    } else {
      setTitle('');
      setCategory(CATEGORIES[0]);
      setDescription('');
      setPdfFile(null);
      setAudioFile(null);
      setAudioDurationSec(0);
      setErrorMsg(null);
    }
    setUploadStatus('');
    setUploadPct(0);
  }, [isOpen, initialData]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isSaving) onClose();
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, isSaving, onClose]);

  if (!isOpen) return null;

  const handlePdfChange = (file: File | null) => {
    setErrorMsg(null);
    if (!file) return;
    if (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) {
      setErrorMsg('El archivo seleccionado debe ser un PDF válido (.pdf).');
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setErrorMsg('El PDF no debe superar los 10 MB en el plan gratuito.');
      return;
    }
    setPdfFile(file);
  };

  const handleAudioChange = (file: File | null) => {
    setErrorMsg(null);
    if (!file) return;
    if (!file.type.startsWith('audio/') && !/\.(mp3|m4a|wav|ogg|aac)$/i.test(file.name)) {
      setErrorMsg('El archivo seleccionado debe ser un audio válido (.mp3, .m4a, .wav, .ogg).');
      return;
    }
    if (file.size > 100 * 1024 * 1024) {
      setErrorMsg('El audio no debe superar los 100 MB.');
      return;
    }
    setAudioFile(file);

    const objUrl = URL.createObjectURL(file);
    const audio = new Audio(objUrl);
    audio.onloadedmetadata = () => {
      if (Number.isFinite(audio.duration)) {
        setAudioDurationSec(Math.round(audio.duration));
      }
      URL.revokeObjectURL(objUrl);
    };
    audio.onerror = () => URL.revokeObjectURL(objUrl);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!title.trim()) {
      setErrorMsg('Por favor escribe el título del tema.');
      return;
    }

    const hasPdf = Boolean(pdfFile || initialData?.pdfUrl);
    const hasAudio = Boolean(audioFile || initialData?.audioUrl);

    if (!hasPdf && !hasAudio) {
      setErrorMsg('Debes subir al menos un documento PDF o un archivo de audio.');
      return;
    }

    try {
      setIsSaving(true);
      const onProgress = (stage: 'pdf' | 'audio' | 'saving', pct: number) => {
        setUploadPct(pct);
        if (stage === 'pdf') setUploadStatus(`Subiendo documento PDF... ${pct}%`);
        else if (stage === 'audio') setUploadStatus(`Subiendo audio... ${pct}%`);
        else setUploadStatus('Guardando cambios...');
      };

      if (initialData) {
        await updateDocumentTopic({
          existingDoc: initialData,
          title,
          description,
          category,
          pdfFile,
          audioFile,
          audioDurationSec,
          onProgress
        });
      } else {
        await createDocumentTopic({
          title,
          description,
          category,
          pdfFile,
          audioFile,
          audioDurationSec,
          createdBy: userEmail,
          onProgress
        });
      }

      onClose();
    } catch (err: any) {
      console.error('Error al guardar tema:', err);
      setErrorMsg(
        err?.message || 'Ocurrió un error al subir los archivos o guardar el tema.'
      );
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/65 backdrop-blur-sm animate-fade-in"
      role="dialog"
      aria-modal="true"
      aria-labelledby="new-doc-modal-title"
    >
      <div className="relative w-full max-w-xl max-h-[90dvh] flex flex-col bg-[#fbfcfa] rounded-2xl p-5 sm:p-7 border border-[#d2daca] shadow-2xl animate-slide-up min-w-0">
        {/* Header */}
        <div className="flex items-center justify-between pb-3 mb-4 border-b border-[#d2daca] gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-sage-100 border border-sage-300 flex items-center justify-center text-sage-800 flex-shrink-0">
              {isEditMode ? <Edit3 className="w-4 h-4" /> : <Upload className="w-4 h-4" />}
            </div>
            <div className="min-w-0">
              <h2 id="new-doc-modal-title" className="font-serif text-lg sm:text-xl font-bold text-[#192722] truncate">
                {isEditMode ? 'Editar Tema de Documentos' : 'Nuevo Tema de Documentos'}
              </h2>
              <p className="text-xs text-[#475a52] truncate">
                {isEditMode
                  ? 'Actualiza los datos o agrega el PDF / audio faltante'
                  : 'Sube un PDF, un audio, o ambos archivos'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => !isSaving && onClose()}
            disabled={isSaving}
            aria-label="Cerrar modal"
            className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl bg-[#edf2ea] hover:bg-[#e4eae0] border border-[#d2daca] text-[#475a52] hover:text-[#192722] transition-colors disabled:opacity-50 flex-shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="overflow-y-auto pr-1 space-y-4 text-sm">
          {errorMsg && (
            <div role="alert" className="p-3 rounded-xl bg-rose-50 border border-rose-300 text-rose-800 text-xs flex items-start gap-2">
              <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          <div>
            <label htmlFor="doc-title" className="block text-xs font-semibold text-[#192722] mb-1">
              Título del tema <span className="text-rose-600">*</span>
            </label>
            <input
              id="doc-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Ej. El corazón del consejero bíblico"
              maxLength={180}
              disabled={isSaving}
              className="w-full px-3.5 py-2.5 min-h-[44px] rounded-xl bg-[#edf2ea] border border-[#d2daca] text-[#192722] placeholder-[#475a52] text-sm focus:outline-none focus:border-sage-600"
            />
          </div>

          <div>
            <label htmlFor="doc-category" className="block text-xs font-semibold text-[#192722] mb-1">
              Categoría
            </label>
            <select
              id="doc-category"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              disabled={isSaving}
              className="w-full px-3.5 py-2.5 min-h-[44px] rounded-xl bg-[#edf2ea] border border-[#d2daca] text-[#192722] text-sm focus:outline-none focus:border-sage-600"
            >
              {CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>{cat}</option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="doc-desc" className="block text-xs font-semibold text-[#192722] mb-1">
              Descripción corta <span className="text-[#475a52] font-normal">(opcional)</span>
            </label>
            <textarea
              id="doc-desc"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Resumen breve del enfoque pastoral o contenido de la sesión..."
              rows={2}
              maxLength={240}
              disabled={isSaving}
              className="w-full px-3.5 py-2 rounded-xl bg-[#edf2ea] border border-[#d2daca] text-[#192722] placeholder-[#475a52] text-sm focus:outline-none focus:border-sage-600 resize-none"
            />
          </div>

          {/* PDF File */}
          <div>
            <label htmlFor="doc-pdf" className="block text-xs font-semibold text-[#192722] mb-1">
              Documento PDF <span className="text-[#475a52] font-normal">(opcional si subes audio)</span>
            </label>
            <label
              htmlFor="doc-pdf"
              className="flex items-center justify-between gap-3 p-3.5 rounded-xl border border-dashed border-sage-400 bg-[#edf2ea] hover:bg-sage-100 cursor-pointer transition-colors min-h-[56px]"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <FileText className="w-5 h-5 text-sage-800 flex-shrink-0" />
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-[#192722] truncate">
                    {pdfFile
                      ? pdfFile.name
                      : initialData?.pdfFileName
                      ? `Actual: ${initialData.pdfFileName}`
                      : 'Seleccionar archivo PDF (máx. 10 MB)'}
                  </p>
                  {pdfFile ? (
                    <p className="text-[11px] text-[#475a52]">{formatBytes(pdfFile.size)} (Nuevo)</p>
                  ) : initialData?.pdfUrl ? (
                    <p className="text-[11px] text-emerald-700">Ya cargado · Clic para reemplazar</p>
                  ) : null}
                </div>
              </div>
              {pdfFile || initialData?.pdfUrl ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-700 flex-shrink-0" />
              ) : (
                <span className="text-xs font-semibold text-sage-800 px-2.5 py-1 rounded-lg bg-[#fbfcfa] border border-[#d2daca] flex-shrink-0">
                  Elegir
                </span>
              )}
              <input
                id="doc-pdf"
                type="file"
                accept="application/pdf,.pdf"
                disabled={isSaving}
                onChange={(e) => handlePdfChange(e.target.files?.[0] || null)}
                className="sr-only"
              />
            </label>
          </div>

          {/* Audio File */}
          <div>
            <label htmlFor="doc-audio" className="block text-xs font-semibold text-[#192722] mb-1">
              Audio de enseñanza <span className="text-[#475a52] font-normal">(opcional si subes PDF)</span>
            </label>
            <label
              htmlFor="doc-audio"
              className="flex items-center justify-between gap-3 p-3.5 rounded-xl border border-dashed border-sage-400 bg-[#edf2ea] hover:bg-sage-100 cursor-pointer transition-colors min-h-[56px]"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <Music className="w-5 h-5 text-sage-800 flex-shrink-0" />
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-[#192722] truncate">
                    {audioFile
                      ? audioFile.name
                      : initialData?.audioFileName
                      ? `Actual: ${initialData.audioFileName}`
                      : 'Seleccionar audio MP3, M4A, WAV (máx. 100 MB)'}
                  </p>
                  {audioFile ? (
                    <p className="text-[11px] text-[#475a52]">
                      {formatBytes(audioFile.size)}
                      {audioDurationSec > 0 ? ` · ${formatDuration(audioDurationSec)}` : ''} (Nuevo)
                    </p>
                  ) : initialData?.audioUrl ? (
                    <p className="text-[11px] text-emerald-700">Ya cargado · Clic para reemplazar</p>
                  ) : null}
                </div>
              </div>
              {audioFile || initialData?.audioUrl ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-700 flex-shrink-0" />
              ) : (
                <span className="text-xs font-semibold text-sage-800 px-2.5 py-1 rounded-lg bg-[#fbfcfa] border border-[#d2daca] flex-shrink-0">
                  Elegir
                </span>
              )}
              <input
                id="doc-audio"
                type="file"
                accept="audio/*,.mp3,.m4a,.wav,.ogg,.aac"
                disabled={isSaving}
                onChange={(e) => handleAudioChange(e.target.files?.[0] || null)}
                className="sr-only"
              />
            </label>
          </div>

          {isSaving && (
            <div className="p-3 rounded-xl bg-sage-50 border border-sage-300 space-y-2">
              <div className="flex items-center justify-between text-xs font-semibold text-[#192722]">
                <span>{uploadStatus}</span>
                <span>{uploadPct}%</span>
              </div>
              <div className="w-full h-2 rounded-full bg-[#d2daca] overflow-hidden">
                <div
                  className="h-full bg-sage-800 transition-all duration-200"
                  style={{ width: `${uploadPct}%` }}
                />
              </div>
            </div>
          )}

          <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-[#e6eae0]">
            <button
              type="button"
              onClick={onClose}
              disabled={isSaving}
              className="min-h-[44px] px-4 py-2 rounded-xl bg-[#edf2ea] hover:bg-[#e4eae0] border border-[#d2daca] text-xs font-semibold text-[#253831] transition-colors disabled:opacity-50"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className="gold-button min-h-[44px] px-5 py-2 text-xs font-semibold flex items-center gap-2 disabled:opacity-50"
            >
              <Save className="w-4 h-4" />
              <span>{isSaving ? 'Guardando...' : isEditMode ? 'Guardar Cambios' : 'Guardar Tema'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
