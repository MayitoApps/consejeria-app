import React, { useEffect, useMemo, useState } from 'react';
import {
  FileText,
  Volume2,
  Play,
  Pause,
  Plus,
  Search,
  Filter,
  Sparkles,
  Trash2,
  Clock,
  HardDrive,
  ShieldCheck,
  FolderOpen,
  Edit3
} from 'lucide-react';
import { DocumentTopic } from '../../types';
import { useAuth } from '../../context/AuthContext';
import { isAdminEmail } from '../../config/admin';
import { subscribeToDocuments, deleteDocumentTopic } from '../../services/documentsService';
import { NewDocumentModal } from './NewDocumentModal';
import { PdfViewerModal } from './PdfViewerModal';

interface DocumentsViewProps {
  currentAudioTrack: DocumentTopic | null;
  isAudioPlaying: boolean;
  onSelectAudioTrack: (doc: DocumentTopic) => void;
  activePdfDoc: DocumentTopic | null;
  onOpenPdf: (doc: DocumentTopic | null) => void;
}

const formatDuration = (sec?: number): string => {
  if (!sec || sec <= 0) return 'Audio disponible';
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${s.toString().padStart(2, '0')} min`;
};

const formatSize = (bytes?: number): string => {
  if (!bytes || bytes <= 0) return 'PDF';
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
};

export const DocumentsView: React.FC<DocumentsViewProps> = ({
  currentAudioTrack,
  isAudioPlaying,
  onSelectAudioTrack,
  activePdfDoc,
  onOpenPdf
}) => {
  const { user } = useAuth();
  const isAdmin = isAdminEmail(user?.email);

  const [documents, setDocuments] = useState<DocumentTopic[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('Todas');
  const [isNewModalOpen, setIsNewModalOpen] = useState(false);
  const [editingDoc, setEditingDoc] = useState<DocumentTopic | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  useEffect(() => {
    setLoading(true);
    const unsubscribe = subscribeToDocuments(
      (items) => {
        setDocuments(items);
        setLoading(false);
        setLoadError(null);
      },
      () => {
        setLoading(false);
        setLoadError('No se pudieron cargar los documentos en este momento.');
      }
    );
    return () => unsubscribe();
  }, []);

  const categories = useMemo(() => {
    const cats = new Set<string>();
    documents.forEach((d) => {
      if (d.category) cats.add(d.category);
    });
    return ['Todas', ...Array.from(cats)];
  }, [documents]);

  const filteredDocuments = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return documents.filter((doc) => {
      const matchesCat = selectedCategory === 'Todas' || doc.category === selectedCategory;
      const matchesSearch =
        !q ||
        doc.title.toLowerCase().includes(q) ||
        (doc.description || '').toLowerCase().includes(q) ||
        (doc.category || '').toLowerCase().includes(q);
      return matchesCat && matchesSearch;
    });
  }, [documents, searchQuery, selectedCategory]);

  const handleDelete = async (docItem: DocumentTopic) => {
    if (!isAdmin) return;
    const confirmed = window.confirm(`¿Eliminar el tema "${docItem.title}" y sus archivos?`);
    if (!confirmed) return;

    try {
      setDeletingId(docItem.id);
      await deleteDocumentTopic(docItem);
    } catch (err) {
      console.error('Error al eliminar tema:', err);
      alert('No se pudo eliminar el tema. Intenta nuevamente.');
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="w-full px-4 sm:px-8 lg:px-12 xl:px-16 py-6 sm:py-8 animate-fade-in space-y-6 sm:space-y-8">
      {/* Hero Banner */}
      <div className="rounded-2xl p-6 sm:p-8 lg:p-10 border border-[#d2daca] shadow-sm relative overflow-hidden bg-gradient-to-r from-[#e8ece2] via-[#f1f3ec] to-[#e4e9dd]">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5 relative z-10">
          <div className="max-w-3xl space-y-2.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center space-x-1.5 px-2.5 py-0.5 rounded-full bg-sage-100 border border-sage-300 text-sage-950 text-[11px] font-semibold uppercase tracking-wider">
                <Sparkles className="w-3 h-3 text-sage-700" />
                <span>Recursos &amp; Enseñanzas en Audio y PDF</span>
              </span>
              {isAdmin && (
                <span className="inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full bg-emerald-50 border border-emerald-300 text-emerald-800 text-[11px] font-semibold">
                  <ShieldCheck className="w-3 h-3" />
                  <span>Administrador</span>
                </span>
              )}
            </div>

            <h1 className="font-serif text-2xl sm:text-3xl lg:text-4xl font-bold text-[#192722] tracking-tight leading-tight">
              Documentos y Audios
            </h1>
            <p className="text-sm sm:text-base text-[#253831] leading-relaxed max-w-2xl">
              Explora cada tema para leer su guía en PDF directamente en pantalla y escuchar su audio de enseñanza de forma continua.
            </p>
          </div>

          {isAdmin && (
            <button
              type="button"
              onClick={() => {
                setEditingDoc(null);
                setIsNewModalOpen(true);
              }}
              className="gold-button min-h-[44px] px-5 py-2.5 text-sm font-semibold flex items-center justify-center gap-2 self-start lg:self-auto flex-shrink-0"
            >
              <Plus className="w-4 h-4" />
              <span>Nuevo Tema</span>
            </button>
          )}
        </div>
      </div>

      {/* Buscador y Filtros */}
      <div className="bg-[#fbfcfa] rounded-2xl p-3.5 sm:p-4 border border-[#d2daca] shadow-sm space-y-3">
        <div className="flex flex-col lg:flex-row gap-3 justify-between items-stretch lg:items-center">
          <div className="relative flex-1 max-w-xl">
            <label htmlFor="documents-search" className="sr-only">
              Buscar temas por título, descripción o categoría
            </label>
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#475a52]" />
            <input
              id="documents-search"
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Buscar tema por título o descripción..."
              aria-label="Buscar documentos"
              className="w-full pl-10 pr-9 py-2.5 min-h-[44px] bg-[#edf2ea] border border-[#d2daca] rounded-xl text-[#192722] placeholder-[#475a52] text-sm focus:outline-none focus:border-sage-600 transition-all shadow-inner"
            />
          </div>

          <div className="flex items-center space-x-1.5 overflow-x-auto pb-1 lg:pb-0 scrollbar-none">
            <Filter className="w-3.5 h-3.5 text-sage-700 flex-shrink-0 ml-1 mr-0.5 hidden sm:block" />
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`min-h-[44px] px-3.5 py-2 rounded-lg text-xs sm:text-sm font-medium whitespace-nowrap transition-all select-none ${
                  selectedCategory === cat
                    ? 'bg-sage-800 text-white shadow-sm'
                    : 'bg-[#edf2ea] text-[#253831] hover:text-sage-950 border border-[#d2daca]'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Estado de carga / error / lista */}
      {loading ? (
        <div className="py-16 text-center space-y-3">
          <div className="w-9 h-9 border-2 border-sage-700 border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-sm text-[#475a52]">Cargando documentos y audios...</p>
        </div>
      ) : loadError ? (
        <div className="bg-[#fbfcfa] rounded-2xl p-8 border border-rose-300 text-center space-y-2">
          <p className="text-sm font-semibold text-rose-800">{loadError}</p>
        </div>
      ) : filteredDocuments.length === 0 ? (
        <div className="bg-[#fbfcfa] rounded-2xl p-8 sm:p-12 text-center border border-[#d2daca] space-y-3 max-w-xl mx-auto shadow-sm">
          <FolderOpen className="w-10 h-10 text-[#475a52] mx-auto" />
          <h2 className="font-serif text-lg font-bold text-[#192722]">
            {searchQuery || selectedCategory !== 'Todas'
              ? 'No se encontraron temas con esa búsqueda'
              : 'Aún no hay temas publicados'}
          </h2>
          <p className="text-sm text-[#475a52]">
            {searchQuery || selectedCategory !== 'Todas'
              ? 'Prueba con otras palabras clave o selecciona "Todas" las categorías.'
              : isAdmin
              ? 'Haz clic en "Nuevo Tema" para subir el primer documento PDF y su audio.'
              : 'Pronto estarán disponibles nuevos documentos y audios pastorales.'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5 sm:gap-6">
          {filteredDocuments.map((docItem, index) => {
            const isCurrentTrack = currentAudioTrack?.id === docItem.id;
            const isPlayingThis = isCurrentTrack && isAudioPlaying;

            return (
              <article
                key={docItem.id}
                className={`bg-[#fbfcfa] rounded-2xl p-5 sm:p-6 border flex flex-col justify-between transition-all shadow-sm hover:shadow-md ${
                  isCurrentTrack
                    ? 'border-sage-600 ring-1 ring-sage-500/30'
                    : 'border-[#d2daca] hover:border-sage-500'
                }`}
              >
                <div className="space-y-3.5">
                  {/* Metadatos */}
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-sage-100 text-sage-950 border border-sage-300 truncate">
                      {docItem.category || 'Enseñanza Pastoral'}
                    </span>

                    <div className="flex items-center gap-1.5 flex-shrink-0">
                      <span className="text-xs font-mono font-bold text-[#475a52] bg-[#edf2ea] px-2 py-0.5 rounded-md border border-[#d2daca]">
                        #{String(filteredDocuments.length - index).padStart(2, '0')}
                      </span>
                      {isAdmin && (
                        <>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingDoc(docItem);
                              setIsNewModalOpen(true);
                            }}
                            aria-label={`Editar tema ${docItem.title}`}
                            title="Editar tema"
                            className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg text-sage-800 hover:bg-sage-100 border border-transparent hover:border-sage-300 transition-colors"
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(docItem)}
                            disabled={deletingId === docItem.id}
                            aria-label={`Eliminar tema ${docItem.title}`}
                            title="Eliminar tema"
                            className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg text-rose-700 hover:bg-rose-50 border border-transparent hover:border-rose-200 transition-colors disabled:opacity-50"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </>
                      )}
                    </div>
                  </div>

                  {/* Título y descripción */}
                  <div className="space-y-1.5">
                    <h2 className="font-serif text-lg sm:text-xl font-bold text-[#192722] leading-snug break-words">
                      {docItem.title}
                    </h2>
                    {docItem.description && (
                      <p className="text-sm text-[#3b4c44] leading-relaxed line-clamp-3 break-words">
                        {docItem.description}
                      </p>
                    )}
                  </div>

                  {/* Badges de PDF y duración de audio */}
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    {docItem.pdfUrl && (
                      <span className="inline-flex items-center gap-1 text-xs text-[#253831] bg-[#edf2ea] px-2.5 py-1 rounded-lg border border-[#d2daca]">
                        <HardDrive className="w-3.5 h-3.5 text-sage-700" />
                        <span>PDF · {formatSize(docItem.pdfSizeBytes)}</span>
                      </span>
                    )}
                    {docItem.audioUrl && (
                      <span className="inline-flex items-center gap-1 text-xs text-[#253831] bg-[#edf2ea] px-2.5 py-1 rounded-lg border border-[#d2daca]">
                        <Clock className="w-3.5 h-3.5 text-sage-700" />
                        <span>{formatDuration(docItem.audioDurationSec)}</span>
                      </span>
                    )}
                  </div>
                </div>

                {/* Botones de acción directa */}
                <div className={`grid gap-2.5 mt-5 pt-4 border-t border-[#e6eae0] ${
                  docItem.pdfUrl && docItem.audioUrl ? 'grid-cols-2' : 'grid-cols-1'
                }`}>
                  {docItem.pdfUrl && (
                    <button
                      type="button"
                      onClick={() => onOpenPdf(docItem)}
                      className="min-h-[44px] px-3 py-2 rounded-xl bg-sage-800 hover:bg-sage-900 text-white text-xs sm:text-sm font-semibold flex items-center justify-center gap-1.5 shadow-sm transition-colors"
                    >
                      <FileText className="w-4 h-4 flex-shrink-0" />
                      <span>Leer PDF</span>
                    </button>
                  )}

                  {docItem.audioUrl && (
                    <button
                      type="button"
                      onClick={() => onSelectAudioTrack(docItem)}
                      className={`min-h-[44px] px-3 py-2 rounded-xl text-xs sm:text-sm font-semibold flex items-center justify-center gap-1.5 border transition-colors ${
                        isPlayingThis
                          ? 'bg-emerald-50 border-emerald-400 text-emerald-800'
                          : 'bg-[#edf2ea] hover:bg-sage-200/80 border-[#d2daca] text-[#192722]'
                      }`}
                    >
                      {isPlayingThis ? (
                        <>
                          <Pause className="w-4 h-4 flex-shrink-0" />
                          <span>Pausar</span>
                        </>
                      ) : (
                        <>
                          {isCurrentTrack ? (
                            <Play className="w-4 h-4 flex-shrink-0" />
                          ) : (
                            <Volume2 className="w-4 h-4 flex-shrink-0 text-sage-700" />
                          )}
                          <span>{isCurrentTrack ? 'Reanudar' : 'Audio'}</span>
                        </>
                      )}
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Modal Nuevo / Editar Tema (solo admin) */}
      {isAdmin && (
        <NewDocumentModal
          isOpen={isNewModalOpen}
          onClose={() => {
            setIsNewModalOpen(false);
            setEditingDoc(null);
          }}
          userEmail={user?.email || ''}
          initialData={editingDoc}
        />
      )}

      {/* Visor de PDF integrado */}
      <PdfViewerModal
        documentItem={activePdfDoc}
        onClose={() => onOpenPdf(null)}
        isPlayingThisAudio={Boolean(activePdfDoc && currentAudioTrack?.id === activePdfDoc.id && isAudioPlaying)}
        onToggleAudio={onSelectAudioTrack}
      />
    </div>
  );
};
