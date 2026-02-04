"use client";

import { useMemo } from "react";
import Link from "next/link";
import { parseWikiLinks } from "@/lib/utils";
import { useConcepts } from "@/hooks";

interface WikiLinkTextProps {
  text: string | null | undefined;
  className?: string;
}

export function WikiLinkText({ text, className }: WikiLinkTextProps) {
  const { data: concepts } = useConcepts();

  // 개념명 -> ID 맵핑
  const conceptMap = useMemo(() => {
    const map = new Map<string, string>();
    concepts?.forEach((c) => {
      map.set(c.title.toLowerCase(), c.id);
    });
    return map;
  }, [concepts]);

  const parts = useMemo(() => parseWikiLinks(text), [text]);

  if (!text || parts.length === 0) {
    return <span className={className}>{text}</span>;
  }

  return (
    <span className={className}>
      {parts.map((part, index) => {
        if (part.type === "text") {
          return <span key={index}>{part.content}</span>;
        }

        // 링크인 경우
        const conceptId = conceptMap.get(part.content.toLowerCase());

        if (conceptId) {
          return (
            <Link
              key={index}
              href={`/concepts/${conceptId}`}
              className="inline-flex items-center px-1 py-0.5 rounded bg-blue-50 text-blue-700 hover:bg-blue-100 dark:bg-blue-900/30 dark:text-blue-300 dark:hover:bg-blue-900/50 transition-colors font-medium"
              onClick={(e) => e.stopPropagation()}
            >
              {part.content}
            </Link>
          );
        }

        // 존재하지 않는 개념 (빨간 링크)
        return (
          <span
            key={index}
            className="inline-flex items-center px-1 py-0.5 rounded bg-red-50 text-red-600 dark:bg-red-900/30 dark:text-red-400 cursor-not-allowed"
            title="존재하지 않는 개념"
          >
            {part.content}
          </span>
        );
      })}
    </span>
  );
}
