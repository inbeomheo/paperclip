"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { FileText } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import { Select } from "@/components/ui/select"
import { MarkdownEditor } from "@/components/ui/markdown-editor"
import { MarkdownHelp } from "@/components/ui/markdown-help"
import { TagInput } from "@/components/ui/tag-input"
import { VoiceRecorder } from "@/components/voice/voice-recorder"
import { useCreateConcept, useUpdateConcept } from "@/hooks/use-concepts"
import { useTemplates, type Template } from "@/hooks/use-templates"
import { CONCEPT_STATUS, COMMON_DOMAINS } from "@/lib/constants"
import type { Concept, ConceptStatus, ConceptType } from "@/types"

interface Tag {
  id: string
  name: string
  color: string
}

interface ConceptFormProps {
  concept?: Concept & { tags?: { tag: Tag }[] }
  onSuccess?: () => void
  initialTitle?: string
}

export function ConceptForm({ concept, onSuccess, initialTitle }: ConceptFormProps) {
  const router = useRouter()
  const createMutation = useCreateConcept()
  const updateMutation = useUpdateConcept()
  const { data: templates } = useTemplates()
  const isEditing = !!concept

  const [selectedTemplateId, setSelectedTemplateId] = useState<string>("")
  const [formData, setFormData] = useState({
    title: concept?.title || initialTitle || "",
    description: concept?.description || "",
    definitionL5: concept?.definitionL5 || "",
    type: (concept?.type || "concept") as ConceptType,
    status: (concept?.status || "seedling") as ConceptStatus,
    domain: concept?.domain || "",
  })

  const [selectedTags, setSelectedTags] = useState<Tag[]>(
    concept?.tags?.map((t) => t.tag) || []
  )

  // 템플릿 선택시 폼 데이터 업데이트
  const handleTemplateChange = (templateId: string) => {
    setSelectedTemplateId(templateId)

    if (!templateId) return

    const template = templates?.find((t) => t.id === templateId)
    if (!template) return

    setFormData((prev) => ({
      ...prev,
      description: template.descriptionTpl || prev.description,
      definitionL5: template.definitionL5 || prev.definitionL5,
      type: (template.type as ConceptType) || prev.type,
      domain: template.domain || prev.domain,
    }))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    try {
      const data = {
        ...formData,
        tagIds: selectedTags.map((t) => t.id),
      }

      if (isEditing && concept) {
        await updateMutation.mutateAsync({ id: concept.id, ...data })
      } else {
        await createMutation.mutateAsync(data)
      }
      onSuccess?.()
      router.push("/concepts")
    } catch (error) {
      console.error("Failed to save concept:", error)
    }
  }

  const isPending = createMutation.isPending || updateMutation.isPending

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* 템플릿 선택 (새 개념 생성시에만 표시) */}
      {!isEditing && templates && templates.length > 0 && (
        <div className="space-y-2">
          <Label htmlFor="template" className="flex items-center gap-2">
            <FileText className="h-4 w-4" />
            템플릿 선택 (선택사항)
          </Label>
          <Select
            id="template"
            value={selectedTemplateId}
            onChange={(e) => handleTemplateChange(e.target.value)}
          >
            <option value="">템플릿 없이 시작</option>
            {templates.map((template) => (
              <option key={template.id} value={template.id}>
                {template.name}
                {template.description ? ` - ${template.description}` : ""}
              </option>
            ))}
          </Select>
        </div>
      )}

      <div className="space-y-2">
        <Label htmlFor="title">제목 *</Label>
        <Input
          id="title"
          value={formData.title}
          onChange={(e) => setFormData({ ...formData, title: e.target.value })}
          placeholder="개념의 제목을 입력하세요"
          required
        />
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <Label>설명 (마크다운 지원)</Label>
          <MarkdownHelp />
        </div>
        <MarkdownEditor
          value={formData.description}
          onChange={(value) => setFormData({ ...formData, description: value })}
          placeholder="개념에 대한 상세 설명을 입력하세요. **굵게**, *기울임*, `코드` 등 마크다운 문법을 사용할 수 있습니다."
          height={200}
        />
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <Label htmlFor="definitionL5">5살에게 설명하기 (파인만 기법)</Label>
          <VoiceRecorder
            onTranscript={(text) =>
              setFormData({
                ...formData,
                definitionL5: formData.definitionL5
                  ? `${formData.definitionL5}\n${text}`
                  : text,
              })
            }
          />
        </div>
        <Textarea
          id="definitionL5"
          value={formData.definitionL5}
          onChange={(e) =>
            setFormData({ ...formData, definitionL5: e.target.value })
          }
          placeholder="이 개념을 5살 아이에게 설명한다면?"
          rows={3}
        />
      </div>

      <div className="space-y-2">
        <Label>태그</Label>
        <TagInput selectedTags={selectedTags} onTagsChange={setSelectedTags} />
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="status">상태</Label>
          <Select
            id="status"
            value={formData.status}
            onChange={(e) =>
              setFormData({
                ...formData,
                status: e.target.value as ConceptStatus,
              })
            }
          >
            {Object.entries(CONCEPT_STATUS).map(([key, { label }]) => (
              <option key={key} value={key}>
                {label}
              </option>
            ))}
          </Select>
        </div>

        <div className="space-y-2">
          <Label htmlFor="type">타입</Label>
          <Select
            id="type"
            value={formData.type}
            onChange={(e) =>
              setFormData({ ...formData, type: e.target.value as ConceptType })
            }
          >
            <option value="concept">개념</option>
            <option value="pattern">패턴</option>
          </Select>
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="domain">도메인</Label>
        <Select
          id="domain"
          value={formData.domain}
          onChange={(e) => setFormData({ ...formData, domain: e.target.value })}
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
          {isPending ? "저장 중..." : isEditing ? "수정" : "생성"}
        </Button>
        <Button
          type="button"
          variant="outline"
          onClick={() => router.back()}
        >
          취소
        </Button>
      </div>
    </form>
  )
}
