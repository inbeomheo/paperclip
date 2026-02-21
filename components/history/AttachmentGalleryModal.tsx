import React from 'react';
import { Transaction } from '../../types';
import { ChevronLeft, ChevronRight, Loader2, Trash2, FileText, ExternalLink, ZoomIn, ZoomOut, ImagePlus, X } from 'lucide-react';
import { AttachmentState } from './types';

interface AttachmentGalleryModalProps {
    activeAttachment: AttachmentState;
    isUploading: boolean;
    zoomScale: number;
    panPosition: { x: number; y: number };
    isDragging: boolean;
    imageRef: React.RefObject<HTMLImageElement | null>;
    imageContainerRef: React.RefObject<HTMLDivElement | null>;
    fileInputRef: React.RefObject<HTMLInputElement | null>;

    setActiveAttachment: React.Dispatch<React.SetStateAction<AttachmentState | null>>;
    setZoomScale: React.Dispatch<React.SetStateAction<number>>;
    handleMouseDown: (e: React.MouseEvent) => void;
    handleMouseMove: (e: React.MouseEvent) => void;
    handleMouseUp: () => void;
    handleWheel: (e: React.WheelEvent) => void;
    handleDeleteCurrentAttachment: () => void;
    openDocument: (url: string) => void;
    onUpdateTransaction?: (id: string, updates: Partial<Transaction>) => void;
}

const AttachmentGalleryModal: React.FC<AttachmentGalleryModalProps> = ({
    activeAttachment,
    isUploading,
    zoomScale,
    panPosition,
    imageRef,
    imageContainerRef,
    fileInputRef,
    setActiveAttachment,
    setZoomScale,
    handleMouseDown,
    handleMouseMove,
    handleMouseUp,
    handleWheel,
    handleDeleteCurrentAttachment,
    openDocument,
    onUpdateTransaction,
}) => {
    return (
        <div className="fixed inset-0 z-[100] bg-black/90 flex flex-col items-center justify-center p-4 backdrop-blur-sm" onClick={() => !isUploading && setActiveAttachment(null)}>
            <div className="relative max-w-full max-h-[80vh] flex-1 flex items-center justify-center overflow-hidden w-full" onClick={(e) => e.stopPropagation()}>
                {activeAttachment.images.length > 0 ? (
                    (() => {
                        const currentUrl = activeAttachment.images[activeAttachment.currentIdx];
                        const isPdf = currentUrl.toLowerCase().includes('.pdf') || currentUrl.startsWith('data:application/pdf');

                        return isPdf ? (
                            <div className="w-full h-full bg-slate-100 dark:bg-slate-900 rounded-lg overflow-hidden flex flex-col relative">
                                <iframe src={currentUrl} className="w-full h-full min-h-[60vh] border-0 relative z-10" title="PDF Viewer" />
                                <div className="absolute top-4 left-1/2 transform -translate-x-1/2 z-20">
                                    <button onClick={() => openDocument(currentUrl)} className="bg-white/90 dark:bg-slate-800/90 backdrop-blur text-slate-800 dark:text-slate-100 px-4 py-2 rounded-full shadow-lg border border-slate-200/60 dark:border-slate-700 text-xs font-bold flex items-center gap-2 hover:bg-white dark:hover:bg-slate-700 transition-colors"><ExternalLink size={14} /> PDF 원본 열기</button>
                                </div>
                            </div>
                        ) : (
                            <div
                                ref={imageContainerRef}
                                className="relative w-full h-full flex items-center justify-center overflow-hidden cursor-grab active:cursor-grabbing"
                                onMouseDown={handleMouseDown}
                                onMouseMove={handleMouseMove}
                                onMouseUp={handleMouseUp}
                                onMouseLeave={handleMouseUp}
                                onWheel={handleWheel}
                            >
                                <img
                                    ref={imageRef}
                                    src={currentUrl}
                                    alt="Attachment"
                                    className="max-w-full max-h-full object-contain transition-transform duration-100 ease-out"
                                    style={{ transform: `translate(${panPosition.x}px, ${panPosition.y}px) scale(${zoomScale})` }}
                                    draggable={false}
                                />
                            </div>
                        );
                    })()
                ) : (
                    <div className="text-white text-center">파일이 없습니다.</div>
                )}

                {/* Left Arrow */}
                {activeAttachment.images.length > 1 && (
                    <button
                        onClick={(e) => { e.stopPropagation(); setActiveAttachment(prev => prev ? ({ ...prev, currentIdx: (prev.currentIdx - 1 + prev.images.length) % prev.images.length }) : null); }}
                        className="absolute left-2 top-1/2 -translate-y-1/2 bg-black/50 text-white p-3 rounded-full hover:bg-black/70 transition-colors z-20"
                    >
                        <ChevronLeft size={24} />
                    </button>
                )}
                {/* Right Arrow */}
                {activeAttachment.images.length > 1 && (
                    <button
                        onClick={(e) => { e.stopPropagation(); setActiveAttachment(prev => prev ? ({ ...prev, currentIdx: (prev.currentIdx + 1) % prev.images.length }) : null); }}
                        className="absolute right-2 top-1/2 -translate-y-1/2 bg-black/50 text-white p-3 rounded-full hover:bg-black/70 transition-colors z-20"
                    >
                        <ChevronRight size={24} />
                    </button>
                )}
            </div>

            {/* Gallery Strip */}
            {activeAttachment.images.length > 1 && (
                <div className="h-16 w-full flex justify-center gap-2 mt-4 px-4 overflow-x-auto no-scrollbar" onClick={(e) => e.stopPropagation()}>
                    {activeAttachment.images.map((img, idx) => (
                        <button
                            key={idx}
                            onClick={() => setActiveAttachment(prev => prev ? ({ ...prev, currentIdx: idx }) : null)}
                            className={`w-12 h-12 rounded-lg border-2 overflow-hidden flex-shrink-0 transition-all ${idx === activeAttachment.currentIdx ? 'border-blue-500 dark:border-blue-400 scale-110' : 'border-transparent opacity-50 hover:opacity-100'}`}
                        >
                            {(img.toLowerCase().includes('.pdf') || img.startsWith('data:application/pdf')) ? (
                                <div className="w-full h-full bg-slate-800 dark:bg-slate-900 flex items-center justify-center text-red-400"><FileText size={20} /></div>
                            ) : (
                                <img src={img} alt={`thumb-${idx}`} className="w-full h-full object-cover" />
                            )}
                        </button>
                    ))}
                </div>
            )}

            {/* Action Toolbar */}
            <div className="mt-4 flex items-center gap-3 bg-white/10 backdrop-blur-md p-2 rounded-2xl border border-white/10 animate-slide-up" onClick={(e) => e.stopPropagation()}>
                {activeAttachment.images.length > 0 && activeAttachment.type === 'image' && !(activeAttachment.images[activeAttachment.currentIdx].toLowerCase().includes('.pdf')) && (
                    <>
                        <button onClick={() => { setZoomScale(Math.max(1, zoomScale - 0.5)); }} className="p-2 hover:bg-white/10 rounded-xl text-white transition-colors disabled:opacity-50" disabled={zoomScale <= 1}><ZoomOut size={20} /></button>
                        <span className="text-white text-xs font-mono w-8 text-center">{Math.round(zoomScale * 100)}%</span>
                        <button onClick={() => { setZoomScale(Math.min(5, zoomScale + 0.5)); }} className="p-2 hover:bg-white/10 rounded-xl text-white transition-colors disabled:opacity-50" disabled={zoomScale >= 5}><ZoomIn size={20} /></button>
                        <div className="w-px h-6 bg-white/20"></div>
                    </>
                )}

                {onUpdateTransaction && (
                    <>
                        <button
                            onClick={() => {
                                fileInputRef.current?.setAttribute('accept', activeAttachment.type === 'image' ? 'image/*' : 'application/pdf');
                                fileInputRef.current?.setAttribute('multiple', activeAttachment.type === 'image' ? 'true' : 'false');
                                fileInputRef.current?.click();
                            }}
                            disabled={isUploading}
                            className="flex items-center gap-2 px-4 py-2 bg-white/10 hover:bg-white/20 text-white rounded-xl transition-colors text-sm font-medium"
                        >
                            {isUploading ? <Loader2 size={16} className="animate-spin" /> : <ImagePlus size={16} />}
                            {activeAttachment.type === 'image' ? '사진 추가' : '파일 변경'}
                        </button>

                        {activeAttachment.images.length > 0 && (
                            <>
                                <div className="w-px h-6 bg-white/20"></div>
                                <button
                                    onClick={handleDeleteCurrentAttachment}
                                    disabled={isUploading}
                                    className="flex items-center gap-2 px-4 py-2 bg-red-500/20 hover:bg-red-500/40 text-red-400 hover:text-red-200 rounded-xl transition-colors text-sm font-medium"
                                >
                                    <Trash2 size={16} />
                                    {activeAttachment.type === 'image' ? '이 사진 삭제' : '삭제'}
                                </button>
                            </>
                        )}
                    </>
                )}
                <div className="w-px h-6 bg-white/20"></div>
                <button className="p-2 hover:bg-white/10 rounded-xl text-white/50 hover:text-white transition-colors" onClick={() => setActiveAttachment(null)}>
                    <X size={20} />
                </button>
            </div>
        </div>
    );
};

export default AttachmentGalleryModal;
