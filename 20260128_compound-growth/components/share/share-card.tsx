"use client";

import { forwardRef } from "react";
import { Link2, Calendar, Hash } from "lucide-react";
import type { ShareCardData, CardTheme } from "@/hooks";
import { CARD_THEMES } from "@/hooks";

interface ShareCardProps {
  data: ShareCardData;
  theme: CardTheme;
}

export const ShareCard = forwardRef<HTMLDivElement, ShareCardProps>(
  ({ data, theme }, ref) => {
    const themeStyles = CARD_THEMES[theme];

    return (
      <div
        ref={ref}
        className={`w-[400px] p-6 rounded-2xl border-2 ${themeStyles.bg} ${themeStyles.text} ${themeStyles.border}`}
        style={{ fontFamily: "system-ui, sans-serif" }}
      >
        {/* 헤더 */}
        <div className="flex items-start justify-between mb-4">
          <div className="flex-1">
            <span className="text-sm opacity-70">{data.statusLabel}</span>
            <h2 className="text-2xl font-bold mt-1 leading-tight">
              {data.title}
            </h2>
          </div>
          {data.domain && (
            <span
              className={`px-2 py-1 text-xs rounded-full ${
                theme === "gradient" ? "bg-white/20" : "bg-gray-100 dark:bg-gray-800"
              }`}
            >
              {data.domain}
            </span>
          )}
        </div>

        {/* 설명 */}
        {data.definitionL5 ? (
          <div className="mb-4">
            <p className="text-sm opacity-80 mb-1">5살도 이해하는 설명</p>
            <p className="text-base leading-relaxed">
              {data.definitionL5.length > 120
                ? data.definitionL5.slice(0, 120) + "..."
                : data.definitionL5}
            </p>
          </div>
        ) : data.description ? (
          <p className="text-base mb-4 opacity-90 leading-relaxed">
            {data.description.length > 120
              ? data.description.slice(0, 120) + "..."
              : data.description}
          </p>
        ) : null}

        {/* 연결된 개념 */}
        {data.topConnections.length > 0 && (
          <div className="mb-4">
            <div className={`flex items-center gap-1 text-sm ${themeStyles.accent} mb-2`}>
              <Link2 className="h-4 w-4" />
              <span>연결된 개념 ({data.connectionCount})</span>
            </div>
            <div className="flex flex-wrap gap-2">
              {data.topConnections.slice(0, 3).map((conn) => (
                <span
                  key={conn.id}
                  className={`px-2 py-1 text-xs rounded ${
                    theme === "gradient"
                      ? "bg-white/20"
                      : theme === "dark"
                      ? "bg-gray-800"
                      : "bg-gray-100"
                  }`}
                >
                  {conn.title}
                </span>
              ))}
              {data.connectionCount > 3 && (
                <span className="text-xs opacity-60">
                  +{data.connectionCount - 3}개
                </span>
              )}
            </div>
          </div>
        )}

        {/* 태그 */}
        {data.tags.length > 0 && (
          <div className="flex items-center gap-2 mb-4 flex-wrap">
            <Hash className="h-4 w-4 opacity-60" />
            {data.tags.slice(0, 4).map((tag) => (
              <span key={tag} className={`text-sm ${themeStyles.accent}`}>
                #{tag}
              </span>
            ))}
          </div>
        )}

        {/* 푸터 */}
        <div className="pt-4 border-t border-current opacity-20">
          <div className="flex items-center justify-between opacity-100">
            <div className="flex items-center gap-1 text-xs opacity-60">
              <Calendar className="h-3 w-3" />
              <span>{data.stats.daysSinceCreated}일 전 생성</span>
            </div>
            <div className="text-xs font-medium opacity-80">
              복리 성장 📚
            </div>
          </div>
        </div>
      </div>
    );
  }
);

ShareCard.displayName = "ShareCard";
