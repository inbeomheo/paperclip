"use client";

import { useState, useRef, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Plus, X, Sparkles, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useCreateConcept } from "@/hooks";

export function QuickCapture() {
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  const createConcept = useCreateConcept();

  useEffect(() => {
    if (isOpen && inputRef.current) {
      inputRef.current.focus();
    }
  }, [isOpen]);

  // Ctrl/Cmd + Shift + N 단축키
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key === "n") {
        e.preventDefault();
        setIsOpen(true);
      }
      if (e.key === "Escape" && isOpen) {
        setIsOpen(false);
        resetForm();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen]);

  const resetForm = () => {
    setTitle("");
    setDescription("");
  };

  const handleQuickSave = async () => {
    if (!title.trim()) return;

    try {
      const concept = await createConcept.mutateAsync({
        title: title.trim(),
        description: description.trim() || undefined,
        status: "seedling",
      });

      setIsOpen(false);
      resetForm();
      router.push(`/concepts/${concept.id}`);
    } catch (error) {
      console.error("Failed to create concept:", error);
    }
  };

  const handleSaveAndContinue = async () => {
    if (!title.trim()) return;

    try {
      await createConcept.mutateAsync({
        title: title.trim(),
        description: description.trim() || undefined,
        status: "seedling",
      });

      resetForm();
      inputRef.current?.focus();
    } catch (error) {
      console.error("Failed to create concept:", error);
    }
  };

  if (!isOpen) {
    return (
      <button
        onClick={() => setIsOpen(true)}
        className="fixed bottom-6 right-6 z-50 flex h-14 w-14 items-center justify-center rounded-full bg-blue-600 text-white shadow-lg hover:bg-blue-700 transition-all hover:scale-105 lg:bottom-8 lg:right-8"
        title="빠른 캡처 (Ctrl+Shift+N)"
      >
        <Plus className="h-6 w-6" />
      </button>
    );
  }

  return (
    <>
      {/* 오버레이 */}
      <div
        className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm"
        onClick={() => {
          setIsOpen(false);
          resetForm();
        }}
      />

      {/* 모달 */}
      <div className="fixed bottom-6 right-6 z-50 w-[calc(100vw-3rem)] max-w-md rounded-xl bg-white dark:bg-gray-800 shadow-2xl lg:bottom-8 lg:right-8">
        <div className="flex items-center justify-between border-b border-gray-200 dark:border-gray-700 p-4">
          <div className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-blue-600" />
            <span className="font-semibold dark:text-white">빠른 캡처</span>
          </div>
          <button
            onClick={() => {
              setIsOpen(false);
              resetForm();
            }}
            className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="p-4 space-y-4">
          <Input
            ref={inputRef}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="아이디어나 개념의 제목..."
            className="text-lg font-medium"
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                handleQuickSave();
              }
            }}
          />

          <Textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="간단한 설명 (선택사항)..."
            rows={3}
            className="resize-none"
          />

          <div className="flex gap-2">
            <Button
              onClick={handleSaveAndContinue}
              variant="outline"
              disabled={!title.trim() || createConcept.isPending}
              className="flex-1"
            >
              <Plus className="h-4 w-4 mr-1" />
              저장 후 계속
            </Button>
            <Button
              onClick={handleQuickSave}
              disabled={!title.trim() || createConcept.isPending}
              className="flex-1"
            >
              저장 후 이동
              <ArrowRight className="h-4 w-4 ml-1" />
            </Button>
          </div>

          <p className="text-xs text-gray-400 dark:text-gray-500 text-center">
            Enter로 저장 · ESC로 닫기 · Ctrl+Shift+N으로 열기
          </p>
        </div>
      </div>
    </>
  );
}
