"use client";

import { useState } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import { Brain, Play, Trophy, Clock, Zap, Eye, EyeOff, ChevronRight } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useQuizSession } from "@/hooks";

export function TodayQuiz() {
  const { data: session, isLoading } = useQuizSession();
  const [showPreview, setShowPreview] = useState(false);
  const [showAnswer, setShowAnswer] = useState(false);

  if (isLoading) {
    return (
      <Card>
        <CardContent className="pt-4">
          <div className="animate-pulse space-y-3">
            <div className="h-5 bg-gray-200 dark:bg-gray-700 rounded w-1/2" />
            <div className="h-16 bg-gray-200 dark:bg-gray-700 rounded" />
          </div>
        </CardContent>
      </Card>
    );
  }

  const hasQuestions = session && session.totalQuestions > 0;

  return (
    <Card className="overflow-hidden">
      <CardHeader className="pb-2">
        <CardTitle className="text-base flex items-center gap-2">
          <Brain className="h-5 w-5 text-purple-500" />
          오늘의 퀴즈
        </CardTitle>
      </CardHeader>

      <CardContent>
        {hasQuestions ? (
          <div className="space-y-4">
            {/* 퀴즈 정보 */}
            <div className="grid grid-cols-3 gap-2 text-center">
              <div className="p-2 bg-purple-50 dark:bg-purple-900/20 rounded-lg">
                <p className="text-lg font-bold text-purple-600 dark:text-purple-400">
                  {session.totalQuestions}
                </p>
                <p className="text-xs text-gray-500 dark:text-gray-400">문제</p>
              </div>
              <div className="p-2 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
                <p className="text-lg font-bold text-blue-600 dark:text-blue-400 flex items-center justify-center gap-1">
                  <Clock className="h-3 w-3" />
                  {session.estimatedMinutes}분
                </p>
                <p className="text-xs text-gray-500 dark:text-gray-400">예상</p>
              </div>
              <div className="p-2 bg-amber-50 dark:bg-amber-900/20 rounded-lg">
                <p className="text-lg font-bold text-amber-600 dark:text-amber-400 flex items-center justify-center gap-1">
                  <Zap className="h-3 w-3" />
                  {session.bonusXp.completion}
                </p>
                <p className="text-xs text-gray-500 dark:text-gray-400">XP</p>
              </div>
            </div>

            {/* 난이도 분포 */}
            <div className="flex gap-1">
              {session.questions.slice(0, 10).map((q, i) => (
                <div
                  key={i}
                  className={`flex-1 h-1.5 rounded-full ${
                    q.difficulty === "hard"
                      ? "bg-red-400"
                      : q.difficulty === "medium"
                      ? "bg-amber-400"
                      : "bg-green-400"
                  }`}
                />
              ))}
              {session.questions.length > 10 && (
                <span className="text-xs text-gray-400">+{session.questions.length - 10}</span>
              )}
            </div>

            {/* 미리보기 토글 */}
            <button
              onClick={() => {
                setShowPreview(!showPreview);
                setShowAnswer(false);
              }}
              className="flex items-center gap-1 text-xs text-gray-500 hover:text-purple-500 transition-colors"
            >
              {showPreview ? <EyeOff className="h-3 w-3" /> : <Eye className="h-3 w-3" />}
              {showPreview ? "미리보기 닫기" : "첫 문제 미리보기"}
            </button>

            {/* 첫 문제 미리보기 */}
            <AnimatePresence>
              {showPreview && session.questions[0] && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  exit={{ opacity: 0, height: 0 }}
                  transition={{ duration: 0.2 }}
                  className="overflow-hidden"
                >
                  <div className="p-3 bg-purple-50 dark:bg-purple-900/20 rounded-lg space-y-2">
                    <div className="flex items-center justify-between">
                      <Badge variant="outline" className="text-xs">
                        {session.questions[0].difficulty === "hard" ? "어려움" :
                         session.questions[0].difficulty === "medium" ? "보통" : "쉬움"}
                      </Badge>
                      <span className="text-xs text-gray-400">1/{session.totalQuestions}</span>
                    </div>
                    <p className="text-sm font-medium dark:text-white">
                      {session.questions[0].question}
                    </p>

                    {/* 정답 보기 토글 */}
                    <button
                      onClick={() => setShowAnswer(!showAnswer)}
                      className="text-xs text-purple-500 hover:text-purple-600 flex items-center gap-1"
                    >
                      {showAnswer ? "정답 숨기기" : "정답 보기"}
                      <ChevronRight className={`h-3 w-3 transition-transform ${showAnswer ? "rotate-90" : ""}`} />
                    </button>

                    <AnimatePresence>
                      {showAnswer && (
                        <motion.p
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          exit={{ opacity: 0 }}
                          className="text-xs text-gray-600 dark:text-gray-300 pl-2 border-l-2 border-purple-300"
                        >
                          {session.questions[0].answer}
                        </motion.p>
                      )}
                    </AnimatePresence>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* 시작 버튼 */}
            <Link href="/quiz" className="block">
              <Button className="w-full gap-2 bg-gradient-to-r from-purple-500 to-blue-500 hover:from-purple-600 hover:to-blue-600">
                <Play className="h-4 w-4" />
                퀴즈 시작하기
              </Button>
            </Link>
          </div>
        ) : (
          <div className="text-center py-4">
            <Trophy className="h-10 w-10 mx-auto text-amber-400 mb-2" />
            <p className="text-sm font-medium dark:text-white mb-1">
              오늘의 복습 완료!
            </p>
            <p className="text-xs text-gray-500 dark:text-gray-400">
              복습할 문제가 없습니다
            </p>
            <Badge variant="secondary" className="mt-2">
              내일 다시 확인하세요
            </Badge>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
