"use client"

import { useMutation, useQueryClient } from "@tanstack/react-query"

export interface Attachment {
  id: string
  conceptId: string
  filename: string
  originalName: string
  mimeType: string
  size: number
  path: string
  createdAt: Date
}

// 파일 업로드
export function useUploadAttachment() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async ({
      file,
      conceptId,
    }: {
      file: File
      conceptId: string
    }) => {
      const formData = new FormData()
      formData.append("file", file)
      formData.append("conceptId", conceptId)

      const res = await fetch("/api/attachments", {
        method: "POST",
        body: formData,
      })

      if (!res.ok) {
        const error = await res.json()
        throw new Error(error.error || "파일 업로드에 실패했습니다.")
      }

      return res.json()
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({
        queryKey: ["concepts", variables.conceptId],
      })
    },
  })
}

// 파일 삭제
export function useDeleteAttachment() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async ({
      id,
      conceptId,
    }: {
      id: string
      conceptId: string
    }) => {
      const res = await fetch(`/api/attachments/${id}`, {
        method: "DELETE",
      })

      if (!res.ok) {
        const error = await res.json()
        throw new Error(error.error || "파일 삭제에 실패했습니다.")
      }

      return res.json()
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({
        queryKey: ["concepts", variables.conceptId],
      })
    },
  })
}

// 파일 크기 포맷
export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return bytes + " B"
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + " KB"
  return (bytes / (1024 * 1024)).toFixed(1) + " MB"
}

// 이미지인지 확인
export function isImage(mimeType: string): boolean {
  return mimeType.startsWith("image/")
}
