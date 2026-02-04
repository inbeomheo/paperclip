"use client";

import { useState } from "react";
import { X, FileText, BookOpen, Lightbulb, Brain, Layers, Scale } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { TagInput } from "@/components/ui/tag-input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { MarkdownEditor } from "@/components/editor";
import { AiTagSuggestions } from "./ai-tag-suggestions";
import { useCreateConcept, useUpdateConcept } from "@/hooks";
import { CONCEPT_STATUS, CONCEPT_TYPES, DOMAINS, CONCEPT_TEMPLATES } from "@/lib/constants";
import type { Concept, CreateConceptInput, ConceptStatus } from "@/types";

const ICON_MAP: Record<string, React.ElementType> = {
  FileText,
  BookOpen,
  Lightbulb,
  Brain,
  Layers,
  Scale,
};

interface ConceptFormProps {
  concept?: Concept;
  onClose: () => void;
  onSuccess?: () => void;
}

export function ConceptForm({ concept, onClose, onSuccess }: ConceptFormProps) {
  const [step, setStep] = useState<"template" | "form">(concept ? "form" : "template");
  const [tags, setTags] = useState<string[]>(
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    concept?.tags?.map((t: any) => t.tag?.name).filter(Boolean) || []
  );
  const [formData, setFormData] = useState<CreateConceptInput>({
    title: concept?.title || "",
    description: concept?.description || "",
    definitionL5: concept?.definitionL5 || "",
    type: concept?.type || "concept",
    status: (concept?.status as ConceptStatus) || "seedling",
    domain: concept?.domain || "",
  });

  const createConcept = useCreateConcept();
  const updateConcept = useUpdateConcept();

  const isEditing = !!concept;
  const isPending = createConcept.isPending || updateConcept.isPending;

  const handleTemplateSelect = (templateId: string) => {
    const template = CONCEPT_TEMPLATES.find((t) => t.id === templateId);
    if (template) {
      setFormData({
        ...formData,
        description: template.template.description,
        definitionL5: template.template.definitionL5,
        type: template.template.type,
        domain: template.template.domain,
      });
    }
    setStep("form");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.title.trim()) return;

    const submitData = { ...formData, tags };

    try {
      if (isEditing) {
        await updateConcept.mutateAsync({ id: concept.id, data: submitData });
      } else {
        await createConcept.mutateAsync(submitData);
      }
      onSuccess?.();
      onClose();
    } catch (error) {
      console.error("Failed to save concept:", error);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <Card className="w-full max-w-lg max-h-[90vh] overflow-y-auto dark:bg-gray-800 dark:border-gray-700">
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="dark:text-white">
            {isEditing ? "개념 수정" : step === "template" ? "템플릿 선택" : "새 개념 만들기"}
          </CardTitle>
          <Button variant="ghost" size="sm" onClick={onClose}>
            <X className="h-4 w-4" />
          </Button>
        </CardHeader>
        <CardContent>
          {step === "template" && !isEditing ? (
            <div className="space-y-3">
              <p className="text-sm text-gray-500 dark:text-gray-400 mb-4">
                템플릿을 선택하여 빠르게 시작하세요
              </p>
              <div className="grid grid-cols-2 gap-3">
                {CONCEPT_TEMPLATES.map((template) => {
                  const IconComponent = ICON_MAP[template.icon] || FileText;
                  return (
                    <button
                      key={template.id}
                      onClick={() => handleTemplateSelect(template.id)}
                      className="flex flex-col items-center gap-2 p-4 rounded-lg border border-gray-200 dark:border-gray-600 hover:border-blue-500 dark:hover:border-blue-400 hover:bg-blue-50 dark:hover:bg-blue-900/20 transition-all text-left"
                    >
                      <IconComponent className="h-6 w-6 text-blue-600 dark:text-blue-400" />
                      <div className="text-center">
                        <p className="font-medium text-sm dark:text-white">{template.name}</p>
                        <p className="text-xs text-gray-500 dark:text-gray-400">{template.description}</p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium mb-1">제목 *</label>
              <Input
                value={formData.title}
                onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                placeholder="개념의 이름"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-1">설명</label>
              <MarkdownEditor
                value={formData.description || ""}
                onChange={(value) => setFormData({ ...formData, description: value })}
                placeholder="이 개념에 대한 설명 (마크다운 지원, [[로 다른 개념 연결)"
                minHeight="120px"
                defaultViewMode="edit"
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-1">파인만 설명 (5살도 이해할 수 있게)</label>
              <MarkdownEditor
                value={formData.definitionL5 || ""}
                onChange={(value) => setFormData({ ...formData, definitionL5: value })}
                placeholder="5살 아이도 이해할 수 있게 설명해보세요 (마크다운 지원)"
                minHeight="120px"
                defaultViewMode="edit"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium mb-1">유형</label>
                <Select
                  value={formData.type}
                  onChange={(e) => setFormData({ ...formData, type: e.target.value })}
                >
                  {CONCEPT_TYPES.map((type) => (
                    <option key={type.value} value={type.value}>
                      {type.label}
                    </option>
                  ))}
                </Select>
              </div>

              <div>
                <label className="block text-sm font-medium mb-1">상태</label>
                <Select
                  value={formData.status}
                  onChange={(e) => setFormData({ ...formData, status: e.target.value as ConceptStatus })}
                >
                  {Object.entries(CONCEPT_STATUS).map(([key, value]) => (
                    <option key={key} value={key}>
                      {value.label}
                    </option>
                  ))}
                </Select>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium mb-1">도메인</label>
              <Select
                value={formData.domain || ""}
                onChange={(e) => setFormData({ ...formData, domain: e.target.value })}
              >
                <option value="">선택하세요</option>
                {DOMAINS.map((domain) => (
                  <option key={domain.value} value={domain.value}>
                    {domain.label}
                  </option>
                ))}
              </Select>
            </div>

            <div>
              <label className="block text-sm font-medium mb-1">태그</label>
              <TagInput
                value={tags}
                onChange={setTags}
                placeholder="#태그 추가 (Enter로 확인)"
              />
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                설명에서 #해시태그도 자동 추출됩니다
              </p>
            </div>

            {/* AI 자동 태깅 */}
            <AiTagSuggestions
              title={formData.title}
              description={formData.description}
              currentTags={tags}
              currentDomain={formData.domain}
              currentType={formData.type}
              onApplyTags={setTags}
              onApplyDomain={(domain) => setFormData({ ...formData, domain })}
              onApplyType={(type) => setFormData({ ...formData, type })}
            />

            <div className="flex gap-2 pt-4">
              {!isEditing && (
                <Button type="button" variant="outline" onClick={() => setStep("template")} className="flex-1">
                  뒤로
                </Button>
              )}
              <Button type="button" variant="outline" onClick={onClose} className="flex-1">
                취소
              </Button>
              <Button type="submit" disabled={isPending || !formData.title.trim()} className="flex-1">
                {isPending ? "저장 중..." : isEditing ? "수정" : "생성"}
              </Button>
            </div>
          </form>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
