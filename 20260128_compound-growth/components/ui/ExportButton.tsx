"use client";

import { useState, useRef, useEffect } from "react";
import { Download, FileText, FileJson, FileSpreadsheet, FolderArchive, ChevronDown } from "lucide-react";
import { Button } from "./button";
import type { Concept, Relation } from "@/types";
import {
  conceptsToMarkdownFiles,
  exportToJson,
  downloadMarkdown,
  downloadJson,
} from "@/lib/export";
import { conceptsToCSV, downloadCSV } from "@/lib/csv";
import { downloadConceptsAsZip } from "@/lib/zip";
import { cn } from "@/lib/utils";

export interface ExportButtonProps {
  concepts: Concept[];
  relations: Relation[];
  variant?: "default" | "outline" | "ghost";
  size?: "sm" | "md" | "lg";
}

/**
 * 마크다운, JSON, CSV, ZIP 익스포트 버튼 컴포넌트
 */
export function ExportButton({
  concepts,
  relations,
  variant = "outline",
  size = "md",
}: ExportButtonProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  // 외부 클릭 시 메뉴 닫기
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }

    if (isOpen) {
      document.addEventListener("mousedown", handleClickOutside);
      return () => {
        document.removeEventListener("mousedown", handleClickOutside);
      };
    }
  }, [isOpen]);

  const handleExportMarkdown = () => {
    const files = conceptsToMarkdownFiles(concepts, relations);

    if (files.length === 0) {
      alert("익스포트할 개념이 없습니다.");
      return;
    }

    if (files.length === 1) {
      downloadMarkdown(files[0].content, files[0].filename);
    } else {
      // 여러 파일인 경우 ZIP으로 안내
      alert("여러 개념을 내보내려면 ZIP 형식을 사용하세요.");
    }

    setIsOpen(false);
  };

  const handleExportJson = () => {
    const jsonString = exportToJson(concepts, relations);
    const timestamp = new Date().toISOString().split("T")[0];
    const filename = `compound-growth-backup-${timestamp}.json`;

    downloadJson(JSON.parse(jsonString), filename);
    setIsOpen(false);
  };

  const handleExportCSV = () => {
    if (concepts.length === 0) {
      alert("익스포트할 개념이 없습니다.");
      return;
    }

    const csvContent = conceptsToCSV(concepts);
    const timestamp = new Date().toISOString().split("T")[0];
    const filename = `compound-growth-concepts-${timestamp}.csv`;

    downloadCSV(csvContent, filename);
    setIsOpen(false);
  };

  const handleExportZip = async () => {
    if (concepts.length === 0) {
      alert("익스포트할 개념이 없습니다.");
      return;
    }

    setIsExporting(true);
    try {
      await downloadConceptsAsZip(concepts, relations);
    } catch (error) {
      console.error("ZIP 생성 실패:", error);
      alert("ZIP 파일 생성에 실패했습니다.");
    } finally {
      setIsExporting(false);
      setIsOpen(false);
    }
  };

  const menuItems = [
    {
      id: "zip",
      label: "ZIP 아카이브",
      description: "전체 (MD + JSON + CSV)",
      icon: FolderArchive,
      onClick: handleExportZip,
      recommended: true,
    },
    {
      id: "markdown",
      label: "마크다운",
      description: concepts.length === 1 ? "단일 파일" : "ZIP 권장",
      icon: FileText,
      onClick: handleExportMarkdown,
      disabled: concepts.length > 1,
    },
    {
      id: "csv",
      label: "CSV",
      description: "엑셀 호환",
      icon: FileSpreadsheet,
      onClick: handleExportCSV,
    },
    {
      id: "json",
      label: "JSON 백업",
      description: "복원용 전체 데이터",
      icon: FileJson,
      onClick: handleExportJson,
    },
  ];

  return (
    <div className="relative" ref={menuRef}>
      <Button
        variant={variant}
        size={size}
        onClick={() => setIsOpen(!isOpen)}
        disabled={isExporting}
        className="gap-2"
      >
        <Download className="h-4 w-4" />
        {isExporting ? "내보내는 중..." : "내보내기"}
        <ChevronDown
          className={cn("h-3 w-3 transition-transform", isOpen && "rotate-180")}
        />
      </Button>

      {isOpen && (
        <div className="absolute right-0 mt-2 w-64 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 shadow-lg z-50">
          <div className="py-1">
            {menuItems.map((item) => (
              <button
                key={item.id}
                onClick={item.onClick}
                disabled={item.disabled}
                className={cn(
                  "w-full px-4 py-2.5 text-left flex items-center gap-3 transition-colors",
                  item.disabled
                    ? "text-gray-400 dark:text-gray-500 cursor-not-allowed"
                    : "text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-700"
                )}
              >
                <item.icon className="h-4 w-4 shrink-0" />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-medium text-sm">{item.label}</span>
                    {item.recommended && (
                      <span className="text-[10px] px-1.5 py-0.5 bg-blue-100 dark:bg-blue-900/50 text-blue-700 dark:text-blue-300 rounded">
                        권장
                      </span>
                    )}
                  </div>
                  <span className="text-xs text-gray-500 dark:text-gray-400">
                    {item.description}
                  </span>
                </div>
                <span className="text-xs text-gray-400 dark:text-gray-500">
                  {concepts.length}개
                </span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
