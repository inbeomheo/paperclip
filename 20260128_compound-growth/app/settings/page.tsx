"use client";

import { useState, useRef } from "react";
import { Download, Upload, Database, Trash2, AlertTriangle, Palette, Monitor, Sun, Moon, Keyboard, Target } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useStats, useGoals } from "@/hooks";
import { useQueryClient } from "@tanstack/react-query";
import { useTheme } from "next-themes";
import { TemplateManager } from "@/components/templates";

export default function SettingsPage() {
  const { data: stats } = useStats();
  const { theme, setTheme } = useTheme();
  const { goals, setGoals, isLoaded: goalsLoaded } = useGoals();
  const [isExporting, setIsExporting] = useState(false);
  const [isImporting, setIsImporting] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [deleteConfirmText, setDeleteConfirmText] = useState("");
  const [importResult, setImportResult] = useState<{
    success: boolean;
    message: string;
    details?: string;
  } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const queryClient = useQueryClient();

  const handleImport = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setIsImporting(true);
    setImportResult(null);

    try {
      const text = await file.text();
      const data = JSON.parse(text);

      const response = await fetch("/api/import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || "가져오기 실패");
      }

      setImportResult({
        success: true,
        message: "데이터를 성공적으로 가져왔습니다!",
        details: `개념 ${result.importedConcepts}개, 관계 ${result.importedRelations}개, 일간노트 ${result.importedDailyNotes}개, 소크라테스 ${result.importedSocratesLogs}개`,
      });

      // 모든 쿼리 무효화하여 데이터 새로고침
      queryClient.invalidateQueries();
    } catch (error) {
      console.error("Import failed:", error);
      setImportResult({
        success: false,
        message: error instanceof Error ? error.message : "가져오기에 실패했습니다.",
      });
    } finally {
      setIsImporting(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    }
  };

  const handleExport = async () => {
    setIsExporting(true);
    try {
      const response = await fetch("/api/export");
      if (!response.ok) throw new Error("Export failed");

      const data = await response.json();
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);

      const a = document.createElement("a");
      a.href = url;
      a.download = `compound-growth-backup-${new Date().toISOString().split("T")[0]}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch (error) {
      console.error("Export failed:", error);
      alert("내보내기에 실패했습니다.");
    } finally {
      setIsExporting(false);
    }
  };

  const handleDeleteAll = async () => {
    if (deleteConfirmText !== "삭제") return;

    setIsDeleting(true);
    try {
      const response = await fetch("/api/reset", { method: "DELETE" });
      if (!response.ok) throw new Error("Delete failed");

      // 모든 쿼리 무효화
      queryClient.invalidateQueries();
      setShowDeleteConfirm(false);
      setDeleteConfirmText("");
      alert("모든 데이터가 삭제되었습니다.");
    } catch (error) {
      console.error("Delete failed:", error);
      alert("삭제에 실패했습니다.");
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="space-y-6 max-w-2xl">
      <div>
        <h1 className="text-2xl font-bold">설정</h1>
        <p className="text-gray-500">데이터 관리 및 설정</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <Database className="h-5 w-5" />
            데이터 현황
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 gap-4 text-sm">
            <div className="p-3 bg-gray-50 rounded-lg">
              <p className="text-gray-500">총 개념</p>
              <p className="text-xl font-bold">{stats?.totalConcepts || 0}개</p>
            </div>
            <div className="p-3 bg-gray-50 rounded-lg">
              <p className="text-gray-500">총 관계</p>
              <p className="text-xl font-bold">{stats?.totalRelations || 0}개</p>
            </div>
            <div className="p-3 bg-gray-50 rounded-lg">
              <p className="text-gray-500">일간 노트</p>
              <p className="text-xl font-bold">{stats?.totalDailyNotes || 0}개</p>
            </div>
            <div className="p-3 bg-gray-50 rounded-lg">
              <p className="text-gray-500">소크라테스 완료</p>
              <p className="text-xl font-bold">{stats?.completedSocrates || 0}개</p>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <Palette className="h-5 w-5" />
            테마 설정
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex gap-2">
            <Button
              variant={theme === "light" ? "default" : "outline"}
              size="sm"
              onClick={() => setTheme("light")}
              className="flex items-center gap-2"
            >
              <Sun className="h-4 w-4" />
              라이트
            </Button>
            <Button
              variant={theme === "dark" ? "default" : "outline"}
              size="sm"
              onClick={() => setTheme("dark")}
              className="flex items-center gap-2"
            >
              <Moon className="h-4 w-4" />
              다크
            </Button>
            <Button
              variant={theme === "system" ? "default" : "outline"}
              size="sm"
              onClick={() => setTheme("system")}
              className="flex items-center gap-2"
            >
              <Monitor className="h-4 w-4" />
              시스템
            </Button>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <Target className="h-5 w-5" />
            학습 목표
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-sm text-gray-600 dark:text-gray-400">
            매일/매주 달성할 학습 목표를 설정하세요.
          </p>
          {goalsLoaded && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <label className="text-sm text-gray-700 dark:text-gray-300">
                  일일 개념 목표
                </label>
                <div className="flex items-center gap-2">
                  <Input
                    type="number"
                    min="1"
                    max="50"
                    value={goals.dailyConcepts}
                    onChange={(e) => setGoals({ dailyConcepts: parseInt(e.target.value) || 1 })}
                    className="w-20 h-8 text-center"
                  />
                  <span className="text-sm text-gray-500">개</span>
                </div>
              </div>
              <div className="flex items-center justify-between">
                <label className="text-sm text-gray-700 dark:text-gray-300">
                  일일 플래시카드 복습
                </label>
                <div className="flex items-center gap-2">
                  <Input
                    type="number"
                    min="1"
                    max="100"
                    value={goals.dailyFlashcards}
                    onChange={(e) => setGoals({ dailyFlashcards: parseInt(e.target.value) || 1 })}
                    className="w-20 h-8 text-center"
                  />
                  <span className="text-sm text-gray-500">개</span>
                </div>
              </div>
              <div className="flex items-center justify-between">
                <label className="text-sm text-gray-700 dark:text-gray-300">
                  주간 일간 노트 목표
                </label>
                <div className="flex items-center gap-2">
                  <Input
                    type="number"
                    min="1"
                    max="7"
                    value={goals.weeklyNotes}
                    onChange={(e) => setGoals({ weeklyNotes: parseInt(e.target.value) || 1 })}
                    className="w-20 h-8 text-center"
                  />
                  <span className="text-sm text-gray-500">일</span>
                </div>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <Keyboard className="h-5 w-5" />
            키보드 단축키
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3 text-sm">
            <div className="flex items-center justify-between">
              <span className="text-gray-600 dark:text-gray-400">전역 검색</span>
              <kbd className="px-2 py-1 bg-gray-100 dark:bg-gray-700 rounded text-xs">Ctrl + K</kbd>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-gray-600 dark:text-gray-400">새 개념 만들기</span>
              <kbd className="px-2 py-1 bg-gray-100 dark:bg-gray-700 rounded text-xs">Ctrl + N</kbd>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-gray-600 dark:text-gray-400">대시보드로 이동</span>
              <kbd className="px-2 py-1 bg-gray-100 dark:bg-gray-700 rounded text-xs">G → D</kbd>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-gray-600 dark:text-gray-400">개념 노트로 이동</span>
              <kbd className="px-2 py-1 bg-gray-100 dark:bg-gray-700 rounded text-xs">G → C</kbd>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-gray-600 dark:text-gray-400">그래프로 이동</span>
              <kbd className="px-2 py-1 bg-gray-100 dark:bg-gray-700 rounded text-xs">G → G</kbd>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-gray-600 dark:text-gray-400">일간 노트로 이동</span>
              <kbd className="px-2 py-1 bg-gray-100 dark:bg-gray-700 rounded text-xs">G → N</kbd>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-gray-600 dark:text-gray-400">플래시카드로 이동</span>
              <kbd className="px-2 py-1 bg-gray-100 dark:bg-gray-700 rounded text-xs">G → F</kbd>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-gray-600 dark:text-gray-400">소크라테스로 이동</span>
              <kbd className="px-2 py-1 bg-gray-100 dark:bg-gray-700 rounded text-xs">G → S</kbd>
            </div>
          </div>
        </CardContent>
      </Card>

      <TemplateManager />

      <Card>
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <Download className="h-5 w-5" />
            데이터 내보내기
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-sm text-gray-600 dark:text-gray-400">
            모든 개념, 관계, 일간 노트, 소크라테스 로그를 JSON 파일로 내보냅니다.
          </p>
          <Button onClick={handleExport} disabled={isExporting}>
            <Download className="h-4 w-4 mr-2" />
            {isExporting ? "내보내는 중..." : "JSON으로 내보내기"}
          </Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <Upload className="h-5 w-5" />
            데이터 가져오기
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-sm text-gray-600">
            이전에 내보낸 JSON 백업 파일에서 데이터를 가져옵니다.
            기존 데이터는 유지되며, 같은 ID의 항목은 업데이트됩니다.
          </p>
          <input
            ref={fileInputRef}
            type="file"
            accept=".json"
            onChange={handleImport}
            className="hidden"
          />
          <Button
            onClick={() => fileInputRef.current?.click()}
            disabled={isImporting}
            variant="outline"
          >
            <Upload className="h-4 w-4 mr-2" />
            {isImporting ? "가져오는 중..." : "JSON 파일 선택"}
          </Button>
          {importResult && (
            <div
              className={`p-3 rounded-lg text-sm ${
                importResult.success
                  ? "bg-green-50 text-green-700"
                  : "bg-red-50 text-red-700"
              }`}
            >
              <p className="font-medium">{importResult.message}</p>
              {importResult.details && (
                <p className="mt-1 text-xs">{importResult.details}</p>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      <Card className="border-red-200 dark:border-red-800">
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2 text-red-600 dark:text-red-400">
            <Trash2 className="h-5 w-5" />
            위험 구역
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-sm text-gray-600 dark:text-gray-400">
            데이터 삭제는 되돌릴 수 없습니다. 삭제 전 반드시 백업을 먼저 진행하세요.
          </p>
          {!showDeleteConfirm ? (
            <Button
              variant="outline"
              className="text-red-600 border-red-300 hover:bg-red-50 dark:text-red-400 dark:border-red-700 dark:hover:bg-red-900/20"
              onClick={() => setShowDeleteConfirm(true)}
            >
              <Trash2 className="h-4 w-4 mr-2" />
              모든 데이터 삭제
            </Button>
          ) : (
            <div className="p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg space-y-4">
              <div className="flex items-start gap-3">
                <AlertTriangle className="h-5 w-5 text-red-600 dark:text-red-400 flex-shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-medium text-red-600 dark:text-red-400">
                    정말로 모든 데이터를 삭제하시겠습니까?
                  </p>
                  <p className="text-xs text-red-500 dark:text-red-400/80 mt-1">
                    개념 {stats?.totalConcepts || 0}개, 관계 {stats?.totalRelations || 0}개,
                    일간노트 {stats?.totalDailyNotes || 0}개가 영구적으로 삭제됩니다.
                  </p>
                </div>
              </div>
              <div>
                <label className="block text-xs text-gray-600 dark:text-gray-400 mb-1">
                  확인하려면 &quot;삭제&quot;를 입력하세요
                </label>
                <input
                  type="text"
                  value={deleteConfirmText}
                  onChange={(e) => setDeleteConfirmText(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-800"
                  placeholder="삭제"
                />
              </div>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setShowDeleteConfirm(false);
                    setDeleteConfirmText("");
                  }}
                >
                  취소
                </Button>
                <Button
                  variant="destructive"
                  size="sm"
                  onClick={handleDeleteAll}
                  disabled={deleteConfirmText !== "삭제" || isDeleting}
                  className="bg-red-600 hover:bg-red-700"
                >
                  {isDeleting ? "삭제 중..." : "영구 삭제"}
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
