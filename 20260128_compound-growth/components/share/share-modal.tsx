"use client";

import { useState, useRef, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  X,
  Download,
  Copy,
  Check,
  Share2,
  Palette,
  Loader2,
  Link2,
  ExternalLink,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { ShareCard } from "./share-card";
import { useShareCard, CARD_THEMES, type CardTheme } from "@/hooks";

interface ShareModalProps {
  conceptId: string;
  isOpen: boolean;
  onClose: () => void;
}

export function ShareModal({ conceptId, isOpen, onClose }: ShareModalProps) {
  const { data, isLoading } = useShareCard(isOpen ? conceptId : null);
  const [theme, setTheme] = useState<CardTheme>("gradient");
  const [isGenerating, setIsGenerating] = useState(false);
  const [copied, setCopied] = useState(false);
  const [shareLink, setShareLink] = useState<string | null>(null);
  const [isCreatingLink, setIsCreatingLink] = useState(false);
  const [linkCopied, setLinkCopied] = useState(false);
  const cardRef = useRef<HTMLDivElement>(null);

  const handleDownload = useCallback(async () => {
    if (!cardRef.current) return;

    setIsGenerating(true);
    try {
      // 동적 import html-to-image
      const { toPng } = await import("html-to-image");

      const dataUrl = await toPng(cardRef.current, {
        quality: 1,
        pixelRatio: 2,
      });

      // 다운로드
      const link = document.createElement("a");
      link.download = `concept-${data?.title || "card"}.png`;
      link.href = dataUrl;
      link.click();
    } catch (error) {
      console.error("Failed to generate image:", error);
      alert("이미지 생성에 실패했습니다. 다시 시도해주세요.");
    } finally {
      setIsGenerating(false);
    }
  }, [data?.title]);

  const handleCopyLink = useCallback(() => {
    const url = `${window.location.origin}/concepts/${conceptId}`;
    navigator.clipboard.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }, [conceptId]);

  const handleCreateShareLink = useCallback(async () => {
    setIsCreatingLink(true);
    try {
      const response = await fetch("/api/share", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ conceptId }),
      });

      if (response.ok) {
        const result = await response.json();
        const fullUrl = `${window.location.origin}${result.url}`;
        setShareLink(fullUrl);
      }
    } catch (error) {
      console.error("Failed to create share link:", error);
    } finally {
      setIsCreatingLink(false);
    }
  }, [conceptId]);

  const handleCopyShareLink = useCallback(() => {
    if (shareLink) {
      navigator.clipboard.writeText(shareLink);
      setLinkCopied(true);
      setTimeout(() => setLinkCopied(false), 2000);
    }
  }, [shareLink]);

  const handleShare = useCallback(async () => {
    if (!navigator.share) {
      handleCopyLink();
      return;
    }

    try {
      await navigator.share({
        title: data?.title || "개념 공유",
        text: data?.description || "",
        url: `${window.location.origin}/concepts/${conceptId}`,
      });
    } catch (error) {
      // 사용자가 취소한 경우 무시
      if ((error as Error).name !== "AbortError") {
        console.error("Failed to share:", error);
      }
    }
  }, [conceptId, data, handleCopyLink]);

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* 백드롭 */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/50 z-50"
            onClick={onClose}
          />

          {/* 모달 */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className="fixed inset-4 md:inset-auto md:left-1/2 md:top-1/2 md:-translate-x-1/2 md:-translate-y-1/2 md:max-w-lg md:w-full bg-white dark:bg-gray-900 rounded-2xl shadow-xl z-50 flex flex-col max-h-[90vh] overflow-hidden"
          >
            {/* 헤더 */}
            <div className="flex items-center justify-between p-4 border-b dark:border-gray-800">
              <h2 className="text-lg font-bold dark:text-white flex items-center gap-2">
                <Share2 className="h-5 w-5" />
                개념 카드 공유
              </h2>
              <Button variant="ghost" size="icon" onClick={onClose}>
                <X className="h-5 w-5" />
              </Button>
            </div>

            {/* 콘텐츠 */}
            <div className="flex-1 overflow-auto p-4">
              {isLoading ? (
                <div className="flex items-center justify-center py-20">
                  <Loader2 className="h-8 w-8 animate-spin text-gray-400" />
                </div>
              ) : data ? (
                <div className="space-y-4">
                  {/* 테마 선택 */}
                  <div>
                    <label className="text-sm font-medium dark:text-white flex items-center gap-1 mb-2">
                      <Palette className="h-4 w-4" />
                      테마 선택
                    </label>
                    <div className="flex gap-2">
                      {(Object.keys(CARD_THEMES) as CardTheme[]).map((t) => (
                        <button
                          key={t}
                          onClick={() => setTheme(t)}
                          className={`px-3 py-1.5 rounded-lg text-sm transition-all ${
                            theme === t
                              ? "bg-blue-500 text-white"
                              : "bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700"
                          }`}
                        >
                          {CARD_THEMES[t].name}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* 카드 미리보기 */}
                  <div className="flex justify-center py-4 overflow-auto">
                    <ShareCard ref={cardRef} data={data} theme={theme} />
                  </div>
                </div>
              ) : (
                <div className="text-center py-10 text-gray-500">
                  데이터를 불러올 수 없습니다
                </div>
              )}
            </div>

            {/* 푸터 */}
            <div className="p-4 border-t dark:border-gray-800 space-y-3">
              {/* 공유 링크 생성 */}
              <div className="p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                <div className="flex items-center gap-2 mb-2">
                  <Link2 className="h-4 w-4 text-gray-500" />
                  <span className="text-sm font-medium dark:text-white">공개 링크</span>
                </div>
                {shareLink ? (
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={shareLink}
                      readOnly
                      className="flex-1 px-2 py-1 text-xs bg-white dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded"
                    />
                    <Button size="sm" variant="outline" onClick={handleCopyShareLink}>
                      {linkCopied ? (
                        <Check className="h-3 w-3 text-green-500" />
                      ) : (
                        <Copy className="h-3 w-3" />
                      )}
                    </Button>
                    <a
                      href={shareLink}
                      target="_blank"
                      rel="noopener"
                      className="inline-flex items-center justify-center rounded-lg font-medium transition-colors h-8 px-3 text-sm border border-gray-300 bg-transparent hover:bg-gray-100 dark:border-gray-600 dark:hover:bg-gray-700 dark:text-gray-300"
                    >
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  </div>
                ) : (
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={handleCreateShareLink}
                    disabled={isCreatingLink}
                    className="w-full"
                  >
                    {isCreatingLink ? (
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    ) : (
                      <Link2 className="h-4 w-4 mr-2" />
                    )}
                    공개 링크 생성
                  </Button>
                )}
              </div>

              <div className="flex gap-2">
                <Button
                  onClick={handleDownload}
                  disabled={isGenerating || !data}
                  className="flex-1"
                >
                  {isGenerating ? (
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  ) : (
                    <Download className="h-4 w-4 mr-2" />
                  )}
                  이미지 다운로드
                </Button>
                <Button
                  variant="outline"
                  onClick={handleShare}
                  disabled={!data}
                >
                  <Share2 className="h-4 w-4 mr-2" />
                  공유
                </Button>
              </div>
              <Button
                variant="ghost"
                onClick={handleCopyLink}
                disabled={!data}
                className="w-full"
              >
                {copied ? (
                  <>
                    <Check className="h-4 w-4 mr-2 text-green-500" />
                    링크 복사됨!
                  </>
                ) : (
                  <>
                    <Copy className="h-4 w-4 mr-2" />
                    페이지 링크 복사
                  </>
                )}
              </Button>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
