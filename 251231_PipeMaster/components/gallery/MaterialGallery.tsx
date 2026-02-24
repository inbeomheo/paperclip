import React, { useState, useRef, useCallback } from 'react';
import { Image, Upload, X, ZoomIn, Trash2, Camera } from 'lucide-react';
import { Material } from '../../types';
import { CARD } from '../../utils';

interface MaterialGalleryProps {
  material: Material;
  onClose: () => void;
}

const MaterialGallery: React.FC<MaterialGalleryProps> = ({ material, onClose }) => {
  // Photos stored in material.photos (string[] of URLs) - if field doesn't exist, use empty array
  const [photos, setPhotos] = useState<string[]>((material as any).photos || []);
  const [selectedPhoto, setSelectedPhoto] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleUpload = useCallback(async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setIsUploading(true);

    try {
      const newUrls: string[] = [];
      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        if (!file.type.startsWith('image/')) continue;
        // Convert to data URL for localStorage storage (simple approach)
        const dataUrl = await new Promise<string>((resolve) => {
          const reader = new FileReader();
          reader.onload = () => resolve(reader.result as string);
          reader.readAsDataURL(file);
        });
        newUrls.push(dataUrl);
      }
      setPhotos(prev => [...prev, ...newUrls]);
      // Save to localStorage (append to material's photos)
      const key = `pipeMaster_photos_${material.id}`;
      const existing = JSON.parse(localStorage.getItem(key) || '[]');
      localStorage.setItem(key, JSON.stringify([...existing, ...newUrls]));
    } catch (err) {
      console.error('Upload failed:', err);
    } finally {
      setIsUploading(false);
    }
  }, [material.id]);

  const handleDelete = useCallback((index: number) => {
    setPhotos(prev => {
      const updated = prev.filter((_, i) => i !== index);
      localStorage.setItem(`pipeMaster_photos_${material.id}`, JSON.stringify(updated));
      return updated;
    });
    if (selectedPhoto === photos[index]) setSelectedPhoto(null);
  }, [material.id, photos, selectedPhoto]);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    handleUpload(e.dataTransfer.files);
  }, [handleUpload]);

  // Load from localStorage on mount
  React.useEffect(() => {
    const key = `pipeMaster_photos_${material.id}`;
    const saved = JSON.parse(localStorage.getItem(key) || '[]');
    if (saved.length > 0) setPhotos(saved);
  }, [material.id]);

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white dark:bg-dark-surface rounded-2xl shadow-2xl w-full max-w-3xl max-h-[90vh] overflow-hidden flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-slate-100 dark:border-slate-700">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-purple-50 dark:bg-purple-900/20 rounded-xl">
              <Camera size={20} className="text-purple-500" />
            </div>
            <div>
              <h2 className="font-bold text-lg text-slate-800 dark:text-slate-100">{material.name}</h2>
              <p className="text-sm text-slate-500">{material.spec} · {photos.length}장</p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-lg">
            <X size={20} className="text-slate-400" />
          </button>
        </div>

        {/* Upload Area */}
        <div
          className={`m-4 p-6 border-2 border-dashed rounded-xl text-center transition-colors cursor-pointer ${
            dragOver ? 'border-brand-500 bg-brand-50 dark:bg-brand-900/10' : 'border-slate-200 dark:border-slate-700 hover:border-brand-300'
          }`}
          onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
          onDragLeave={() => setDragOver(false)}
          onDrop={handleDrop}
          onClick={() => fileInputRef.current?.click()}
        >
          <Upload size={24} className="mx-auto mb-2 text-slate-400" />
          <p className="text-sm text-slate-500 dark:text-slate-400">
            {isUploading ? '업로드 중...' : '클릭하거나 사진을 드래그하세요'}
          </p>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            multiple
            className="hidden"
            onChange={(e) => handleUpload(e.target.files)}
          />
        </div>

        {/* Photo Grid */}
        <div className="flex-1 overflow-y-auto p-4 pt-0">
          {photos.length === 0 ? (
            <div className="text-center py-12 text-slate-400">
              <Image size={48} className="mx-auto mb-3 opacity-30" />
              <p className="font-bold">등록된 사진이 없습니다</p>
            </div>
          ) : (
            <div className="grid grid-cols-3 gap-3">
              {photos.map((url, idx) => (
                <div
                  key={idx}
                  className="relative group aspect-square bg-slate-100 dark:bg-slate-800 rounded-xl overflow-hidden cursor-pointer"
                  onClick={() => setSelectedPhoto(url)}
                >
                  <img src={url} alt={`${material.name} ${idx + 1}`} className="w-full h-full object-cover" />
                  <div className="absolute inset-0 bg-black/0 group-hover:bg-black/30 transition-colors flex items-center justify-center">
                    <ZoomIn size={24} className="text-white opacity-0 group-hover:opacity-100 transition-opacity" />
                  </div>
                  <button
                    onClick={(e) => { e.stopPropagation(); handleDelete(idx); }}
                    className="absolute top-2 right-2 p-1.5 bg-red-500 text-white rounded-lg opacity-0 group-hover:opacity-100 transition-opacity"
                  >
                    <Trash2 size={12} />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Lightbox */}
        {selectedPhoto && (
          <div
            className="fixed inset-0 z-60 bg-black/90 flex items-center justify-center p-8"
            onClick={() => setSelectedPhoto(null)}
          >
            <img src={selectedPhoto} alt="확대 보기" className="max-w-full max-h-full object-contain rounded-lg" />
            <button
              onClick={() => setSelectedPhoto(null)}
              className="absolute top-4 right-4 p-2 bg-white/10 hover:bg-white/20 rounded-lg text-white"
            >
              <X size={24} />
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default MaterialGallery;
