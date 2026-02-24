"use client"

import { useState, useCallback, useEffect } from "react"
import { useRouter } from "next/navigation"
import { X, Link2, Loader2, FileText, ExternalLink, Check, AlertCircle } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent } from "@/components/ui/card"
import { cn } from "@/lib/utils"
import { useClipPreview, useCreateFromClip, type ClippedResult } from "@/hooks/use-clip"

interface WebClipperDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function WebClipperDialog({ open, onOpenChange }: WebClipperDialogProps) {
  const [url, setUrl] = useState("")
  const [preview, setPreview] = useState<ClippedResult | null>(null)
  const [editedTitle, setEditedTitle] = useState("")
  const [editedExcerpt, setEditedExcerpt] = useState("")

  const router = useRouter()
  const clipPreview = useClipPreview()
  const createFromClip = useCreateFromClip()

  // 다이얼로그가 닫힐 때 상태 초기화
  useEffect(() => {
    if (!open) {
      setUrl("")
      setPreview(null)
      setEditedTitle("")
      setEditedExcerpt("")
      clipPreview.reset()
      createFromClip.reset()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open])

  // ESC 키로 닫기
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && open) {
        onOpenChange(false)
      }
    }

    document.addEventListener("keydown", handleKeyDown)
    return () => document.removeEventListener("keydown", handleKeyDown)
  }, [open, onOpenChange])

  // URL 클리핑
  const handleClip = useCallback(async () => {
    if (!url.trim()) return

    try {
      const result = await clipPreview.mutateAsync(url.trim())
      setPreview(result)
      setEditedTitle(result.title)
      setEditedExcerpt(result.excerpt)
    } catch {
      // 에러는 clipPreview.error에서 처리
    }
  }, [url, clipPreview])

  // 개념으로 저장
  const handleSave = useCallback(async () => {
    if (!preview) return

    try {
      const result = await createFromClip.mutateAsync({
        title: editedTitle || preview.title,
        description: preview.content,
        definitionL5: editedExcerpt || preview.excerpt,
        domain: preview.siteName || undefined,
      })

      onOpenChange(false)
      router.push(`/concepts/${result.id}`)
    } catch {
      // 에러는 createFromClip.error에서 처리
    }
  }, [preview, editedTitle, editedExcerpt, createFromClip, router, onOpenChange])

  // Enter 키로 클리핑
  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key === "Enter" && !clipPreview.isPending && url.trim()) {
        e.preventDefault()
        handleClip()
      }
    },
    [handleClip, clipPreview.isPending, url]
  )

  if (!open) return null

  return (
    <div className="fixed inset-0 z-50">
      {/* 배경 오버레이 */}
      <div
        className="absolute inset-0 bg-black/50 backdrop-blur-sm"
        onClick={() => onOpenChange(false)}
      />

      {/* 다이얼로그 */}
      <div className="absolute left-1/2 top-[10%] -translate-x-1/2 w-full max-w-2xl px-4">
        <Card className="shadow-2xl">
          {/* 헤더 */}
          <div className="flex items-center justify-between border-b px-6 py-4">
            <div className="flex items-center gap-2">
              <Link2 className="h-5 w-5 text-primary" />
              <h2 className="text-lg font-semibold">웹 페이지 클립</h2>
            </div>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => onOpenChange(false)}
            >
              <X className="h-4 w-4" />
            </Button>
          </div>

          <CardContent className="p-6 space-y-6">
            {/* URL 입력 */}
            <div className="space-y-2">
              <Label htmlFor="url">URL</Label>
              <div className="flex gap-2">
                <Input
                  id="url"
                  type="url"
                  placeholder="https://example.com/article"
                  value={url}
                  onChange={(e) => setUrl(e.target.value)}
                  onKeyDown={handleKeyDown}
                  disabled={clipPreview.isPending}
                  autoFocus
                />
                <Button
                  onClick={handleClip}
                  disabled={!url.trim() || clipPreview.isPending}
                >
                  {clipPreview.isPending ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      클리핑 중...
                    </>
                  ) : (
                    "클립"
                  )}
                </Button>
              </div>
              {clipPreview.error && (
                <p className="text-sm text-destructive flex items-center gap-1">
                  <AlertCircle className="h-4 w-4" />
                  {clipPreview.error.message}
                </p>
              )}
            </div>

            {/* 미리보기 */}
            {preview && (
              <div className="space-y-4 pt-4 border-t">
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Check className="h-4 w-4 text-green-500" />
                  콘텐츠를 성공적으로 추출했습니다
                </div>

                {/* 제목 편집 */}
                <div className="space-y-2">
                  <Label htmlFor="title">제목</Label>
                  <Input
                    id="title"
                    value={editedTitle}
                    onChange={(e) => setEditedTitle(e.target.value)}
                    placeholder="개념 제목"
                  />
                </div>

                {/* 요약 편집 */}
                <div className="space-y-2">
                  <Label htmlFor="excerpt">한 줄 정의 (L5)</Label>
                  <Input
                    id="excerpt"
                    value={editedExcerpt}
                    onChange={(e) => setEditedExcerpt(e.target.value)}
                    placeholder="5살에게 설명하듯 한 문장으로"
                  />
                </div>

                {/* 메타 정보 */}
                <div className="flex flex-wrap gap-2 text-xs text-muted-foreground">
                  {preview.siteName && (
                    <span className="px-2 py-1 bg-muted rounded">
                      {preview.siteName}
                    </span>
                  )}
                  {preview.byline && (
                    <span className="px-2 py-1 bg-muted rounded">
                      {preview.byline}
                    </span>
                  )}
                  <a
                    href={preview.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-2 py-1 bg-muted rounded hover:bg-accent flex items-center gap-1"
                  >
                    원본 보기
                    <ExternalLink className="h-3 w-3" />
                  </a>
                </div>

                {/* 본문 미리보기 */}
                <div className="space-y-2">
                  <Label>본문 미리보기</Label>
                  <div className="max-h-48 overflow-y-auto p-4 bg-muted/50 rounded-lg text-sm">
                    <div className="prose prose-sm dark:prose-invert max-w-none line-clamp-10">
                      {preview.content.substring(0, 1000)}
                      {preview.content.length > 1000 && "..."}
                    </div>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {preview.content.length.toLocaleString()}자
                  </p>
                </div>

                {/* 저장 버튼 */}
                <div className="flex justify-end gap-2 pt-4">
                  <Button variant="outline" onClick={() => setPreview(null)}>
                    다시 클립
                  </Button>
                  <Button
                    onClick={handleSave}
                    disabled={createFromClip.isPending}
                  >
                    {createFromClip.isPending ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        저장 중...
                      </>
                    ) : (
                      <>
                        <FileText className="mr-2 h-4 w-4" />
                        개념으로 저장
                      </>
                    )}
                  </Button>
                </div>

                {createFromClip.error && (
                  <p className="text-sm text-destructive flex items-center gap-1">
                    <AlertCircle className="h-4 w-4" />
                    {createFromClip.error.message}
                  </p>
                )}
              </div>
            )}

            {/* 도움말 */}
            {!preview && !clipPreview.isPending && (
              <div className="text-sm text-muted-foreground space-y-2 pt-4 border-t">
                <p className="font-medium">사용법</p>
                <ul className="list-disc list-inside space-y-1">
                  <li>웹 페이지 URL을 입력하고 &quot;클립&quot; 버튼을 클릭하세요</li>
                  <li>추출된 콘텐츠를 확인하고 필요시 제목/요약을 수정하세요</li>
                  <li>&quot;개념으로 저장&quot;을 클릭하면 새 개념이 생성됩니다</li>
                </ul>
                <p className="text-xs pt-2">
                  * 일부 사이트는 봇 차단으로 인해 클리핑이 불가능할 수 있습니다
                </p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
