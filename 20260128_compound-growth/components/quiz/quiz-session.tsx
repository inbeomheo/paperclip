"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import {
  Play,
  Zap,
  Flame,
  Trophy,
  Clock,
  Star,
  Brain,
  ChevronRight,
  RotateCcw,
  Home,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useQuizSession, useSubmitQuizAnswer, type QuizQuestion } from "@/hooks";
import type { ReviewQuality } from "@/types";

// 자기 평가 옵션
const QUALITY_OPTIONS: Array<{
  value: ReviewQuality;
  label: string;
  emoji: string;
  color: string;
}> = [
  { value: 0, label: "전혀 모름", emoji: "😵", color: "bg-red-500" },
  { value: 1, label: "거의 모름", emoji: "😰", color: "bg-orange-500" },
  { value: 2, label: "어려움", emoji: "😓", color: "bg-amber-500" },
  { value: 3, label: "애매함", emoji: "🤔", color: "bg-yellow-500" },
  { value: 4, label: "알겠음", emoji: "😊", color: "bg-lime-500" },
  { value: 5, label: "완벽!", emoji: "🎯", color: "bg-green-500" },
];

export function QuizSession() {
  const router = useRouter();
  const { data: session, isLoading, refetch } = useQuizSession();
  const submitMutation = useSubmitQuizAnswer();

  // 퀴즈 상태
  const [started, setStarted] = useState(false);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [showAnswer, setShowAnswer] = useState(false);
  const [questionStartTime, setQuestionStartTime] = useState<number>(0);

  // 게임 상태
  const [combo, setCombo] = useState(0);
  const [maxCombo, setMaxCombo] = useState(0);
  const [totalXp, setTotalXp] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [feedback, setFeedback] = useState<string | null>(null);

  // 타이머
  const [timeElapsed, setTimeElapsed] = useState(0);

  // 타이머 효과
  useEffect(() => {
    if (!started || !session) return;
    if (currentIndex >= session.questions.length) return;

    const timer = setInterval(() => {
      setTimeElapsed((prev) => prev + 1);
    }, 1000);

    return () => clearInterval(timer);
  }, [started, currentIndex, session]);

  // 질문 시작 시간 기록
  useEffect(() => {
    if (showAnswer === false && started) {
      setQuestionStartTime(Date.now());
    }
  }, [currentIndex, showAnswer, started]);

  const currentQuestion = session?.questions[currentIndex] as QuizQuestion | undefined;
  const isComplete = session && currentIndex >= session.questions.length;

  const handleReveal = useCallback(() => {
    setShowAnswer(true);
  }, []);

  const handleAnswer = async (quality: ReviewQuality) => {
    if (!currentQuestion) return;

    const responseTimeMs = Date.now() - questionStartTime;

    try {
      const result = await submitMutation.mutateAsync({
        flashcardId: currentQuestion.id,
        quality,
        responseTimeMs,
        combo,
      });

      // 상태 업데이트
      setTotalXp((prev) => prev + result.xpEarned);
      setCombo(result.newCombo);
      setMaxCombo((prev) => Math.max(prev, result.newCombo));
      if (result.isCorrect) {
        setCorrectCount((prev) => prev + 1);
      }

      // 피드백 표시
      setFeedback(result.feedback);
      setTimeout(() => {
        setFeedback(null);
        setCurrentIndex((prev) => prev + 1);
        setShowAnswer(false);
      }, 1000);
    } catch (error) {
      console.error("Failed to submit:", error);
    }
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, "0")}`;
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="animate-pulse text-gray-400">퀴즈 준비 중...</div>
      </div>
    );
  }

  // 복습할 문제 없음
  if (!session || session.questions.length === 0) {
    return (
      <div className="text-center py-20">
        <Trophy className="h-16 w-16 mx-auto text-amber-400 mb-4" />
        <h2 className="text-xl font-bold mb-2 dark:text-white">오늘의 퀴즈 완료!</h2>
        <p className="text-gray-500 dark:text-gray-400 mb-6">
          복습할 문제가 없습니다. 새 플래시카드를 만들어보세요!
        </p>
        <Button onClick={() => router.push("/flashcards/manage")}>
          플래시카드 만들기
        </Button>
      </div>
    );
  }

  // 시작 전 화면
  if (!started) {
    return (
      <div className="max-w-md mx-auto text-center py-10">
        <motion.div
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          className="mb-6"
        >
          <Brain className="h-20 w-20 mx-auto text-purple-500" />
        </motion.div>

        <h2 className="text-2xl font-bold mb-2 dark:text-white">오늘의 퀴즈</h2>
        <p className="text-gray-500 dark:text-gray-400 mb-6">
          Active Recall로 기억을 강화하세요
        </p>

        <Card className="mb-6">
          <CardContent className="pt-6">
            <div className="grid grid-cols-3 gap-4 text-center">
              <div>
                <p className="text-2xl font-bold text-purple-600">
                  {session.totalQuestions}
                </p>
                <p className="text-xs text-gray-500">문제</p>
              </div>
              <div>
                <p className="text-2xl font-bold text-blue-600">
                  ~{session.estimatedMinutes}분
                </p>
                <p className="text-xs text-gray-500">예상 시간</p>
              </div>
              <div>
                <p className="text-2xl font-bold text-amber-600">
                  +{session.bonusXp.completion}
                </p>
                <p className="text-xs text-gray-500">완료 XP</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Button onClick={() => setStarted(true)} size="lg" className="gap-2">
          <Play className="h-5 w-5" />
          퀴즈 시작
        </Button>
      </div>
    );
  }

  // 완료 화면
  if (isComplete) {
    const accuracy = Math.round((correctCount / session.questions.length) * 100);
    const isPerfect = correctCount === session.questions.length;

    return (
      <div className="max-w-md mx-auto text-center py-10">
        <motion.div
          initial={{ scale: 0, rotate: -180 }}
          animate={{ scale: 1, rotate: 0 }}
          transition={{ type: "spring", duration: 0.6 }}
          className="mb-6"
        >
          <Trophy className="h-20 w-20 mx-auto text-amber-400" />
        </motion.div>

        <h2 className="text-2xl font-bold mb-2 dark:text-white">
          {isPerfect ? "완벽해요! 🎉" : "퀴즈 완료!"}
        </h2>
        <p className="text-gray-500 dark:text-gray-400 mb-6">
          오늘의 복습을 마쳤습니다
        </p>

        <Card className="mb-6">
          <CardContent className="pt-6 space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="p-4 bg-purple-50 dark:bg-purple-900/20 rounded-lg">
                <p className="text-3xl font-bold text-purple-600">{totalXp}</p>
                <p className="text-sm text-gray-500">획득 XP</p>
              </div>
              <div className="p-4 bg-green-50 dark:bg-green-900/20 rounded-lg">
                <p className="text-3xl font-bold text-green-600">{accuracy}%</p>
                <p className="text-sm text-gray-500">정확도</p>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3 text-center">
              <div className="p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                <p className="text-xl font-bold dark:text-white">{correctCount}</p>
                <p className="text-xs text-gray-500">정답</p>
              </div>
              <div className="p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                <p className="text-xl font-bold dark:text-white">{maxCombo}</p>
                <p className="text-xs text-gray-500">최고 콤보</p>
              </div>
              <div className="p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                <p className="text-xl font-bold dark:text-white">{formatTime(timeElapsed)}</p>
                <p className="text-xs text-gray-500">소요 시간</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <div className="flex gap-3 justify-center">
          <Button
            variant="outline"
            onClick={() => {
              refetch();
              setStarted(false);
              setCurrentIndex(0);
              setCombo(0);
              setMaxCombo(0);
              setTotalXp(0);
              setCorrectCount(0);
              setTimeElapsed(0);
            }}
          >
            <RotateCcw className="h-4 w-4 mr-2" />
            다시 도전
          </Button>
          <Button onClick={() => router.push("/")}>
            <Home className="h-4 w-4 mr-2" />
            대시보드
          </Button>
        </div>
      </div>
    );
  }

  // 퀴즈 진행 화면
  return (
    <div className="max-w-2xl mx-auto">
      {/* 상단 상태바 */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-3">
          <Badge variant="secondary" className="gap-1">
            <Brain className="h-3 w-3" />
            {currentIndex + 1} / {session.questions.length}
          </Badge>
          {combo > 0 && (
            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              className="flex items-center gap-1"
            >
              <Badge className="bg-orange-500 gap-1">
                <Flame className="h-3 w-3" />
                {combo} 콤보
              </Badge>
            </motion.div>
          )}
        </div>

        <div className="flex items-center gap-3 text-sm">
          <span className="flex items-center gap-1 text-purple-600">
            <Zap className="h-4 w-4" />
            {totalXp} XP
          </span>
          <span className="flex items-center gap-1 text-gray-500">
            <Clock className="h-4 w-4" />
            {formatTime(timeElapsed)}
          </span>
        </div>
      </div>

      {/* 진행률 바 */}
      <div className="h-2 bg-gray-200 dark:bg-gray-700 rounded-full mb-6 overflow-hidden">
        <motion.div
          className="h-full bg-gradient-to-r from-purple-500 to-blue-500"
          initial={{ width: 0 }}
          animate={{ width: `${((currentIndex) / session.questions.length) * 100}%` }}
        />
      </div>

      {/* 피드백 오버레이 */}
      <AnimatePresence>
        {feedback && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="fixed top-1/3 left-1/2 -translate-x-1/2 z-50"
          >
            <div className="bg-white dark:bg-gray-800 shadow-xl rounded-2xl px-6 py-4 text-center">
              <p className="text-xl font-bold dark:text-white">{feedback}</p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* 문제 카드 */}
      <Card className="mb-6 overflow-hidden">
        <CardContent className="p-0">
          {/* 난이도 및 도메인 */}
          <div className="flex items-center justify-between px-6 py-3 bg-gray-50 dark:bg-gray-800/50 border-b">
            <div className="flex items-center gap-2">
              {currentQuestion?.conceptTitle && (
                <Badge variant="outline" className="text-xs">
                  {currentQuestion.conceptTitle}
                </Badge>
              )}
              {currentQuestion?.domain && (
                <Badge variant="secondary" className="text-xs">
                  {currentQuestion.domain}
                </Badge>
              )}
            </div>
            <Badge
              className={
                currentQuestion?.difficulty === "hard"
                  ? "bg-red-500"
                  : currentQuestion?.difficulty === "medium"
                  ? "bg-amber-500"
                  : "bg-green-500"
              }
            >
              <Star className="h-3 w-3 mr-1" />
              {currentQuestion?.difficulty === "hard"
                ? "어려움"
                : currentQuestion?.difficulty === "medium"
                ? "보통"
                : "쉬움"}
            </Badge>
          </div>

          {/* 질문 */}
          <div className="p-8">
            <p className="text-xs text-gray-400 dark:text-gray-500 mb-3 text-center">
              질문
            </p>
            <p className="text-xl font-medium text-center dark:text-white whitespace-pre-wrap">
              {currentQuestion?.question}
            </p>
          </div>

          {/* 답변 영역 */}
          {!showAnswer ? (
            <div className="px-6 pb-6">
              <Button
                onClick={handleReveal}
                variant="outline"
                className="w-full h-20 text-lg"
              >
                답 확인하기
                <ChevronRight className="h-5 w-5 ml-2" />
              </Button>
            </div>
          ) : (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              className="border-t"
            >
              <div className="p-8 bg-blue-50 dark:bg-blue-900/20">
                <p className="text-xs text-blue-400 dark:text-blue-300 mb-3 text-center">
                  정답
                </p>
                <p className="text-lg text-center text-blue-800 dark:text-blue-200 whitespace-pre-wrap">
                  {currentQuestion?.answer}
                </p>
              </div>
            </motion.div>
          )}
        </CardContent>
      </Card>

      {/* 자기 평가 버튼 */}
      {showAnswer && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="space-y-3"
        >
          <p className="text-sm text-center text-gray-500 dark:text-gray-400">
            얼마나 잘 기억했나요?
          </p>
          <div className="grid grid-cols-6 gap-2">
            {QUALITY_OPTIONS.map((option) => (
              <Button
                key={option.value}
                onClick={() => handleAnswer(option.value)}
                disabled={submitMutation.isPending}
                className={`${option.color} text-white flex flex-col h-auto py-3 px-1`}
              >
                <span className="text-xl mb-1">{option.emoji}</span>
                <span className="text-xs">{option.label}</span>
              </Button>
            ))}
          </div>
        </motion.div>
      )}
    </div>
  );
}
