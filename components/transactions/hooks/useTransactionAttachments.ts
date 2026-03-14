import { useState, useRef } from 'react';
import { Transaction } from '../../../types';
import { fileToBase64 } from '../../../utils/file';
import { validateFile, ALLOWED_FILE_TYPES } from '../../../utils/validation';

export interface UseTransactionAttachmentsParams {
  isOpen: boolean;
  editModeData?: Transaction | null;
  onFileUpload?: (file: File) => Promise<string>;
}

export interface TransactionAttachmentsState {
  attachedImages: string[];
  setAttachedImages: React.Dispatch<React.SetStateAction<string[]>>;
  attachedDocument: string | null;
  setAttachedDocument: React.Dispatch<React.SetStateAction<string | null>>;
  isUploading: boolean;
  showPhotoWarning: boolean;
  setShowPhotoWarning: React.Dispatch<React.SetStateAction<boolean>>;

  // Refs
  cameraInputRef: React.RefObject<HTMLInputElement | null>;
  galleryInputRef: React.RefObject<HTMLInputElement | null>;
  documentInputRef: React.RefObject<HTMLInputElement | null>;

  // Handlers
  handleCameraClick: () => void;
  handleGalleryClick: () => void;
  handleDocumentClick: () => void;
  handleFileChange: (e: React.ChangeEvent<HTMLInputElement>, fileType: 'image' | 'pdf') => Promise<void>;
  resetAttachments: () => void;

  /** Initialize attachments from edit mode data */
  initFromEditData: (data: Transaction) => void;
}

export function useTransactionAttachments({
  onFileUpload,
}: UseTransactionAttachmentsParams): TransactionAttachmentsState {
  const [attachedImages, setAttachedImages] = useState<string[]>([]);
  const [attachedDocument, setAttachedDocument] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [showPhotoWarning, setShowPhotoWarning] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const cameraInputRef = useRef<HTMLInputElement>(null);
  const galleryInputRef = useRef<HTMLInputElement>(null);
  const documentInputRef = useRef<HTMLInputElement>(null);

  const handleCameraClick = () => {
    cameraInputRef.current?.click();
  };

  const handleGalleryClick = () => {
    galleryInputRef.current?.click();
  };

  const handleDocumentClick = () => {
    documentInputRef.current?.click();
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>, fileType: 'image' | 'pdf') => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    if (fileType === 'image') {
      const validFiles: File[] = [];
      for (const file of Array.from(files)) {
        const result = validateFile(file, ALLOWED_FILE_TYPES.ATTACHMENT);
        if (result.isValid) {
          validFiles.push(file);
        }
      }
      if (validFiles.length === 0) {
        setErrorMessage('허용된 파일 형식(이미지/PDF)이 아니거나 크기 제한을 초과합니다.');
        return;
      }

      setIsUploading(true);
      try {
        const uploadedUrls: string[] = [];
        for (const file of validFiles) {
          if (onFileUpload) {
            const url = await onFileUpload(file);
            uploadedUrls.push(url);
          } else {
            const base64Data = await fileToBase64(file);
            uploadedUrls.push(base64Data);
          }
        }
        setAttachedImages(prev => [...prev, ...uploadedUrls]);
        setShowPhotoWarning(false);
      } catch (error) {
        console.error('File processing error:', error);
        setErrorMessage(error instanceof Error ? error.message : '파일 처리 중 오류가 발생했습니다.');
      } finally {
        setIsUploading(false);
        if (e.target) e.target.value = '';
      }
    } else {
      // Document (PDF) - usually single
      const file = files[0];
      const fileResult = validateFile(file, ALLOWED_FILE_TYPES.PDF_ONLY);
      if (!fileResult.isValid) {
        setErrorMessage(fileResult.errors[0]);
        return;
      }
      setIsUploading(true);
      try {
        if (onFileUpload) {
          const url = await onFileUpload(file);
          setAttachedDocument(url);
        } else {
          const base64Data = await fileToBase64(file);
          setAttachedDocument(base64Data);
        }
      } catch (error) {
        setErrorMessage(error instanceof Error ? error.message : '파일 처리 중 오류가 발생했습니다.');
      } finally {
        setIsUploading(false);
        if (e.target) e.target.value = '';
      }
    }
  };

  const resetAttachments = () => {
    setAttachedImages([]);
    setAttachedDocument(null);
    setIsUploading(false);
    setShowPhotoWarning(false);
  };

  const initFromEditData = (data: Transaction) => {
    const images: string[] = [];
    if (data.imageUrl) images.push(data.imageUrl);
    if (data.metadata?.additionalImages) {
      images.push(...data.metadata.additionalImages);
    }
    setAttachedImages(images);
    setAttachedDocument(data.documentUrl || null);
  };

  return {
    attachedImages,
    setAttachedImages,
    attachedDocument,
    setAttachedDocument,
    isUploading,
    showPhotoWarning,
    setShowPhotoWarning,
    cameraInputRef,
    galleryInputRef,
    documentInputRef,
    handleCameraClick,
    handleGalleryClick,
    handleDocumentClick,
    handleFileChange,
    resetAttachments,
    initFromEditData,
  };
}
