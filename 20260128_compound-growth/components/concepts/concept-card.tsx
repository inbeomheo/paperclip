"use client";

import Link from "next/link";
import { Bookmark } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { CONCEPT_STATUS } from "@/lib/constants";
import { formatRelativeTime } from "@/lib/utils";
import { useBookmarks } from "@/hooks";
import type { Concept, ConceptStatus } from "@/types";

interface ConceptCardProps {
  concept: Concept;
}

export function ConceptCard({ concept }: ConceptCardProps) {
  const statusInfo = CONCEPT_STATUS[concept.status as ConceptStatus];
  const { isBookmarked, toggleBookmark } = useBookmarks();
  const bookmarked = isBookmarked(concept.id);

  const handleBookmark = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    toggleBookmark(concept.id);
  };

  return (
    <Link href={`/concepts/${concept.id}`}>
      <Card className="hover:shadow-md transition-shadow cursor-pointer h-full dark:bg-gray-800 dark:border-gray-700">
        <CardHeader className="pb-2">
          <div className="flex items-start justify-between gap-2">
            <CardTitle className="text-lg line-clamp-1 dark:text-white">{concept.title}</CardTitle>
            <div className="flex items-center gap-1 shrink-0">
              <Button
                variant="ghost"
                size="sm"
                className="h-6 w-6 p-0"
                onClick={handleBookmark}
              >
                <Bookmark
                  className={`h-4 w-4 ${bookmarked ? "fill-amber-400 text-amber-400" : "text-gray-400"}`}
                />
              </Button>
              <Badge className={`${statusInfo.bgColor} ${statusInfo.textColor}`}>
                {statusInfo.label}
              </Badge>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {concept.description && (
            <p className="text-sm text-gray-600 dark:text-gray-400 line-clamp-2 mb-3">{concept.description}</p>
          )}
          <div className="flex items-center justify-between text-xs text-gray-400 dark:text-gray-500">
            {concept.domain && <span>{concept.domain}</span>}
            <span>{formatRelativeTime(concept.updatedAt)}</span>
          </div>
        </CardContent>
      </Card>
    </Link>
  );
}
