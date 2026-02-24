"use client";

import { useState } from "react";
import { FileText, Plus, Star, Trash2, Edit2 } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  useTemplates,
  useCreateTemplate,
  useUpdateTemplate,
  useDeleteTemplate,
  DEFAULT_TEMPLATES,
  Template,
} from "@/hooks/use-templates";

const TYPE_LABELS: Record<string, string> = {
  concept: "개념 노트",
  daily: "일간 노트",
  socrates: "소크라테스",
};

export function TemplateManager() {
  const [selectedType, setSelectedType] = useState<"concept" | "daily" | "socrates">("concept");
  const [isCreating, setIsCreating] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [newName, setNewName] = useState("");

  const { data: templates = [], isLoading } = useTemplates(selectedType);
  const createMutation = useCreateTemplate();
  const updateMutation = useUpdateTemplate();
  const deleteMutation = useDeleteTemplate();

  const handleCreate = () => {
    if (!newName.trim()) return;

    createMutation.mutate({
      name: newName.trim(),
      type: selectedType,
      content: DEFAULT_TEMPLATES[selectedType],
    });

    setNewName("");
    setIsCreating(false);
  };

  const handleSetDefault = (template: Template) => {
    updateMutation.mutate({
      id: template.id,
      isDefault: !template.isDefault,
    });
  };

  const handleDelete = (id: string) => {
    if (confirm("이 템플릿을 삭제하시겠습니까?")) {
      deleteMutation.mutate(id);
    }
  };

  const handleRename = (id: string) => {
    if (!newName.trim()) return;

    updateMutation.mutate({
      id,
      name: newName.trim(),
    });

    setEditingId(null);
    setNewName("");
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg flex items-center gap-2">
          <FileText className="h-5 w-5" />
          템플릿 관리
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <p className="text-sm text-gray-600 dark:text-gray-400">
          노트 작성 시 사용할 기본 템플릿을 관리하세요. 기본 템플릿은 새 노트 생성 시 자동 적용됩니다.
        </p>

        {/* 타입 선택 */}
        <div className="flex gap-2">
          {(["concept", "daily", "socrates"] as const).map((type) => (
            <Button
              key={type}
              variant={selectedType === type ? "default" : "outline"}
              size="sm"
              onClick={() => setSelectedType(type)}
            >
              {TYPE_LABELS[type]}
            </Button>
          ))}
        </div>

        {/* 템플릿 목록 */}
        <div className="space-y-2">
          {isLoading ? (
            <p className="text-sm text-gray-500">로딩 중...</p>
          ) : templates.length === 0 ? (
            <p className="text-sm text-gray-500">
              등록된 템플릿이 없습니다.
            </p>
          ) : (
            templates.map((template) => (
              <div
                key={template.id}
                className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-800 rounded-lg"
              >
                {editingId === template.id ? (
                  <div className="flex items-center gap-2 flex-1">
                    <Input
                      value={newName}
                      onChange={(e) => setNewName(e.target.value)}
                      placeholder="템플릿 이름"
                      className="h-8"
                      onKeyDown={(e) => {
                        if (e.key === "Enter") handleRename(template.id);
                        if (e.key === "Escape") {
                          setEditingId(null);
                          setNewName("");
                        }
                      }}
                      autoFocus
                    />
                    <Button size="sm" onClick={() => handleRename(template.id)}>
                      저장
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => {
                        setEditingId(null);
                        setNewName("");
                      }}
                    >
                      취소
                    </Button>
                  </div>
                ) : (
                  <>
                    <div className="flex items-center gap-2">
                      <span className="font-medium dark:text-white">
                        {template.name}
                      </span>
                      {template.isDefault && (
                        <span className="text-xs px-2 py-0.5 bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 rounded-full">
                          기본
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-1">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleSetDefault(template)}
                        title={template.isDefault ? "기본 해제" : "기본으로 설정"}
                      >
                        <Star
                          className={`h-4 w-4 ${
                            template.isDefault
                              ? "fill-yellow-400 text-yellow-400"
                              : "text-gray-400"
                          }`}
                        />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          setEditingId(template.id);
                          setNewName(template.name);
                        }}
                      >
                        <Edit2 className="h-4 w-4 text-gray-500" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleDelete(template.id)}
                      >
                        <Trash2 className="h-4 w-4 text-red-500" />
                      </Button>
                    </div>
                  </>
                )}
              </div>
            ))
          )}
        </div>

        {/* 새 템플릿 생성 */}
        {isCreating ? (
          <div className="flex items-center gap-2">
            <Input
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="템플릿 이름"
              className="flex-1"
              onKeyDown={(e) => {
                if (e.key === "Enter") handleCreate();
                if (e.key === "Escape") {
                  setIsCreating(false);
                  setNewName("");
                }
              }}
              autoFocus
            />
            <Button onClick={handleCreate} disabled={!newName.trim()}>
              생성
            </Button>
            <Button
              variant="ghost"
              onClick={() => {
                setIsCreating(false);
                setNewName("");
              }}
            >
              취소
            </Button>
          </div>
        ) : (
          <Button
            variant="outline"
            size="sm"
            onClick={() => setIsCreating(true)}
            className="w-full"
          >
            <Plus className="h-4 w-4 mr-2" />
            새 템플릿 추가
          </Button>
        )}
      </CardContent>
    </Card>
  );
}
