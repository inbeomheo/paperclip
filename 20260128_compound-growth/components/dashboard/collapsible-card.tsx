"use client";

import { ReactNode } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ChevronDown, ChevronUp } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

interface CollapsibleCardProps {
  id: string;
  title: string;
  icon?: ReactNode;
  children: ReactNode;
  summary?: ReactNode;
  isCollapsed: boolean;
  onToggle: () => void;
  headerAction?: ReactNode;
  className?: string;
}

export function CollapsibleCard({
  id,
  title,
  icon,
  children,
  summary,
  isCollapsed,
  onToggle,
  headerAction,
  className,
}: CollapsibleCardProps) {
  return (
    <Card className={`dark:bg-gray-800 dark:border-gray-700 overflow-hidden ${className || ""}`}>
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <CardTitle className="text-lg flex items-center gap-2 dark:text-white">
            {icon}
            {title}
          </CardTitle>
          <div className="flex items-center gap-2">
            {headerAction}
            <button
              onClick={onToggle}
              className="p-1.5 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
              aria-label={isCollapsed ? "펼치기" : "접기"}
              aria-expanded={!isCollapsed}
            >
              {isCollapsed ? (
                <ChevronDown className="h-4 w-4 text-gray-500" />
              ) : (
                <ChevronUp className="h-4 w-4 text-gray-500" />
              )}
            </button>
          </div>
        </div>

        {/* 접힌 상태일 때 요약 정보 */}
        <AnimatePresence>
          {isCollapsed && summary && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.2 }}
              className="overflow-hidden"
            >
              <div className="pt-2 text-sm text-gray-500 dark:text-gray-400">
                {summary}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </CardHeader>

      {/* 펼친 상태일 때 콘텐츠 */}
      <AnimatePresence>
        {!isCollapsed && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.2 }}
          >
            <CardContent>{children}</CardContent>
          </motion.div>
        )}
      </AnimatePresence>
    </Card>
  );
}
