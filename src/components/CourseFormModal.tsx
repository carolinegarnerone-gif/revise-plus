import { Camera, ImagePlus, Trash2 } from 'lucide-react';
import { ChangeEvent, FormEvent, useEffect, useRef, useState } from 'react';
import { Course, CourseImage, Subject } from '../types';
import { compressImageToBase64, generateId } from '../utils/storage';
import { Modal } from './Modal';

interface CourseFormModalProps {
  open: boolean;
  onClose: () => void;
  subjects: Subject[];
  initialCourse?: Course | null;
  defaultSubjectId?: string;
  onSave: (
    payload: Omit<Course, 'id' | 'createdAt' | 'updatedAt'>,
    editingId?: string
  ) => void;
  onErrorToast: (msg: string) => void;
}

export function CourseFormModal({
  open,
  onClose,
  subjects,
  initialCourse,
  defaultSubjectId,
  onSave,
  onErrorToast,
}: CourseFormModalProps) {
  const [subjectId, setSubjectId] = useState(
    defaultSubjectId || subjects[0]?.id || 'math'
  );
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [images, setImages] = useState<CourseImage[]>([]);
  const [processingImages, setProcessingImages] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    if (initialCourse) {
      setSubjectId(initialCourse.subjectId);
      setTitle(initialCourse.title);
      setContent(initialCourse.content);
      setImages(initialCourse.images);
    } else {
      setSubjectId(defaultSubjectId || subjects[0]?.id || 'math');
      setTitle('');
      setContent('');
      setImages([]);
    }
  }, [open, initialCourse, defaultSubjectId, subjects]);

  const handleFiles = async (e: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    if (files.length === 0) return;

    setProcessingImages(true);
    try {
      const added: CourseImage[] = [];
      for (const file of files) {
        if (!file.type.startsWith('image/')) continue;
        const dataUrl = await compressImageToBase64(file, 1024, 0.72);
        added.push({
          id: generateId('img'),
          dataUrl,
          name: file.name,
          addedAt: new Date().toISOString(),
        });
      }
      setImages((prev) => [...prev, ...added]);
    } catch {
      onErrorToast("Erreur lors de l'import d'une ou plusieurs photos.");
    } finally {
      setProcessingImages(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const removeImage = (id: string) => {
    setImages((prev) => prev.filter((img) => img.id !== id));
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    onSave(
      {
        subjectId,
        title: title.trim(),
        content: content.trim(),
        images,
      },
      initialCourse?.id
    );
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={initialCourse ? 'Modifier le cours' : 'Ajouter un cours'}
      subtitle="Écris ta leçon ou importe des photos de ton cahier."
      maxWidthClass="sm:max-w-xl"
      footer={
        <div className="flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] px-4 rounded-xl text-sm font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 dark:bg-slate-800 dark:text-slate-200 dark:border-slate-700 dark:hover:bg-slate-700 cursor-pointer"
          >
            Annuler
          </button>
          <button
            type="submit"
            form="course-form"
            disabled={processingImages}
            className="min-h-[44px] px-5 rounded-xl text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 cursor-pointer"
          >
            {initialCourse ? 'Enregistrer' : 'Créer le cours'}
          </button>
        </div>
      }
    >
      <form id="course-form" onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label
            htmlFor="course-subject"
            className="block text-sm font-semibold text-slate-700 dark:text-slate-200 mb-1.5"
          >
            Matière
          </label>
          <select
            id="course-subject"
            value={subjectId}
            onChange={(e) => setSubjectId(e.target.value)}
            className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0D1117] text-slate-900 dark:text-slate-100 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
          >
            {subjects.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="course-title"
            className="block text-sm font-semibold text-slate-700 dark:text-slate-200 mb-1.5"
          >
            Titre du cours
          </label>
          <input
            id="course-title"
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Ex. Le théorème de Pythagore"
            className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0D1117] text-slate-900 dark:text-slate-100 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>

        <div>
          <label
            htmlFor="course-content"
            className="block text-sm font-semibold text-slate-700 dark:text-slate-200 mb-1.5"
          >
            Contenu écrit
          </label>
          <textarea
            id="course-content"
            rows={6}
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="Recopie tes définitions, formules, exemples ou résumé du chapitre..."
            className="w-full p-3.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0D1117] text-slate-900 dark:text-slate-100 text-sm leading-relaxed focus:outline-none focus:ring-2 focus:ring-indigo-500 resize-y"
          />
        </div>

        {/* Multi-photo upload */}
        <div>
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-semibold text-slate-700 dark:text-slate-200">
              Photos du cours ({images.length})
            </span>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={processingImages}
              className="min-h-[38px] px-3 rounded-xl border border-indigo-200 dark:border-indigo-800 bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300 text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-indigo-100 dark:hover:bg-indigo-900/60 transition-colors cursor-pointer"
            >
              <ImagePlus className="w-4 h-4" />
              {processingImages ? 'Traitement...' : 'Importer des photos'}
            </button>
          </div>

          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            multiple
            onChange={handleFiles}
            className="hidden"
          />

          {images.length > 0 ? (
            <div className="grid grid-cols-3 gap-2.5">
              {images.map((img) => (
                <div
                  key={img.id}
                  className="relative aspect-square rounded-xl overflow-hidden border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800"
                >
                  <img
                    src={img.dataUrl}
                    alt={img.name}
                    className="w-full h-full object-cover"
                  />
                  <button
                    type="button"
                    onClick={() => removeImage(img.id)}
                    aria-label="Supprimer la photo"
                    className="absolute top-1.5 right-1.5 w-8 h-8 rounded-lg bg-slate-900/75 text-white flex items-center justify-center hover:bg-rose-600 transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          ) : (
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="w-full py-5 px-4 rounded-xl border border-dashed border-slate-300 dark:border-slate-700 bg-slate-50/70 dark:bg-[#0D1117]/50 text-slate-500 dark:text-slate-400 hover:border-indigo-400 hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors flex flex-col items-center gap-1.5 cursor-pointer"
            >
              <Camera className="w-5 h-5" />
              <span className="text-xs font-medium">
                Appuie pour ajouter une ou plusieurs photos (cahier, tableau, fiche)
              </span>
            </button>
          )}
          <p className="mt-1.5 text-[11px] text-slate-500 dark:text-slate-400">
            Les photos sont optimisées automatiquement puis enregistrées dans le navigateur.
          </p>
        </div>
      </form>
    </Modal>
  );
}
