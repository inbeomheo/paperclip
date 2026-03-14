import { useState, useRef, useEffect } from 'react';
import { Transaction } from '../../../types';
import { AttachmentState } from '../types';
import { fileToBase64 } from '../../../utils/file';
import { validateFile, ALLOWED_FILE_TYPES } from '../../../utils/validation';

interface UseAttachmentManagerParams {
    onUpdateTransaction?: (id: string, updates: Partial<Transaction>) => void;
    onFileUpload?: (file: File) => Promise<string>;
}

interface UseAttachmentManagerReturn {
    // State
    activeAttachment: AttachmentState | null;
    setActiveAttachment: React.Dispatch<React.SetStateAction<AttachmentState | null>>;
    isUploading: boolean;
    fileInputRef: React.RefObject<HTMLInputElement | null>;

    // Image viewer state
    zoomScale: number;
    setZoomScale: React.Dispatch<React.SetStateAction<number>>;
    panPosition: { x: number; y: number };
    setPanPosition: React.Dispatch<React.SetStateAction<{ x: number; y: number }>>;
    isDragging: boolean;
    imageRef: React.RefObject<HTMLImageElement | null>;
    imageContainerRef: React.RefObject<HTMLDivElement | null>;

    // Handlers
    handleAttachmentClick: (e: React.MouseEvent, tx: Transaction, type: 'image' | 'document') => void;
    handleFileUpload: (e: React.ChangeEvent<HTMLInputElement>) => void;
    handleDeleteCurrentAttachment: () => void;
    handleMouseDown: (e: React.MouseEvent) => void;
    handleMouseMove: (e: React.MouseEvent) => void;
    handleMouseUp: () => void;
    handleWheel: (e: React.WheelEvent) => void;
    openDocument: (url: string) => void;
}

export const useAttachmentManager = ({
    onUpdateTransaction,
    onFileUpload,
}: UseAttachmentManagerParams): UseAttachmentManagerReturn => {
    const [activeAttachment, setActiveAttachment] = useState<AttachmentState | null>(null);
    const [isUploading, setIsUploading] = useState(false);

    // Image Viewer State
    const [zoomScale, setZoomScale] = useState(1);
    const [panPosition, setPanPosition] = useState({ x: 0, y: 0 });
    const [isDragging, setIsDragging] = useState(false);
    const dragStartRef = useRef({ x: 0, y: 0 });
    const imageRef = useRef<HTMLImageElement>(null);
    const imageContainerRef = useRef<HTMLDivElement>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);

    // Reset viewer when attachment opens/closes or changes image
    useEffect(() => {
        if (activeAttachment) {
            setZoomScale(1);
            setPanPosition({ x: 0, y: 0 });
        }
    }, [activeAttachment?.currentIdx, activeAttachment?.txId]);

    const handleAttachmentClick = (e: React.MouseEvent, tx: Transaction, type: 'image' | 'document') => {
        e.stopPropagation();

        const images: string[] = [];
        if (tx.imageUrl) images.push(tx.imageUrl);
        if (tx.metadata?.additionalImages) {
            images.push(...tx.metadata.additionalImages);
        }

        if (type === 'image' && images.length > 0) {
            setActiveAttachment({ txId: tx.id, type, images, currentIdx: 0 });
        } else if (type === 'document' && tx.documentUrl) {
            setActiveAttachment({ txId: tx.id, type, images: [tx.documentUrl], currentIdx: 0 });
        } else if (type === 'image' && onUpdateTransaction) {
            setActiveAttachment({ txId: tx.id, type: 'image', images: [], currentIdx: 0 });
            fileInputRef.current?.setAttribute('accept', 'image/*,application/pdf');
            fileInputRef.current?.click();
        } else if (type === 'document' && onUpdateTransaction) {
            setActiveAttachment({ txId: tx.id, type: 'document', images: [], currentIdx: 0 });
            fileInputRef.current?.setAttribute('accept', 'application/pdf');
            fileInputRef.current?.click();
        }
    };

    const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const files = e.target.files;
        if (!files || files.length === 0 || !activeAttachment) return;

        const isImageSlot = activeAttachment.type === 'image';

        setIsUploading(true);
        try {
            const uploadedUrls: string[] = [];
            const allowedTypes = isImageSlot ? ALLOWED_FILE_TYPES.ATTACHMENT : ALLOWED_FILE_TYPES.PDF_ONLY;
            for (let i = 0; i < files.length; i++) {
                const file = files[i];
                const fileResult = validateFile(file, allowedTypes);
                if (!fileResult.isValid) continue;

                let url: string;
                if (onFileUpload) {
                    url = await onFileUpload(file);
                } else {
                    url = await fileToBase64(file);
                }
                uploadedUrls.push(url);
            }

            if (onUpdateTransaction && uploadedUrls.length > 0) {
                const currentImages = [...activeAttachment.images];
                const newImages = [...currentImages, ...uploadedUrls];

                const updatePayload = isImageSlot ? {
                    attachmentUrls: newImages
                } : { documentUrl: uploadedUrls[0] };

                onUpdateTransaction(activeAttachment.txId, updatePayload as Partial<Transaction>);

                setActiveAttachment(prev => prev ? {
                    ...prev,
                    images: newImages,
                    currentIdx: newImages.length - 1
                } : null);
            }
        } catch (error) {
            console.error("Upload failed", error);
            alert("업로드 실패: " + (error instanceof Error ? error.message : "알 수 없는 오류"));
        } finally {
            setIsUploading(false);
            if (fileInputRef.current) fileInputRef.current.value = '';
        }
    };

    const handleDeleteCurrentAttachment = async () => {
        if (!activeAttachment || !onUpdateTransaction) return;
        if (!window.confirm("정말 이 파일을 삭제하시겠습니까?")) return;

        if (activeAttachment.type === 'document') {
            onUpdateTransaction(activeAttachment.txId, { documentUrl: null });
            setActiveAttachment(null);
        } else {
            const newImages = activeAttachment.images.filter((_, idx) => idx !== activeAttachment.currentIdx);

            onUpdateTransaction(activeAttachment.txId, { attachmentUrls: newImages });

            if (newImages.length === 0) {
                setActiveAttachment(null);
            } else {
                setActiveAttachment({
                    ...activeAttachment,
                    images: newImages,
                    currentIdx: Math.max(0, activeAttachment.currentIdx - 1)
                });
            }
        }
    };

    // --- Image Pan & Zoom Logic ---
    const handleMouseDown = (e: React.MouseEvent) => {
        if (zoomScale > 1) {
            setIsDragging(true);
            dragStartRef.current = {
                x: e.clientX - panPosition.x,
                y: e.clientY - panPosition.y
            };
        }
    };

    const handleMouseMove = (e: React.MouseEvent) => {
        if (isDragging) {
            setPanPosition({
                x: e.clientX - dragStartRef.current.x,
                y: e.clientY - dragStartRef.current.y
            });
        }
    };

    const handleMouseUp = () => {
        setIsDragging(false);
    };

    const handleWheel = (e: React.WheelEvent) => {
        e.stopPropagation();
        if (!imageContainerRef.current) return;
        const delta = e.deltaY > 0 ? -0.2 : 0.2;
        const newScale = Math.min(Math.max(zoomScale + delta, 1), 5);

        if (newScale === 1) {
            setZoomScale(1);
            setPanPosition({ x: 0, y: 0 });
            return;
        }

        const rect = imageContainerRef.current.getBoundingClientRect();
        const mouseX = e.clientX - rect.left;
        const mouseY = e.clientY - rect.top;
        const centerX = rect.width / 2;
        const centerY = rect.height / 2;
        const relativeMouseX = mouseX - centerX;
        const relativeMouseY = mouseY - centerY;

        const scaleRatio = newScale / zoomScale;
        const newPanX = relativeMouseX - (relativeMouseX - panPosition.x) * scaleRatio;
        const newPanY = relativeMouseY - (relativeMouseY - panPosition.y) * scaleRatio;

        setZoomScale(newScale);
        setPanPosition({ x: newPanX, y: newPanY });
    };

    const openDocument = (url: string) => {
        if (!url) return;
        window.open(url, '_blank', 'noopener,noreferrer');
    };

    return {
        activeAttachment, setActiveAttachment,
        isUploading,
        fileInputRef,
        zoomScale, setZoomScale,
        panPosition, setPanPosition,
        isDragging,
        imageRef,
        imageContainerRef,
        handleAttachmentClick,
        handleFileUpload,
        handleDeleteCurrentAttachment,
        handleMouseDown,
        handleMouseMove,
        handleMouseUp,
        handleWheel,
        openDocument,
    };
};
