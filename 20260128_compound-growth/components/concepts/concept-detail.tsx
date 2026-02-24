"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, Edit, Trash2, GitBranch, MessageCircle, Plus, Brain, Sparkles, Copy, Share2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { WikiLinkText } from "@/components/ui/wiki-link-text";
import { InlineEditor, type InlineEditorRef } from "@/components/ui/inline-editor";
import { ConceptForm } from "./concept-form";
import { RelationModal } from "./relation-modal";
import { InlineRelationAdd, type InlineRelationAddRef } from "./inline-relation-add";
import { ConceptPeekPanel } from "./concept-peek-panel";
import { BacklinksPanel } from "./backlinks-panel";
import { AIPanel } from "./ai-panel";
import { GenerateFlashcardsModal } from "@/components/flashcards";
import { ShareModal } from "@/components/share";
import { useConcept, useDeleteConcept, useDuplicateConcept, useUpdateConcept, useFlashcards } from "@/hooks";
import { CONCEPT_STATUS, RELATION_TYPES } from "@/lib/constants";
import { formatDate } from "@/lib/utils";
import type { ConceptStatus, RelationType } from "@/types";

interface ConceptDetailProps {
  conceptId: string;
}

export function ConceptDetail({ conceptId }: ConceptDetailProps) {
  const router = useRouter();
  const [showEditForm, setShowEditForm] = useState(false);
  const [showRelationModal, setShowRelationModal] = useState(false);
  const [showGenerateModal, setShowGenerateModal] = useState(false);
  const [showShareModal, setShowShareModal] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const [peekConceptId, setPeekConceptId] = useState<string | null>(null);

  // 키보드 단축키용 refs
  const titleEditorRef = useRef<InlineEditorRef>(null);
  const relationAddRef = useRef<InlineRelationAddRef>(null);

  // 모바일 감지
  useEffect(() => {
    const checkMobile = () => setIsMobile(window.innerWidth < 768);
    checkMobile();
    window.addEventListener("resize", checkMobile);
    return () => window.removeEventListener("resize", checkMobile);
  }, []);

  // 키보드 단축키 핸들러
  const handleKeyboardShortcuts = useCallback(
    (e: KeyboardEvent) => {
      // input, textarea, contenteditable 요소에 포커스 시 비활성화
      const target = e.target as HTMLElement;
      const isInputFocused =
        target.tagName === "INPUT" ||
        target.tagName === "TEXTAREA" ||
        target.isContentEditable;

      if (isInputFocused) return;

      // 모달이 열려있을 때는 Esc만 처리
      const anyModalOpen = showEditForm || showRelationModal || showGenerateModal || showShareModal;

      switch (e.key.toLowerCase()) {
        case "e":
          // E: 제목 편집 모드
          if (!anyModalOpen && !isMobile) {
            e.preventDefault();
            titleEditorRef.current?.startEdit();
          }
          break;
        case "r":
          // R: 관계 추가 폼 열기
          if (!anyModalOpen && !isMobile) {
            e.preventDefault();
            relationAddRef.current?.open();
          }
          break;
        case "escape":
          // Esc: 패널/모달 닫기
          if (peekConceptId) {
            setPeekConceptId(null);
          } else if (showEditForm) {
            setShowEditForm(false);
          } else if (showRelationModal) {
            setShowRelationModal(false);
          } else if (showGenerateModal) {
            setShowGenerateModal(false);
          } else if (showShareModal) {
            setShowShareModal(false);
          } else if (!isMobile) {
            relationAddRef.current?.close();
          }
          break;
      }
    },
    [showEditForm, showRelationModal, showGenerateModal, showShareModal, peekConceptId, isMobile]
  );

  // 키보드 이벤트 리스너 등록
  useEffect(() => {
    document.addEventListener("keydown", handleKeyboardShortcuts);
    return () => document.removeEventListener("keydown", handleKeyboardShortcuts);
  }, [handleKeyboardShortcuts]);

  const { data: concept, isLoading } = useConcept(conceptId);
  const { data: flashcards } = useFlashcards({ conceptId });
  const deleteConcept = useDeleteConcept();
  const duplicateConcept = useDuplicateConcept();
  const updateConcept = useUpdateConcept();

  // 인라인 편집 핸들러
  const handleUpdateTitle = async (newTitle: string) => {
    await updateConcept.mutateAsync({
      id: conceptId,
      data: { title: newTitle },
    });
  };

  const handleUpdateDescription = async (newDescription: string) => {
    await updateConcept.mutateAsync({
      id: conceptId,
      data: { description: newDescription },
    });
  };

  const handleDelete = async () => {
    if (!confirm("정말 이 개념을 삭제하시겠습니까? 관련된 모든 연결도 삭제됩니다.")) return;

    try {
      await deleteConcept.mutateAsync(conceptId);
      router.push("/concepts");
    } catch (error) {
      console.error("Failed to delete concept:", error);
    }
  };

  const handleDuplicate = async () => {
    try {
      const duplicated = await duplicateConcept.mutateAsync(conceptId);
      router.push(`/concepts/${duplicated.id}`);
    } catch (error) {
      console.error("Failed to duplicate concept:", error);
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-4">
        <div className="h-8 w-48 bg-gray-200 rounded animate-pulse" />
        <div className="h-64 bg-gray-100 rounded-lg animate-pulse" />
      </div>
    );
  }

  if (!concept) {
    return (
      <div className="text-center py-12">
        <p className="text-gray-500 mb-4">개념을 찾을 수 없습니다.</p>
        <Button onClick={() => router.push("/concepts")}>목록으로 돌아가기</Button>
      </div>
    );
  }

  const statusInfo = CONCEPT_STATUS[concept.status as ConceptStatus];
  const allRelations = [...(concept.relationsFrom || []), ...(concept.relationsTo || [])];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <Button variant="ghost" onClick={() => router.push("/concepts")}>
          <ArrowLeft className="h-4 w-4 mr-1" />
          목록으로
        </Button>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => setShowShareModal(true)}>
            <Share2 className="h-4 w-4 mr-1" />
            공유
          </Button>
          <Button variant="outline" onClick={handleDuplicate} disabled={duplicateConcept.isPending}>
            <Copy className="h-4 w-4 mr-1" />
            복제
          </Button>
          <Button variant="outline" onClick={() => setShowEditForm(true)}>
            <Edit className="h-4 w-4 mr-1" />
            수정
          </Button>
          <Button variant="outline" onClick={handleDelete} disabled={deleteConcept.isPending}>
            <Trash2 className="h-4 w-4 mr-1" />
            삭제
          </Button>
        </div>
      </div>

      <Card>
        <CardHeader>
          <div className="flex items-start justify-between">
            <div className="flex-1 mr-4">
              <InlineEditor
                ref={titleEditorRef}
                value={concept.title}
                onSave={handleUpdateTitle}
                placeholder="제목을 입력하세요"
                minLength={1}
                className="text-2xl font-semibold dark:text-white"
                inputClassName="text-2xl font-semibold"
              />
              <p className="text-sm text-gray-500 mt-1">
                {formatDate(concept.createdAt)} 생성 · {formatDate(concept.updatedAt)} 수정
              </p>
            </div>
            <Badge className={`${statusInfo.bgColor} ${statusInfo.textColor}`}>
              {statusInfo.label}
            </Badge>
          </div>
        </CardHeader>
        <CardContent className="space-y-6">
          <div>
            <h3 className="font-semibold mb-2 dark:text-gray-200">설명</h3>
            <InlineEditor
              value={concept.description || ""}
              onSave={handleUpdateDescription}
              multiline
              placeholder="설명을 입력하세요 (클릭하여 편집)"
              className="text-gray-600 dark:text-gray-300"
            />
          </div>

          {concept.definitionL5 && (
            <div className="bg-blue-50 dark:bg-blue-900/20 p-4 rounded-lg">
              <h3 className="font-semibold mb-2 text-blue-800 dark:text-blue-300">파인만 설명</h3>
              <p className="text-blue-700 dark:text-blue-200 whitespace-pre-wrap">
                <WikiLinkText text={concept.definitionL5} />
              </p>
            </div>
          )}

          <div className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <span className="text-gray-500">유형:</span>{" "}
              <span className="font-medium">{concept.type}</span>
            </div>
            {concept.domain && (
              <div>
                <span className="text-gray-500">도메인:</span>{" "}
                <span className="font-medium">{concept.domain}</span>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="text-lg flex items-center gap-2">
            <GitBranch className="h-5 w-5" />
            연결된 개념 ({allRelations.length})
          </CardTitle>
          {/* 모바일: 기존 모달 버튼 / 데스크톱: 인라인 추가 */}
          {isMobile ? (
            <Button variant="outline" size="sm" onClick={() => setShowRelationModal(true)}>
              <Plus className="h-4 w-4 mr-1" />
              관계 추가
            </Button>
          ) : (
            <InlineRelationAdd
              ref={relationAddRef}
              conceptId={conceptId}
              existingRelationIds={allRelations.map((r) =>
                r.fromId === conceptId ? r.toId : r.fromId
              )}
            />
          )}
        </CardHeader>
        <CardContent>
          {allRelations.length === 0 ? (
            <p className="text-gray-500 text-center py-4">
              아직 연결된 개념이 없습니다. 관계를 추가해보세요!
            </p>
          ) : (
            <div className="space-y-2">
              {allRelations.map((relation) => {
                const isFrom = relation.fromId === conceptId;
                const relatedConcept = isFrom ? relation.to : relation.from;
                const typeInfo = RELATION_TYPES[relation.relationType as RelationType];
                const relatedId = relatedConcept?.id;

                return (
                  <div
                    key={relation.id}
                    onClick={() => {
                      if (isMobile) {
                        router.push(`/concepts/${relatedId}`);
                      } else {
                        // 같은 개념 클릭 시 토글
                        setPeekConceptId((prev) =>
                          prev === relatedId ? null : relatedId || null
                        );
                      }
                    }}
                    className="flex items-center gap-3 p-3 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-800 cursor-pointer transition-colors"
                  >
                    <Badge variant="outline" style={{ borderColor: typeInfo.color, color: typeInfo.color }}>
                      {typeInfo.label}
                    </Badge>
                    <span className="dark:text-white">{relatedConcept?.title}</span>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      {concept.socratesLogs && concept.socratesLogs.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <MessageCircle className="h-5 w-5" />
              소크라테스 로그 ({concept.socratesLogs.length})
            </CardTitle>
          </CardHeader>
          <CardContent>
            <Button
              variant="outline"
              onClick={() => router.push(`/socrates?conceptId=${conceptId}`)}
            >
              소크라테스 질문 보기
            </Button>
          </CardContent>
        </Card>
      )}

      {/* 백링크 패널 */}
      <BacklinksPanel conceptId={conceptId} />

      {/* AI 도우미 패널 */}
      <AIPanel conceptId={conceptId} conceptTitle={concept.title} />

      {/* 플래시카드 섹션 */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="text-lg flex items-center gap-2">
            <Brain className="h-5 w-5" />
            플래시카드 ({flashcards?.length || 0})
          </CardTitle>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setShowGenerateModal(true)}
            className="gap-2"
          >
            <Sparkles className="h-4 w-4" />
            AI로 생성
          </Button>
        </CardHeader>
        <CardContent>
          {(!flashcards || flashcards.length === 0) ? (
            <div className="text-center py-6">
              <p className="text-gray-500 dark:text-gray-400 mb-3">
                이 개념에 연결된 플래시카드가 없습니다
              </p>
              <Button
                variant="outline"
                onClick={() => setShowGenerateModal(true)}
                className="gap-2"
              >
                <Sparkles className="h-4 w-4" />
                AI로 플래시카드 생성하기
              </Button>
            </div>
          ) : (
            <div className="space-y-2">
              {flashcards.slice(0, 5).map((card) => (
                <div
                  key={card.id}
                  className="p-3 rounded-lg bg-gray-50 dark:bg-gray-800"
                >
                  <p className="font-medium dark:text-white text-sm">{card.front}</p>
                  <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                    → {card.back}
                  </p>
                </div>
              ))}
              {flashcards.length > 5 && (
                <Button
                  variant="ghost"
                  onClick={() => router.push("/flashcards/manage")}
                  className="w-full text-blue-600 dark:text-blue-400"
                >
                  +{flashcards.length - 5}개 더 보기
                </Button>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      {showEditForm && (
        <ConceptForm concept={concept} onClose={() => setShowEditForm(false)} />
      )}

      {showRelationModal && (
        <RelationModal concept={concept} onClose={() => setShowRelationModal(false)} />
      )}

      {showGenerateModal && (
        <GenerateFlashcardsModal
          conceptId={conceptId}
          conceptTitle={concept.title}
          onClose={() => setShowGenerateModal(false)}
        />
      )}

      <ShareModal
        conceptId={conceptId}
        isOpen={showShareModal}
        onClose={() => setShowShareModal(false)}
      />

      {/* 사이드 피크 패널 */}
      <ConceptPeekPanel
        conceptId={peekConceptId}
        onClose={() => setPeekConceptId(null)}
      />
    </div>
  );
}
