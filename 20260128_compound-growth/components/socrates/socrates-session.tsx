"use client";

import { useState, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft, ArrowRight, Check, BookOpen } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Select } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import {
  useConcepts,
  useSocratesLogs,
  useSocratesLog,
  useCreateSocratesLog,
  useUpdateSocratesLog,
} from "@/hooks";
import { SOCRATES_QUESTIONS, CONCEPT_STATUS } from "@/lib/constants";
import type { ConceptStatus, UpdateSocratesLogInput } from "@/types";

const QUESTION_KEYS = ["what", "how", "why", "whatIf", "soWhat"] as const;

export function SocratesSession() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const conceptIdParam = searchParams.get("conceptId");

  const [selectedConceptId, setSelectedConceptId] = useState(conceptIdParam || "");
  const [currentStep, setCurrentStep] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({
    what: "",
    how: "",
    why: "",
    whatIf: "",
    soWhat: "",
  });

  const { data: concepts } = useConcepts();
  const { data: existingLogs } = useSocratesLogs(selectedConceptId || undefined);
  const createSocratesLog = useCreateSocratesLog();
  const updateSocratesLog = useUpdateSocratesLog();

  const [currentLogId, setCurrentLogId] = useState<string | null>(null);
  useSocratesLog(currentLogId); // 데이터 프리페칭용

  useEffect(() => {
    if (existingLogs && existingLogs.length > 0 && selectedConceptId) {
      const latestLog = existingLogs[0];
      setCurrentLogId(latestLog.id);
      setAnswers({
        what: latestLog.whatAnswer || "",
        how: latestLog.howAnswer || "",
        why: latestLog.whyAnswer || "",
        whatIf: latestLog.whatIfAnswer || "",
        soWhat: latestLog.soWhatAnswer || "",
      });
    } else {
      setCurrentLogId(null);
      setAnswers({ what: "", how: "", why: "", whatIf: "", soWhat: "" });
    }
  }, [existingLogs, selectedConceptId]);

  const handleStartSession = async () => {
    if (!selectedConceptId) return;

    if (!currentLogId) {
      const newLog = await createSocratesLog.mutateAsync({ conceptId: selectedConceptId });
      setCurrentLogId(newLog.id);
    }
    setCurrentStep(0);
  };

  const handleSaveAnswer = async () => {
    if (!currentLogId) return;

    const key = QUESTION_KEYS[currentStep];
    const answerKey = `${key}Answer` as keyof UpdateSocratesLogInput;

    await updateSocratesLog.mutateAsync({
      id: currentLogId,
      data: { [answerKey]: answers[key] },
    });
  };

  const handleNext = async () => {
    await handleSaveAnswer();
    if (currentStep < QUESTION_KEYS.length - 1) {
      setCurrentStep((prev) => prev + 1);
    }
  };

  const handlePrevious = () => {
    if (currentStep > 0) {
      setCurrentStep((prev) => prev - 1);
    }
  };

  const handleComplete = async () => {
    await handleSaveAnswer();
    router.push(`/concepts/${selectedConceptId}`);
  };

  const selectedConcept = concepts?.find((c) => c.id === selectedConceptId);
  const currentQuestion = SOCRATES_QUESTIONS[currentStep];
  const completedCount = Object.values(answers).filter((a) => a.trim()).length;
  const isLastStep = currentStep === QUESTION_KEYS.length - 1;

  if (!selectedConceptId || !currentLogId) {
    return (
      <Card className="max-w-2xl mx-auto">
        <CardHeader>
          <CardTitle>소크라테스 질문 세션 시작</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-gray-600">
            개념을 선택하고 5단계 소크라테스 질문을 통해 깊이 있게 이해해보세요.
          </p>

          <div>
            <label className="block text-sm font-medium mb-2">개념 선택</label>
            <Select
              value={selectedConceptId}
              onChange={(e) => setSelectedConceptId(e.target.value)}
            >
              <option value="">개념을 선택하세요</option>
              {concepts?.map((concept) => (
                <option key={concept.id} value={concept.id}>
                  {concept.title}
                </option>
              ))}
            </Select>
          </div>

          {selectedConcept && (
            <div className="p-4 bg-gray-50 rounded-lg">
              <div className="flex items-center gap-2 mb-2">
                <Badge
                  className={`${CONCEPT_STATUS[selectedConcept.status as ConceptStatus].bgColor} ${CONCEPT_STATUS[selectedConcept.status as ConceptStatus].textColor}`}
                >
                  {CONCEPT_STATUS[selectedConcept.status as ConceptStatus].label}
                </Badge>
                <span className="font-medium">{selectedConcept.title}</span>
              </div>
              {selectedConcept.description && (
                <p className="text-sm text-gray-600">{selectedConcept.description}</p>
              )}
            </div>
          )}

          <Button
            onClick={handleStartSession}
            disabled={!selectedConceptId || createSocratesLog.isPending}
            className="w-full"
          >
            <BookOpen className="h-4 w-4 mr-2" />
            {createSocratesLog.isPending ? "시작 중..." : "세션 시작"}
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <Button variant="ghost" onClick={() => router.push("/concepts")}>
          <ArrowLeft className="h-4 w-4 mr-1" />
          나가기
        </Button>
        <div className="flex items-center gap-2">
          {QUESTION_KEYS.map((key, index) => (
            <button
              key={key}
              onClick={() => setCurrentStep(index)}
              className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium transition-colors ${
                index === currentStep
                  ? "bg-blue-600 text-white"
                  : answers[key].trim()
                    ? "bg-green-100 text-green-800"
                    : "bg-gray-100 text-gray-600"
              }`}
            >
              {answers[key].trim() ? <Check className="h-4 w-4" /> : index + 1}
            </button>
          ))}
        </div>
      </div>

      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <Badge variant="outline" className="text-lg px-3 py-1">
              {currentQuestion.label}
            </Badge>
            <span className="text-sm text-gray-500">
              {currentStep + 1} / {QUESTION_KEYS.length}
            </span>
          </div>
          <CardTitle className="text-xl mt-2">{currentQuestion.question}</CardTitle>
          <p className="text-sm text-gray-500">{currentQuestion.hint}</p>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="p-3 bg-blue-50 rounded-lg">
            <p className="text-sm text-blue-800">
              <strong>개념:</strong> {selectedConcept?.title}
            </p>
          </div>

          <Textarea
            value={answers[QUESTION_KEYS[currentStep]]}
            onChange={(e) =>
              setAnswers({ ...answers, [QUESTION_KEYS[currentStep]]: e.target.value })
            }
            placeholder={`${currentQuestion.label}에 대한 답변을 작성하세요...`}
            rows={6}
          />

          <div className="flex justify-between">
            <Button
              variant="outline"
              onClick={handlePrevious}
              disabled={currentStep === 0}
            >
              <ArrowLeft className="h-4 w-4 mr-1" />
              이전
            </Button>

            {isLastStep ? (
              <Button
                onClick={handleComplete}
                disabled={updateSocratesLog.isPending}
              >
                {updateSocratesLog.isPending ? "저장 중..." : "완료"}
                <Check className="h-4 w-4 ml-1" />
              </Button>
            ) : (
              <Button
                onClick={handleNext}
                disabled={updateSocratesLog.isPending}
              >
                {updateSocratesLog.isPending ? "저장 중..." : "다음"}
                <ArrowRight className="h-4 w-4 ml-1" />
              </Button>
            )}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-sm">진행 상황</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex gap-2 flex-wrap">
            {SOCRATES_QUESTIONS.map((q, index) => {
              const key = QUESTION_KEYS[index];
              const hasAnswer = answers[key].trim();
              return (
                <Badge
                  key={q.key}
                  variant={hasAnswer ? "default" : "outline"}
                  className={hasAnswer ? "bg-green-600" : ""}
                >
                  {q.label}
                </Badge>
              );
            })}
          </div>
          <p className="text-sm text-gray-500 mt-2">
            {completedCount} / {QUESTION_KEYS.length} 완료
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
