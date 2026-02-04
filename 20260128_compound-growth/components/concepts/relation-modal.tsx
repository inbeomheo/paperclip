"use client";

import { useState } from "react";
import { X, Link as LinkIcon, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useConcepts, useCreateRelation, useDeleteRelation } from "@/hooks";
import { RELATION_TYPES } from "@/lib/constants";
import type { Concept, RelationType } from "@/types";

interface RelationModalProps {
  concept: Concept;
  onClose: () => void;
}

export function RelationModal({ concept, onClose }: RelationModalProps) {
  const [selectedConceptId, setSelectedConceptId] = useState("");
  const [relationType, setRelationType] = useState<RelationType>("is-a");
  const [label, setLabel] = useState("");
  const [direction, setDirection] = useState<"from" | "to">("from");

  const { data: concepts } = useConcepts();
  const createRelation = useCreateRelation();
  const deleteRelation = useDeleteRelation();

  const availableConcepts = concepts?.filter((c) => c.id !== concept.id) || [];

  const existingRelations = [
    ...(concept.relationsFrom || []),
    ...(concept.relationsTo || []),
  ];

  const handleCreate = async () => {
    if (!selectedConceptId) return;

    const data = {
      fromId: direction === "from" ? concept.id : selectedConceptId,
      toId: direction === "from" ? selectedConceptId : concept.id,
      relationType,
      label: label.trim() || undefined,
    };

    await createRelation.mutateAsync(data);
    setSelectedConceptId("");
    setLabel("");
  };

  const handleDelete = async (relationId: string) => {
    if (!confirm("이 관계를 삭제하시겠습니까?")) return;
    await deleteRelation.mutateAsync(relationId);
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <Card className="w-full max-w-lg max-h-[90vh] overflow-y-auto">
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="flex items-center gap-2">
            <LinkIcon className="h-5 w-5" />
            관계 관리
          </CardTitle>
          <Button variant="ghost" size="sm" onClick={onClose}>
            <X className="h-4 w-4" />
          </Button>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* 새 관계 추가 */}
          <div className="space-y-4 p-4 bg-gray-50 rounded-lg">
            <h3 className="font-medium">새 관계 추가</h3>

            <div className="flex items-center gap-2 text-sm">
              <Badge variant="outline">{concept.title}</Badge>
              <Select
                value={direction}
                onChange={(e) => setDirection(e.target.value as "from" | "to")}
                className="w-24"
              >
                <option value="from">→</option>
                <option value="to">←</option>
              </Select>
              <span className="text-gray-500">연결</span>
            </div>

            <div>
              <label className="block text-sm font-medium mb-1">대상 개념</label>
              <Select
                value={selectedConceptId}
                onChange={(e) => setSelectedConceptId(e.target.value)}
              >
                <option value="">선택하세요</option>
                {availableConcepts.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.title}
                  </option>
                ))}
              </Select>
            </div>

            <div>
              <label className="block text-sm font-medium mb-1">관계 유형</label>
              <Select
                value={relationType}
                onChange={(e) => setRelationType(e.target.value as RelationType)}
              >
                {Object.entries(RELATION_TYPES).map(([key, value]) => (
                  <option key={key} value={key}>
                    {value.label}
                  </option>
                ))}
              </Select>
            </div>

            <div>
              <label className="block text-sm font-medium mb-1">레이블 (선택)</label>
              <Input
                value={label}
                onChange={(e) => setLabel(e.target.value)}
                placeholder="관계를 설명하는 레이블"
              />
            </div>

            <Button
              onClick={handleCreate}
              disabled={!selectedConceptId || createRelation.isPending}
              className="w-full"
            >
              {createRelation.isPending ? "추가 중..." : "관계 추가"}
            </Button>
          </div>

          {/* 기존 관계 목록 */}
          <div>
            <h3 className="font-medium mb-3">기존 관계 ({existingRelations.length})</h3>
            {existingRelations.length === 0 ? (
              <p className="text-sm text-gray-500 text-center py-4">
                연결된 관계가 없습니다.
              </p>
            ) : (
              <div className="space-y-2">
                {existingRelations.map((relation) => {
                  const isFrom = relation.fromId === concept.id;
                  const relatedConcept = isFrom ? relation.to : relation.from;
                  const typeInfo = RELATION_TYPES[relation.relationType as RelationType];

                  return (
                    <div
                      key={relation.id}
                      className="flex items-center justify-between p-3 bg-gray-50 rounded-lg"
                    >
                      <div className="flex items-center gap-2 text-sm">
                        <Badge variant="outline" className="shrink-0">
                          {concept.title}
                        </Badge>
                        <ArrowRight className="h-4 w-4 text-gray-400 shrink-0" />
                        <Badge
                          style={{
                            borderColor: typeInfo.color,
                            color: typeInfo.color,
                          }}
                          variant="outline"
                          className="shrink-0"
                        >
                          {relation.label || typeInfo.label}
                        </Badge>
                        <ArrowRight className="h-4 w-4 text-gray-400 shrink-0" />
                        <Badge variant="outline" className="shrink-0">
                          {relatedConcept?.title}
                        </Badge>
                      </div>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleDelete(relation.id)}
                        disabled={deleteRelation.isPending}
                        className="text-red-500 hover:text-red-700 shrink-0"
                      >
                        <X className="h-4 w-4" />
                      </Button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
