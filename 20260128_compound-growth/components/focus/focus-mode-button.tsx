"use client";

import { useState } from "react";
import { Focus, Timer, Coffee, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useFocusMode } from "./focus-mode-provider";

export function FocusModeButton() {
  const { isActive, startFocus } = useFocusMode();
  const [showMenu, setShowMenu] = useState(false);

  if (isActive) return null;

  return (
    <div className="relative">
      <Button
        variant="outline"
        size="sm"
        onClick={() => setShowMenu(!showMenu)}
        className="gap-2"
      >
        <Focus className="h-4 w-4" />
        집중 모드
      </Button>

      {showMenu && (
        <>
          <div
            className="fixed inset-0 z-40"
            onClick={() => setShowMenu(false)}
          />
          <div className="absolute top-full right-0 mt-2 w-64 bg-white dark:bg-gray-800 rounded-lg shadow-lg border border-gray-200 dark:border-gray-700 z-50 p-2">
            <div className="px-3 py-2 border-b border-gray-100 dark:border-gray-700 mb-2">
              <p className="font-medium dark:text-white text-sm">집중 모드 시작</p>
              <p className="text-xs text-gray-500 dark:text-gray-400">
                방해 요소를 줄이고 집중하세요
              </p>
            </div>

            <button
              onClick={() => {
                startFocus("pomodoro", 25 * 60);
                setShowMenu(false);
              }}
              className="w-full flex items-center gap-3 px-3 py-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
            >
              <div className="p-2 bg-red-100 dark:bg-red-900/30 rounded-lg">
                <Timer className="h-4 w-4 text-red-600 dark:text-red-400" />
              </div>
              <div className="text-left">
                <p className="font-medium text-sm dark:text-white">포모도로 25분</p>
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  타이머와 함께 집중
                </p>
              </div>
            </button>

            <button
              onClick={() => {
                startFocus("pomodoro", 50 * 60);
                setShowMenu(false);
              }}
              className="w-full flex items-center gap-3 px-3 py-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
            >
              <div className="p-2 bg-orange-100 dark:bg-orange-900/30 rounded-lg">
                <Timer className="h-4 w-4 text-orange-600 dark:text-orange-400" />
              </div>
              <div className="text-left">
                <p className="font-medium text-sm dark:text-white">딥 포커스 50분</p>
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  더 긴 집중 세션
                </p>
              </div>
            </button>

            <button
              onClick={() => {
                startFocus("freeform");
                setShowMenu(false);
              }}
              className="w-full flex items-center gap-3 px-3 py-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
            >
              <div className="p-2 bg-blue-100 dark:bg-blue-900/30 rounded-lg">
                <Coffee className="h-4 w-4 text-blue-600 dark:text-blue-400" />
              </div>
              <div className="text-left">
                <p className="font-medium text-sm dark:text-white">자유 집중</p>
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  시간 제한 없이 집중
                </p>
              </div>
            </button>

            <button
              onClick={() => setShowMenu(false)}
              className="w-full flex items-center justify-center gap-2 px-3 py-2 mt-2 text-sm text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"
            >
              <X className="h-3 w-3" />
              취소
            </button>
          </div>
        </>
      )}
    </div>
  );
}
