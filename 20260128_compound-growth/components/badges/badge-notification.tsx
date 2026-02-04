"use client";

import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, Sparkles } from "lucide-react";

interface NewBadge {
  id: string;
  name: string;
  description: string;
  emoji: string;
}

interface BadgeNotificationProps {
  badges: NewBadge[];
  onClose: () => void;
}

export function BadgeNotification({ badges, onClose }: BadgeNotificationProps) {
  const [currentIndex, setCurrentIndex] = useState(0);

  // 여러 배지가 있으면 자동으로 다음 배지 표시
  useEffect(() => {
    if (badges.length > 1 && currentIndex < badges.length - 1) {
      const timer = setTimeout(() => {
        setCurrentIndex(currentIndex + 1);
      }, 3000);
      return () => clearTimeout(timer);
    }
  }, [currentIndex, badges.length]);

  // 5초 후 자동 닫기
  useEffect(() => {
    const timer = setTimeout(() => {
      onClose();
    }, badges.length * 3000 + 2000);
    return () => clearTimeout(timer);
  }, [badges.length, onClose]);

  if (badges.length === 0) return null;

  const currentBadge = badges[currentIndex];

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0, y: 50, scale: 0.9 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: -50, scale: 0.9 }}
        className="fixed bottom-4 right-4 z-50"
      >
        <div className="bg-gradient-to-r from-amber-500 to-orange-500 text-white rounded-lg shadow-lg p-4 min-w-[280px]">
          <button
            onClick={onClose}
            className="absolute top-2 right-2 text-white/70 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>

          <div className="flex items-center gap-4">
            <motion.div
              initial={{ scale: 0, rotate: -180 }}
              animate={{ scale: 1, rotate: 0 }}
              transition={{ type: "spring", bounce: 0.5 }}
              className="w-16 h-16 bg-white/20 rounded-full flex items-center justify-center text-3xl"
            >
              {currentBadge.emoji}
            </motion.div>

            <div>
              <div className="flex items-center gap-1 text-sm text-amber-100">
                <Sparkles className="h-4 w-4" />
                새 배지 획득!
              </div>
              <p className="font-bold text-lg">{currentBadge.name}</p>
              <p className="text-sm text-amber-100">{currentBadge.description}</p>
            </div>
          </div>

          {badges.length > 1 && (
            <div className="flex justify-center gap-1 mt-3">
              {badges.map((_, i) => (
                <div
                  key={i}
                  className={`w-2 h-2 rounded-full ${
                    i === currentIndex ? "bg-white" : "bg-white/40"
                  }`}
                />
              ))}
            </div>
          )}
        </div>
      </motion.div>
    </AnimatePresence>
  );
}
