"use client"

import { useState } from "react"
import { Plus, FileText, Trash2, Edit, Copy, Lock } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import { Select } from "@/components/ui/select"
import { MarkdownEditor } from "@/components/ui/markdown-editor"
import {
  useTemplates,
  useCreateTemplate,
  useUpdateTemplate,
  useDeleteTemplate,
  type Template,
  type CreateTemplateInput,
} from "@/hooks/use-templates"
import { COMMON_DOMAINS } from "@/lib/constants"

export default function TemplatesPage() {
  const { data: templates, isLoading } = useTemplates()
  const createMutation = useCreateTemplate()
  const updateMutation = useUpdateTemplate()
  const deleteMutation = useDeleteTemplate()

  const [showForm, setShowForm] = useState(false)
  const [editingTemplate, setEditingTemplate] = useState<Template | null>(null)
  const [formData, setFormData] = useState<CreateTemplateInput>({
    name: "",
    description: "",
    descriptionTpl: "",
    definitionL5: "",
    type: "concept",
    domain: "",
  })

  const resetForm = () => {
    setFormData({
      name: "",
      description: "",
      descriptionTpl: "",
      definitionL5: "",
      type: "concept",
      domain: "",
    })
    setEditingTemplate(null)
    setShowForm(false)
  }

  const handleEdit = (template: Template) => {
    if (template.isDefault) return
    setEditingTemplate(template)
    setFormData({
      name: template.name,
      description: template.description || "",
      descriptionTpl: template.descriptionTpl || "",
      definitionL5: template.definitionL5 || "",
      type: template.type,
      domain: template.domain || "",
    })
    setShowForm(true)
  }

  const handleDuplicate = (template: Template) => {
    setEditingTemplate(null)
    setFormData({
      name: `${template.name} (복사본)`,
      description: template.description || "",
      descriptionTpl: template.descriptionTpl || "",
      definitionL5: template.definitionL5 || "",
      type: template.type,
      domain: template.domain || "",
    })
    setShowForm(true)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    try {
      if (editingTemplate) {
        await updateMutation.mutateAsync({
          id: editingTemplate.id,
          ...formData,
        })
      } else {
        await createMutation.mutateAsync(formData)
      }
      resetForm()
    } catch (error) {
      console.error("Failed to save template:", error)
    }
  }

  const handleDelete = async (id: string) => {
    if (!confirm("정말 이 템플릿을 삭제하시겠습니까?")) return

    try {
      await deleteMutation.mutateAsync(id)
    } catch (error) {
      console.error("Failed to delete template:", error)
    }
  }

  const isPending =
    createMutation.isPending ||
    updateMutation.isPending ||
    deleteMutation.isPending

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">템플릿 관리</h1>
          <p className="text-muted-foreground">
            자주 사용하는 개념 구조를 템플릿으로 저장하세요
          </p>
        </div>
        <Button onClick={() => setShowForm(true)} disabled={showForm}>
          <Plus className="h-4 w-4 mr-2" />
          새 템플릿
        </Button>
      </div>

      {/* 템플릿 생성/수정 폼 */}
      {showForm && (
        <Card>
          <CardHeader>
            <CardTitle>
              {editingTemplate ? "템플릿 수정" : "새 템플릿 만들기"}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="name">템플릿 이름 *</Label>
                  <Input
                    id="name"
                    value={formData.name}
                    onChange={(e) =>
                      setFormData({ ...formData, name: e.target.value })
                    }
                    placeholder="예: 프로그래밍 개념"
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="type">타입</Label>
                  <Select
                    id="type"
                    value={formData.type}
                    onChange={(e) =>
                      setFormData({ ...formData, type: e.target.value })
                    }
                  >
                    <option value="concept">개념</option>
                    <option value="pattern">패턴</option>
                  </Select>
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="description">템플릿 설명</Label>
                <Input
                  id="description"
                  value={formData.description}
                  onChange={(e) =>
                    setFormData({ ...formData, description: e.target.value })
                  }
                  placeholder="이 템플릿이 언제 유용한지 설명하세요"
                />
              </div>

              <div className="space-y-2">
                <Label>설명 템플릿 (마크다운)</Label>
                <MarkdownEditor
                  value={formData.descriptionTpl || ""}
                  onChange={(value) =>
                    setFormData({ ...formData, descriptionTpl: value })
                  }
                  placeholder="개념을 설명할 때 기본 구조를 입력하세요. 예:&#10;## 정의&#10;&#10;## 특징&#10;&#10;## 예시"
                  height={150}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="definitionL5">
                  5살 설명 기본값 (선택사항)
                </Label>
                <Textarea
                  id="definitionL5"
                  value={formData.definitionL5}
                  onChange={(e) =>
                    setFormData({ ...formData, definitionL5: e.target.value })
                  }
                  placeholder="5살에게 설명하는 기본 형식"
                  rows={2}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="domain">기본 도메인</Label>
                <Select
                  id="domain"
                  value={formData.domain}
                  onChange={(e) =>
                    setFormData({ ...formData, domain: e.target.value })
                  }
                >
                  <option value="">선택 안함</option>
                  {COMMON_DOMAINS.map((domain) => (
                    <option key={domain} value={domain}>
                      {domain}
                    </option>
                  ))}
                </Select>
              </div>

              <div className="flex gap-2">
                <Button type="submit" disabled={isPending}>
                  {isPending
                    ? "저장 중..."
                    : editingTemplate
                      ? "수정"
                      : "생성"}
                </Button>
                <Button type="button" variant="outline" onClick={resetForm}>
                  취소
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {/* 템플릿 목록 */}
      {isLoading ? (
        <div className="text-center py-10">로딩 중...</div>
      ) : templates?.length === 0 ? (
        <Card>
          <CardContent className="py-10 text-center">
            <FileText className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
            <p className="text-muted-foreground">
              아직 템플릿이 없습니다. 새 템플릿을 만들어보세요!
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {templates?.map((template) => (
            <Card
              key={template.id}
              className={template.isDefault ? "border-primary/50" : ""}
            >
              <CardHeader className="pb-2">
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-2">
                    <FileText className="h-5 w-5 text-muted-foreground" />
                    <CardTitle className="text-lg">{template.name}</CardTitle>
                    {template.isDefault && (
                      <Lock className="h-4 w-4 text-muted-foreground" />
                    )}
                  </div>
                  <div className="flex gap-1">
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8"
                      onClick={() => handleDuplicate(template)}
                      title="복제"
                    >
                      <Copy className="h-4 w-4" />
                    </Button>
                    {!template.isDefault && (
                      <>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8"
                          onClick={() => handleEdit(template)}
                          title="수정"
                        >
                          <Edit className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 text-destructive"
                          onClick={() => handleDelete(template.id)}
                          disabled={isPending}
                          title="삭제"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </>
                    )}
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                {template.description && (
                  <p className="text-sm text-muted-foreground mb-2">
                    {template.description}
                  </p>
                )}
                <div className="flex flex-wrap gap-2 text-xs">
                  <span className="bg-secondary px-2 py-0.5 rounded">
                    {template.type === "concept" ? "개념" : "패턴"}
                  </span>
                  {template.domain && (
                    <span className="bg-secondary px-2 py-0.5 rounded">
                      {template.domain}
                    </span>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}
