"use client"

import { useState } from "react"
import Link from "next/link"
import { Plus, Tag as TagIcon, Pencil, Trash2, X, Check } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { useTags, useCreateTag, useUpdateTag, useDeleteTag } from "@/hooks/use-tags"

// 미리 정의된 색상 팔레트
const COLOR_PALETTE = [
  "#ef4444", // red
  "#f97316", // orange
  "#f59e0b", // amber
  "#eab308", // yellow
  "#84cc16", // lime
  "#22c55e", // green
  "#10b981", // emerald
  "#14b8a6", // teal
  "#06b6d4", // cyan
  "#0ea5e9", // sky
  "#3b82f6", // blue
  "#6366f1", // indigo
  "#8b5cf6", // violet
  "#a855f7", // purple
  "#d946ef", // fuchsia
  "#ec4899", // pink
]

export default function TagsPage() {
  const { data: tags = [], isLoading } = useTags()
  const createTag = useCreateTag()
  const updateTag = useUpdateTag()
  const deleteTag = useDeleteTag()

  const [isCreating, setIsCreating] = useState(false)
  const [newTagName, setNewTagName] = useState("")
  const [newTagColor, setNewTagColor] = useState("#6366f1")

  const [editingId, setEditingId] = useState<string | null>(null)
  const [editName, setEditName] = useState("")
  const [editColor, setEditColor] = useState("")

  const handleCreate = async () => {
    if (!newTagName.trim()) return

    try {
      await createTag.mutateAsync({
        name: newTagName.trim(),
        color: newTagColor,
      })
      setNewTagName("")
      setNewTagColor("#6366f1")
      setIsCreating(false)
    } catch (error: any) {
      alert(error.message)
    }
  }

  const handleStartEdit = (tag: { id: string; name: string; color: string }) => {
    setEditingId(tag.id)
    setEditName(tag.name)
    setEditColor(tag.color)
  }

  const handleSaveEdit = async () => {
    if (!editingId || !editName.trim()) return

    try {
      await updateTag.mutateAsync({
        id: editingId,
        name: editName.trim(),
        color: editColor,
      })
      setEditingId(null)
    } catch (error: any) {
      alert(error.message)
    }
  }

  const handleDelete = async (id: string, name: string) => {
    if (!confirm(`"${name}" 태그를 삭제하시겠습니까?\n연결된 개념에서 이 태그가 제거됩니다.`)) {
      return
    }

    try {
      await deleteTag.mutateAsync(id)
    } catch (error: any) {
      alert(error.message)
    }
  }

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">태그 관리</h1>
          <p className="text-muted-foreground">로딩 중...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* 헤더 */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">태그 관리</h1>
          <p className="text-muted-foreground">
            태그를 생성하고 관리하세요 ({tags.length}개)
          </p>
        </div>
        {!isCreating && (
          <Button onClick={() => setIsCreating(true)}>
            <Plus className="h-4 w-4 mr-2" />
            태그 추가
          </Button>
        )}
      </div>

      {/* 새 태그 생성 폼 */}
      {isCreating && (
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">새 태그 만들기</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex gap-4">
              <Input
                placeholder="태그 이름"
                value={newTagName}
                onChange={(e) => setNewTagName(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleCreate()}
                autoFocus
              />
              <div className="flex gap-1">
                {COLOR_PALETTE.slice(0, 8).map((color) => (
                  <button
                    key={color}
                    className={`w-8 h-8 rounded-full transition-transform ${
                      newTagColor === color ? "ring-2 ring-offset-2 ring-primary scale-110" : ""
                    }`}
                    style={{ backgroundColor: color }}
                    onClick={() => setNewTagColor(color)}
                  />
                ))}
              </div>
            </div>
            <div className="flex gap-1">
              {COLOR_PALETTE.slice(8).map((color) => (
                <button
                  key={color}
                  className={`w-8 h-8 rounded-full transition-transform ${
                    newTagColor === color ? "ring-2 ring-offset-2 ring-primary scale-110" : ""
                  }`}
                  style={{ backgroundColor: color }}
                  onClick={() => setNewTagColor(color)}
                />
              ))}
            </div>
            <div className="flex gap-2 justify-end">
              <Button variant="outline" onClick={() => setIsCreating(false)}>
                취소
              </Button>
              <Button onClick={handleCreate} disabled={createTag.isPending}>
                {createTag.isPending ? "생성 중..." : "생성"}
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* 태그 목록 */}
      {tags.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center">
            <TagIcon className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
            <p className="text-muted-foreground mb-4">
              아직 태그가 없습니다.
            </p>
            <Button variant="outline" onClick={() => setIsCreating(true)}>
              <Plus className="h-4 w-4 mr-2" />
              첫 태그 만들기
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {tags.map((tag) => (
            <Card key={tag.id} className="group">
              <CardContent className="pt-6">
                {editingId === tag.id ? (
                  // 편집 모드
                  <div className="space-y-3">
                    <Input
                      value={editName}
                      onChange={(e) => setEditName(e.target.value)}
                      onKeyDown={(e) => e.key === "Enter" && handleSaveEdit()}
                      autoFocus
                    />
                    <div className="flex flex-wrap gap-1">
                      {COLOR_PALETTE.map((color) => (
                        <button
                          key={color}
                          className={`w-6 h-6 rounded-full transition-transform ${
                            editColor === color ? "ring-2 ring-offset-1 ring-primary scale-110" : ""
                          }`}
                          style={{ backgroundColor: color }}
                          onClick={() => setEditColor(color)}
                        />
                      ))}
                    </div>
                    <div className="flex gap-2 justify-end">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setEditingId(null)}
                      >
                        <X className="h-4 w-4" />
                      </Button>
                      <Button
                        size="sm"
                        onClick={handleSaveEdit}
                        disabled={updateTag.isPending}
                      >
                        <Check className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                ) : (
                  // 보기 모드
                  <div className="flex items-center justify-between">
                    <Link
                      href={`/tags/${tag.id}`}
                      className="flex items-center gap-3 flex-1 hover:opacity-80"
                    >
                      <div
                        className="w-10 h-10 rounded-full flex items-center justify-center text-white font-bold"
                        style={{ backgroundColor: tag.color }}
                      >
                        {tag.name.charAt(0).toUpperCase()}
                      </div>
                      <div>
                        <p className="font-medium">{tag.name}</p>
                        <p className="text-sm text-muted-foreground">
                          {tag._count?.concepts || 0}개 개념
                        </p>
                      </div>
                    </Link>
                    <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => handleStartEdit(tag)}
                      >
                        <Pencil className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => handleDelete(tag.id, tag.name)}
                        disabled={deleteTag.isPending}
                      >
                        <Trash2 className="h-4 w-4 text-destructive" />
                      </Button>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}
