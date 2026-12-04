import React, { useEffect } from 'react';
import { X, ExternalLink, Download, Volume2, Pause, Play, FileText } from 'lucide-react';
import { DocumentTopic } from '../../types';
import { isSafeHttpsUrl } from '../../utils/urlSecurity';

interface PdfViewerModalProps {
  documentItem: DocumentTopic | null;
  onClose: () => void;
  isPlayingThisAudio: boolean;
  onToggleAudio: (doc: DocumentTopic) => void;
}

export const PdfViewerModal: React.FC<PdfViewerModalProps> = ({
  documentItem,
  onClose,
  isPlayingThisAudio,
  onToggleAudio
}) => {
  useEffect(() => {
    if (!documentItem) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [documentItem, onClose]);

  if (!documentItem) return null;

  const safePdfUrl = isSafeHttpsUrl(documentItem.pdfUrl) ? documentItem.pdfUrl : '';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-slate-900/70 backdrop-blur-sm animate-fade-in"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pdf-viewer-title"
    >
      <div className="relative w-full max-w-5xl h-[88vh] flex flex-col bg-[#fbfcfa] rounded-2xl border border-[#d2daca] shadow-2xl overflow-hidden animate-slide-up">
        {/* Barra superior */}
        <div className="flex flex-wrap items-center justify-between gap-2 px-4 sm:px-6 py-3 border-b border-[#d2daca] bg-[#f2f4ee]">
          <div className="flex items-center gap-2.5 min-w-0 flex-1">
            <div className="w-9 h-9 rounded-xl bg-sage-100 border border-sage-300 flex items-center justify-center text-sage-800 flex-shrink-0">
              <FileText className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-sage-800 block">
                {documentItem.category || 'Documento PDF'}
              </span>
              <h2
                id="pdf-viewer-title"
                className="font-serif text-base sm:text-lg font-bold text-[#192722] truncate"
              >
                {documentItem.title}
              </h2>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-shrink-0">
            <button
              type="button"
              onClick={() => onToggleAudio(documentItem)}
              className="min-h-[44px] px-3 py-2 rounded-xl bg-sage-800 hover:bg-sage-900 text-white text-xs font-semibold flex items-center gap-1.5 shadow-sm transition-colors"
            >
              {isPlayingThisAudio ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              <Volume2 className="w-3.5 h-3.5 hidden sm:inline" />
              <span>{isPlayingThisAudio ? 'Pausar Audio' : 'Escuchar Audio'}</span>
            </button>

            {safePdfUrl && (
              <a
                href={safePdfUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[44px] px-3 py-2 rounded-xl bg-[#fbfcfa] hover:bg-[#edf2ea] border border-[#d2daca] text-xs font-semibold text-[#192722] flex items-center gap-1.5 transition-colors"
                title="Abrir PDF en nueva pestaña o descargar"
              >
                <Download className="w-3.5 h-3.5 text-sage-700" />
                <span className="hidden sm:inline">Abrir / Descargar</span>
                <ExternalLink className="w-3 h-3 text-sage-700" />
              </a>
            )}

            <button
              type="button"
              onClick={onClose}
              aria-label="Cerrar visor de PDF"
              className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl bg-[#fbfcfa] hover:bg-rose-50 border border-[#d2daca] text-[#475a52] hover:text-rose-700 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Contenido PDF embebido */}
        <div className="flex-1 bg-[#e6eae0] relative overflow-hidden">
          {safePdfUrl ? (
            <iframe
              src={`${safePdfUrl}#view=FitH`}
              title={`Visor PDF: ${documentItem.title}`}
              className="w-full h-full border-0"
            />
          ) : (
            <div className="h-full flex items-center justify-center p-6 text-center">
              <p className="text-sm text-[#475a52]">
                No se pudo cargar la vista previa del documento PDF.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
