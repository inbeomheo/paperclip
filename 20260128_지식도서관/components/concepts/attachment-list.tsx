"use client"

import { useState, useRef } from "react"
import Image from "next/image"
import { Upload, Paperclip, FileText, X, Loader2, Download } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import {
  useUploadAttachment,
  useDeleteAttachment,
  formatFileSize,
  isImage,
  type Attachment,
} from "@/hooks/use-attachments"

interface AttachmentListProps {
  conceptId: string
  attachments: Attachment[]
  canEdit?: boolean
}

export function AttachmentList({
  conceptId,
  attachments,
  canEdit = true,
}: AttachmentListProps) {
  const fileInputRef = useRef<HTMLInputElement>(null)
  const uploadMutation = useUploadAttachment()
  const deleteMutation = useDeleteAttachment()
  const [isDragging, setIsDragging] = useState(false)

  const handleFileSelect = async (files: FileList | null) => {
    if (!files) return

    for (const file of Array.from(files)) {
      try {
        await uploadMutation.mutateAsync({ file, conceptId })
      } catch (error) {
        console.error("Upload failed:", error)
      }
    }
  }

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(false)
    handleFileSelect(e.dataTransfer.files)
  }

  const handleDelete = async (id: string) => {
    if (!confirm("이 첨부파일을 삭제하시겠습니까?")) return

    try {
      await deleteMutation.mutateAsync({ id, conceptId })
    } catch (error) {
      console.error("Delete failed:", error)
    }
  }

  const isPending = uploadMutation.isPending || deleteMutation.isPending

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Paperclip className="h-5 w-5" />
          첨부파일 ({attachments.length})
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* 업로드 영역 */}
        {canEdit && (
          <div
            className={`border-2 border-dashed rounded-lg p-6 text-center transition-colors ${
              isDragging
                ? "border-primary bg-primary/5"
                : "border-muted-foreground/25 hover:border-muted-foreground/50"
            }`}
            onDragOver={(e) => {
              e.preventDefault()
              setIsDragging(true)
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={handleDrop}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*,.pdf"
              multiple
              className="hidden"
              onChange={(e) => handleFileSelect(e.target.files)}
            />

            {uploadMutation.isPending ? (
              <div className="flex items-center justify-center gap-2 text-muted-foreground">
                <Loader2 className="h-5 w-5 animate-spin" />
                <span>업로드 중...</span>
              </div>
            ) : (
              <>
                <Upload className="h-8 w-8 mx-auto text-muted-foreground mb-2" />
                <p className="text-sm text-muted-foreground mb-2">
                  파일을 드래그하거나 클릭하여 업로드
                </p>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => fileInputRef.current?.click()}
                >
                  파일 선택
                </Button>
                <p className="text-xs text-muted-foreground mt-2">
                  이미지, PDF (최대 10MB)
                </p>
              </>
            )}
          </div>
        )}

        {/* 첨부파일 목록 */}
        {attachments.length > 0 ? (
          <div className="grid gap-3 sm:grid-cols-2">
            {attachments.map((attachment) => (
              <div
                key={attachment.id}
                className="flex items-center gap-3 p-3 border rounded-lg group"
              >
                {/* 썸네일 */}
                {isImage(attachment.mimeType) ? (
                  <div className="relative w-12 h-12 flex-shrink-0">
                    <Image
                      src={attachment.path}
                      alt={attachment.originalName}
                      fill
                      className="object-cover rounded"
                    />
                  </div>
                ) : (
                  <div className="w-12 h-12 flex-shrink-0 bg-secondary rounded flex items-center justify-center">
                    <FileText className="h-6 w-6 text-muted-foreground" />
                  </div>
                )}

                {/* 정보 */}
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium truncate">
                    {attachment.originalName}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {formatFileSize(attachment.size)}
                  </p>
                </div>

                {/* 액션 */}
                <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                  <a
                    href={attachment.path}
                    download={attachment.originalName}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <Button variant="ghost" size="icon" className="h-8 w-8">
                      <Download className="h-4 w-4" />
                    </Button>
                  </a>
                  {canEdit && (
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 text-destructive"
                      onClick={() => handleDelete(attachment.id)}
                      disabled={isPending}
                    >
                      <X className="h-4 w-4" />
                    </Button>
                  )}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-center text-sm text-muted-foreground py-4">
            첨부된 파일이 없습니다.
          </p>
        )}
      </CardContent>
    </Card>
  )
}
