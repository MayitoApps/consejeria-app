import React, { useEffect, useRef, useState, useCallback } from 'react';
import {
  X,
  ExternalLink,
  Download,
  Volume2,
  Pause,
  Play,
  FileText,
  Maximize2,
  Minimize2,
  ZoomIn,
  ZoomOut,
  AlertCircle
} from 'lucide-react';
import * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import { DocumentTopic } from '../../types';
import { isSafeHttpsUrl } from '../../utils/urlSecurity';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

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
  const [zoomFactor, setZoomFactor] = useState(1);
  const [numPages, setNumPages] = useState(0);
  const [isLoading, setIsLoading] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const pagesWrapperRef = useRef<HTMLDivElement | null>(null);
  const pdfDocRef = useRef<pdfjsLib.PDFDocumentProxy | null>(null);
  const renderIdRef = useRef(0);

  useEffect(() => {
    if (!documentItem) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [documentItem, onClose]);

  useEffect(() => {
    if (!documentItem) {
      setIsMaximized(false);
      setZoomFactor(1);
      setNumPages(0);
      setLoadError(null);
      if (pdfDocRef.current) {
        pdfDocRef.current.cleanup();
        pdfDocRef.current = null;
      }
    }
  }, [documentItem]);

  const renderAllPages = useCallback(async (pdf: pdfjsLib.PDFDocumentProxy, zoom: number) => {
    const wrapper = pagesWrapperRef.current;
    const scroller = scrollContainerRef.current;
    if (!wrapper || !scroller) return;

    const currentRenderId = ++renderIdRef.current;
    wrapper.innerHTML = '';

    const containerWidth = Math.max(scroller.clientWidth - 24, 260);
    const maxDesktopWidth = Math.min(containerWidth, 920);
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
      if (renderIdRef.current !== currentRenderId) return;

      const page = await pdf.getPage(pageNum);
      if (renderIdRef.current !== currentRenderId) return;

      const baseViewport = page.getViewport({ scale: 1 });
      const fitScale = maxDesktopWidth / baseViewport.width;
      const finalScale = fitScale * zoom;
      const viewport = page.getViewport({ scale: finalScale });

      const pageCard = document.createElement('div');
      pageCard.className = 'bg-white shadow-md rounded-lg overflow-hidden mx-auto mb-3 sm:mb-4 border border-[#d2daca]';
      pageCard.style.width = `${Math.floor(viewport.width)}px`;
      pageCard.style.maxWidth = zoom <= 1 ? '100%' : 'none';

      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      canvas.width = Math.floor(viewport.width * dpr);
      canvas.height = Math.floor(viewport.height * dpr);
      canvas.style.width = `${Math.floor(viewport.width)}px`;
      canvas.style.height = `${Math.floor(viewport.height)}px`;
      canvas.style.maxWidth = zoom <= 1 ? '100%' : 'none';
      canvas.style.height = 'auto';
      canvas.className = 'block';

      pageCard.appendChild(canvas);
      wrapper.appendChild(pageCard);

      if (ctx) {
        await page.render({
          canvasContext: ctx,
          viewport,
          transform: dpr !== 1 ? [dpr, 0, 0, dpr, 0, 0] : undefined
        } as any).promise;
      }
    }
  }, []);

  useEffect(() => {
    if (!documentItem?.pdfUrl || !isSafeHttpsUrl(documentItem.pdfUrl)) return;

    let cancelled = false;
    const loadPdf = async () => {
      setIsLoading(true);
      setLoadError(null);
      setNumPages(0);

      if (pdfDocRef.current) {
        await pdfDocRef.current.cleanup();
        pdfDocRef.current = null;
      }

      try {
        const loadingTask = pdfjsLib.getDocument({
          url: documentItem.pdfUrl,
          withCredentials: false
        });
        const pdf = await loadingTask.promise;
        if (cancelled) {
          pdf.cleanup();
          return;
        }
        pdfDocRef.current = pdf;
        setNumPages(pdf.numPages);
        setIsLoading(false);

        if (scrollContainerRef.current) {
          scrollContainerRef.current.scrollTop = 0;
          scrollContainerRef.current.scrollLeft = 0;
        }

        await renderAllPages(pdf, zoomFactor);
      } catch (err) {
        if (!cancelled) {
          console.error('Error al renderizar PDF con pdf.js:', err);
          setIsLoading(false);
          setLoadError('No se pudo renderizar la vista previa dentro de la ventana.');
        }
      }
    };

    loadPdf();
    return () => {
      cancelled = true;
      renderIdRef.current++;
    };
  }, [documentItem?.id, documentItem?.pdfUrl]);

  // Re-renderizar cuando cambia zoom o maximizar
  useEffect(() => {
    if (pdfDocRef.current && !isLoading && !loadError) {
      const timer = setTimeout(() => {
        if (pdfDocRef.current) {
          renderAllPages(pdfDocRef.current, zoomFactor).catch(() => {});
        }
      }, 80);
      return () => clearTimeout(timer);
    }
  }, [zoomFactor, isMaximized, isLoading, loadError, renderAllPages]);

  if (!documentItem) return null;

  const safePdfUrl = isSafeHttpsUrl(documentItem.pdfUrl) ? documentItem.pdfUrl : '';
  const hasAudio = Boolean(documentItem.audioUrl);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-1.5 sm:p-4 bg-slate-900/75 backdrop-blur-sm animate-fade-in overflow-hidden"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pdf-viewer-title"
    >
      <div
        className={`relative flex flex-col bg-[#fbfcfa] rounded-xl sm:rounded-2xl border border-[#d2daca] shadow-2xl overflow-hidden animate-slide-up min-w-0 transition-all duration-200 ${
          isMaximized
            ? 'w-[98vw] max-w-none h-[96dvh] max-h-[calc(100dvh-0.75rem)]'
            : 'w-[97vw] sm:w-[92vw] max-w-6xl h-[92dvh] sm:h-[92dvh] max-h-[calc(100dvh-0.75rem)] sm:max-h-[calc(100dvh-2rem)]'
        }`}
      >
        {/* Barra superior responsiva */}
        <div className="flex-shrink-0 flex flex-col md:flex-row md:items-center justify-between gap-2 px-3 sm:px-5 lg:px-6 py-2.5 border-b border-[#d2daca] bg-[#f2f4ee] min-w-0">
          <div className="flex items-center justify-between gap-2 min-w-0 flex-1">
            <div className="flex items-center gap-2.5 min-w-0 flex-1">
              <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-sage-100 border border-sage-300 flex items-center justify-center text-sage-800 flex-shrink-0">
                <FileText className="w-4 h-4" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-sage-800 truncate">
                    {documentItem.category || 'Documento PDF'}
                  </span>
                  {numPages > 0 && (
                    <span className="text-[11px] font-mono text-[#475a52] bg-[#edf2ea] px-1.5 py-0.5 rounded border border-[#d2daca] flex-shrink-0">
                      {numPages} {numPages === 1 ? 'pág.' : 'págs.'}
                    </span>
                  )}
                </div>
                <h2
                  id="pdf-viewer-title"
                  className="font-serif text-sm sm:text-base lg:text-lg font-bold text-[#192722] truncate"
                >
                  {documentItem.title}
                </h2>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Cerrar visor de PDF"
              className="md:hidden min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl bg-[#fbfcfa] hover:bg-rose-50 border border-[#d2daca] text-[#475a52] hover:text-rose-700 transition-colors flex-shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Controles: Zoom, Audio, Descargar, Maximizar, Cerrar */}
          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 flex-shrink-0">
            {/* Zoom */}
            <div className="flex items-center bg-[#fbfcfa] border border-[#d2daca] rounded-xl p-0.5">
              <button
                type="button"
                onClick={() => setZoomFactor((z) => Math.max(0.75, Number((z - 0.25).toFixed(2))))}
                aria-label="Alejar zoom"
                className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg hover:bg-[#edf2ea] text-[#253831]"
              >
                <ZoomOut className="w-4 h-4" />
              </button>
              <span className="text-xs font-mono font-semibold text-[#192722] px-1.5 min-w-[44px] text-center">
                {Math.round(zoomFactor * 100)}%
              </span>
              <button
                type="button"
                onClick={() => setZoomFactor((z) => Math.min(2.25, Number((z + 0.25).toFixed(2))))}
                aria-label="Acercar zoom"
                className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg hover:bg-[#edf2ea] text-[#253831]"
              >
                <ZoomIn className="w-4 h-4" />
              </button>
            </div>

            {hasAudio && (
              <button
                type="button"
                onClick={() => onToggleAudio(documentItem)}
                className="min-h-[40px] px-3 py-1.5 rounded-xl bg-sage-800 hover:bg-sage-900 text-white text-xs font-semibold flex items-center justify-center gap-1.5 shadow-sm transition-colors whitespace-nowrap"
              >
                {isPlayingThisAudio ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                <Volume2 className="w-3.5 h-3.5 hidden sm:inline" />
                <span>{isPlayingThisAudio ? 'Pausar' : 'Audio'}</span>
              </button>
            )}

            {safePdfUrl && (
              <a
                href={safePdfUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[40px] px-3 py-1.5 rounded-xl bg-[#fbfcfa] hover:bg-[#edf2ea] border border-[#d2daca] text-xs font-semibold text-[#192722] flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap"
                title="Abrir PDF en nueva pestaña o descargar"
              >
                <Download className="w-3.5 h-3.5 text-sage-700" />
                <span className="hidden sm:inline">Descargar</span>
                <ExternalLink className="w-3 h-3 text-sage-700" />
              </a>
            )}

            <button
              type="button"
              onClick={() => setIsMaximized((prev) => !prev)}
              aria-label={isMaximized ? 'Restaurar tamaño de ventana' : 'Maximizar visor de PDF'}
              title={isMaximized ? 'Restaurar tamaño' : 'Maximizar ventana'}
              className="hidden md:flex min-w-[40px] min-h-[40px] items-center justify-center rounded-xl bg-[#fbfcfa] hover:bg-[#edf2ea] border border-[#d2daca] text-[#475a52] hover:text-[#192722] transition-colors flex-shrink-0"
            >
              {isMaximized ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
            </button>

            <button
              type="button"
              onClick={onClose}
              aria-label="Cerrar visor de PDF"
              className="hidden md:flex min-w-[40px] min-h-[40px] items-center justify-center rounded-xl bg-[#fbfcfa] hover:bg-rose-50 border border-[#d2daca] text-[#475a52] hover:text-rose-700 transition-colors flex-shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Área de lectura continua iniciando arriba en Página 1 */}
        <div
          ref={scrollContainerRef}
          className="flex-1 min-h-0 min-w-0 w-full bg-[#e6eae0] overflow-y-auto overflow-x-auto p-3 sm:p-5"
        >
          {isLoading && (
            <div className="h-full flex flex-col items-center justify-center gap-3 py-12">
              <div className="w-9 h-9 border-2 border-sage-700 border-t-transparent rounded-full animate-spin" />
              <p className="text-sm text-[#475a52] font-medium">Cargando documento PDF...</p>
            </div>
          )}

          {loadError && (
            <div className="h-full flex flex-col items-center justify-center gap-3 p-6 text-center max-w-md mx-auto">
              <AlertCircle className="w-10 h-10 text-rose-600" />
              <p className="text-sm font-semibold text-[#192722]">{loadError}</p>
              {safePdfUrl && (
                <a
                  href={safePdfUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="gold-button min-h-[44px] px-5 py-2.5 text-sm font-semibold inline-flex items-center gap-2"
                >
                  <ExternalLink className="w-4 h-4" />
                  <span>Abrir PDF en nueva pestaña</span>
                </a>
              )}
            </div>
          )}

          <div ref={pagesWrapperRef} className="w-full" />
        </div>
      </div>
    </div>
  );
};
