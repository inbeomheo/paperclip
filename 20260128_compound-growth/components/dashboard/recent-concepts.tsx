"use client";

import { useState } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowRight } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useConcepts } from "@/hooks";
import { CONCEPT_STATUS } from "@/lib/constants";
import { formatRelativeTime } from "@/lib/utils";
import type { ConceptStatus, Concept } from "@/types";

export function RecentConcepts() {
  const { data: concepts, isLoading } = useConcepts();
  const [hoveredConcept, setHoveredConcept] = useState<Concept | null>(null);

  const recentConcepts = concepts?.slice(0, 5) || [];

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle className="text-lg">최근 개념</CardTitle>
        <Link
          href="/concepts"
          className="text-sm text-blue-600 hover:text-blue-800 flex items-center gap-1"
        >
          전체 보기 <ArrowRight className="h-4 w-4" />
        </Link>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <div className="space-y-3">
            {[...Array(5)].map((_, i) => (
              <div key={i} className="h-12 bg-gray-100 rounded animate-pulse" />
            ))}
          </div>
        ) : recentConcepts.length === 0 ? (
          <p className="text-gray-500 text-center py-8">
            아직 개념이 없습니다.{" "}
            <Link href="/concepts" className="text-blue-600 hover:underline">
              첫 개념을 만들어보세요!
            </Link>
          </p>
        ) : (
          <div className="space-y-3 relative">
            {recentConcepts.map((concept) => {
              const statusInfo = CONCEPT_STATUS[concept.status as ConceptStatus];
              const isHovered = hoveredConcept?.id === concept.id;

              return (
                <div key={concept.id} className="relative">
                  <Link
                    href={`/concepts/${concept.id}`}
                    className="flex items-center justify-between p-3 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
                    onMouseEnter={() => setHoveredConcept(concept)}
                    onMouseLeave={() => setHoveredConcept(null)}
                  >
                    <div className="flex items-center gap-3">
                      <Badge className={`${statusInfo.bgColor} ${statusInfo.textColor}`}>
                        {statusInfo.label}
                      </Badge>
                      <span className="font-medium dark:text-white">{concept.title}</span>
                    </div>
                    <span className="text-sm text-gray-400">
                      {formatRelativeTime(concept.updatedAt)}
                    </span>
                  </Link>

                  {/* 호버 프리뷰 */}
                  <AnimatePresence>
                    {isHovered && concept.description && (
                      <motion.div
                        initial={{ opacity: 0, y: -4 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -4 }}
                        transition={{ duration: 0.15 }}
                        className="absolute left-0 right-0 top-full mt-1 z-10 p-3 bg-white dark:bg-gray-800 rounded-lg shadow-lg border border-gray-200 dark:border-gray-700"
                        onMouseEnter={() => setHoveredConcept(concept)}
                        onMouseLeave={() => setHoveredConcept(null)}
                      >
                        <p className="text-sm text-gray-600 dark:text-gray-300 line-clamp-2">
                          {concept.description}
                        </p>
                        {concept.domain && (
                          <Badge variant="outline" className="mt-2 text-xs">
                            {concept.domain}
                          </Badge>
                        )}
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
