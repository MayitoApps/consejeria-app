import React, { useEffect, useState } from 'react';
import { X, ExternalLink, Download, Volume2, Pause, Play, FileText, Maximize2, Minimize2 } from 'lucide-react';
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
  const [isMaximized, setIsMaximized] = useState(false);

  useEffect(() => {
    if (!documentItem) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [documentItem, onClose]);

  useEffect(() => {
    if (!documentItem) setIsMaximized(false);
  }, [documentItem]);

  if (!documentItem) return null;

  const safePdfUrl = isSafeHttpsUrl(documentItem.pdfUrl) ? documentItem.pdfUrl : '';
  const hasAudio = Boolean(documentItem.audioUrl);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-slate-900/70 backdrop-blur-sm animate-fade-in overflow-hidden"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pdf-viewer-title"
    >
      <div
        className={`relative flex flex-col bg-[#fbfcfa] rounded-xl sm:rounded-2xl border border-[#d2daca] shadow-2xl overflow-hidden animate-slide-up min-w-0 transition-all duration-200 ${
          isMaximized
            ? 'w-[98vw] max-w-none h-[96dvh] max-h-[calc(100dvh-1rem)]'
            : 'w-[96vw] sm:w-[92vw] max-w-6xl h-[90dvh] sm:h-[92dvh] max-h-[calc(100dvh-1rem)] sm:max-h-[calc(100dvh-2rem)]'
        }`}
      >
        {/* Barra superior totalmente responsiva (móvil, laptop y escritorio) */}
        <div className="flex-shrink-0 flex flex-col md:flex-row md:items-center justify-between gap-2.5 px-3 sm:px-5 lg:px-6 py-2.5 sm:py-3 border-b border-[#d2daca] bg-[#f2f4ee] min-w-0">
          <div className="flex items-center justify-between gap-2 min-w-0 flex-1">
            <div className="flex items-center gap-2.5 min-w-0 flex-1">
              <div className="w-9 h-9 rounded-xl bg-sage-100 border border-sage-300 flex items-center justify-center text-sage-800 flex-shrink-0">
                <FileText className="w-4 h-4" />
              </div>
              <div className="min-w-0 flex-1">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-sage-800 block truncate">
                  {documentItem.category || 'Documento PDF'}
                </span>
                <h2
                  id="pdf-viewer-title"
                  className="font-serif text-sm sm:text-base lg:text-lg font-bold text-[#192722] truncate"
                >
                  {documentItem.title}
                </h2>
              </div>
            </div>

            {/* Botón cerrar visible arriba en móvil/tablet pequeño */}
            <button
              type="button"
              onClick={onClose}
              aria-label="Cerrar visor de PDF"
              className="md:hidden min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl bg-[#fbfcfa] hover:bg-rose-50 border border-[#d2daca] text-[#475a52] hover:text-rose-700 transition-colors flex-shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Botones de acción */}
          <div className="flex flex-wrap items-center gap-2 flex-shrink-0">
            {hasAudio && (
              <button
                type="button"
                onClick={() => onToggleAudio(documentItem)}
                className="min-h-[40px] sm:min-h-[44px] flex-1 md:flex-none px-3 py-1.5 rounded-xl bg-sage-800 hover:bg-sage-900 text-white text-xs font-semibold flex items-center justify-center gap-1.5 shadow-sm transition-colors whitespace-nowrap"
              >
                {isPlayingThisAudio ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                <Volume2 className="w-3.5 h-3.5 hidden sm:inline" />
                <span>{isPlayingThisAudio ? 'Pausar Audio' : 'Escuchar Audio'}</span>
              </button>
            )}

            {safePdfUrl && (
              <a
                href={safePdfUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[40px] sm:min-h-[44px] flex-1 md:flex-none px-3 py-1.5 rounded-xl bg-[#fbfcfa] hover:bg-[#edf2ea] border border-[#d2daca] text-xs font-semibold text-[#192722] flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap"
                title="Abrir PDF en nueva pestaña o descargar"
              >
                <Download className="w-3.5 h-3.5 text-sage-700" />
                <span>Abrir / Descargar</span>
                <ExternalLink className="w-3 h-3 text-sage-700" />
              </a>
            )}

            <button
              type="button"
              onClick={() => setIsMaximized((prev) => !prev)}
              aria-label={isMaximized ? 'Restaurar tamaño de ventana' : 'Maximizar visor de PDF'}
              title={isMaximized ? 'Restaurar tamaño' : 'Maximizar ventana'}
              className="hidden md:flex min-w-[44px] min-h-[44px] items-center justify-center rounded-xl bg-[#fbfcfa] hover:bg-[#edf2ea] border border-[#d2daca] text-[#475a52] hover:text-[#192722] transition-colors flex-shrink-0"
            >
              {isMaximized ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
            </button>

            <button
              type="button"
              onClick={onClose}
              aria-label="Cerrar visor de PDF"
              className="hidden md:flex min-w-[44px] min-h-[44px] items-center justify-center rounded-xl bg-[#fbfcfa] hover:bg-rose-50 border border-[#d2daca] text-[#475a52] hover:text-rose-700 transition-colors flex-shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Contenido PDF embebido sin desbordamiento ni doble scrollbar */}
        <div className="flex-1 min-h-0 min-w-0 w-full bg-[#e6eae0] relative overflow-hidden">
          {safePdfUrl ? (
            <iframe
              src={`${safePdfUrl}#view=FitH`}
              title={`Visor PDF: ${documentItem.title}`}
              className="w-full h-full max-w-full border-0 block"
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
