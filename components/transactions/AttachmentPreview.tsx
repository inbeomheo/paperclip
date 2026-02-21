import React from 'react';
import { X, FileText, Loader2 } from 'lucide-react';

interface AttachmentPreviewProps {
  attachedImages: string[];
  attachedDocument: string | null;
  isUploading: boolean;
  onRemoveImage: (index: number) => void;
  onRemoveDocument: () => void;
}

const AttachmentPreview: React.FC<AttachmentPreviewProps> = ({
  attachedImages,
  attachedDocument,
  isUploading,
  onRemoveImage,
  onRemoveDocument,
}) => {
  if (attachedImages.length === 0 && !attachedDocument && !isUploading) return null;

  return (
    <div className="relative flex flex-wrap gap-2 animate-fade-in">
      {attachedImages.map((imgUrl, index) => (
        <div key={index} className="relative group w-24 h-24">
          {(imgUrl.toLowerCase().includes('.pdf') || imgUrl.startsWith('data:application/pdf')) ? (
            <div className="h-full w-full bg-red-50 border border-red-200 rounded-lg flex flex-col items-center justify-center text-red-500 shadow-sm">
              <FileText size={24} className="mb-1" />
              <span className="text-[9px] font-bold">PDF</span>
            </div>
          ) : (
            <img src={imgUrl} alt={`Attachment ${index}`} className="h-full w-full rounded-lg border border-slate-200/60 shadow-sm object-cover" />
          )}
          <button
            type="button"
            onClick={(e) => { e.preventDefault(); e.stopPropagation(); onRemoveImage(index); }}
            className="absolute top-1 right-1 bg-red-500 text-white p-1 rounded-full shadow-md hover:bg-red-600 transition-colors cursor-pointer opacity-0 group-hover:opacity-100"
          >
            <X size={12} />
          </button>
        </div>
      ))}

      {attachedDocument && (
        <div className="relative group w-24 h-24 bg-slate-50 border border-slate-200/60 rounded-lg flex flex-col items-center justify-center text-slate-500 shadow-sm">
          <FileText size={32} className="text-red-500 mb-1" />
          <span className="text-[10px] font-medium">성적서 PDF</span>
          <button
            type="button"
            onClick={(e) => { e.preventDefault(); e.stopPropagation(); onRemoveDocument(); }}
            className="absolute top-1 right-1 bg-red-500 text-white p-1 rounded-full shadow-md hover:bg-red-600 transition-colors cursor-pointer opacity-0 group-hover:opacity-100"
          >
            <X size={12} />
          </button>
        </div>
      )}

      {isUploading && (
        <div className="h-24 w-24 rounded-lg border border-slate-200/60 shadow-sm bg-slate-50 flex flex-col items-center justify-center text-slate-400">
          <Loader2 size={24} className="animate-spin mb-2" />
          <span className="text-xs">업로드 중...</span>
        </div>
      )}
    </div>
  );
};

export default AttachmentPreview;
