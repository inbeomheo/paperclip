"use client";

import { ArrowRight, Layers, Zap, GitCompare } from "lucide-react";
import { cn } from "@/lib/utils";
import type { RelationType } from "@/types";

interface RelationTypeSelectorProps {
  selected: RelationType | null;
  onSelect: (type: RelationType) => void;
  size?: "sm" | "md";
}

const RELATION_OPTIONS: Array<{
  type: RelationType;
  label: string;
  icon: typeof ArrowRight;
  color: string;
  bgColor: string;
}> = [
  {
    type: "is-a",
    label: "일종",
    icon: ArrowRight,
    color: "text-blue-600",
    bgColor: "bg-blue-50 dark:bg-blue-900/30 border-blue-200 dark:border-blue-800",
  },
  {
    type: "has-part",
    label: "포함",
    icon: Layers,
    color: "text-green-600",
    bgColor: "bg-green-50 dark:bg-green-900/30 border-green-200 dark:border-green-800",
  },
  {
    type: "causes",
    label: "유발",
    icon: Zap,
    color: "text-amber-600",
    bgColor: "bg-amber-50 dark:bg-amber-900/30 border-amber-200 dark:border-amber-800",
  },
  {
    type: "analogous-to",
    label: "유사",
    icon: GitCompare,
    color: "text-purple-600",
    bgColor: "bg-purple-50 dark:bg-purple-900/30 border-purple-200 dark:border-purple-800",
  },
];

export function RelationTypeSelector({
  selected,
  onSelect,
  size = "md",
}: RelationTypeSelectorProps) {
  return (
    <div className="flex gap-1.5">
      {RELATION_OPTIONS.map((option) => {
        const Icon = option.icon;
        const isSelected = selected === option.type;

        return (
          <button
            key={option.type}
            type="button"
            onClick={() => onSelect(option.type)}
            className={cn(
              "flex items-center gap-1 rounded-lg border transition-all",
              size === "sm" ? "px-2 py-1 text-xs" : "px-3 py-1.5 text-sm",
              isSelected
                ? `${option.bgColor} ${option.color} border-current font-medium`
                : "bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-400 hover:border-gray-300 dark:hover:border-gray-600"
            )}
          >
            <Icon className={cn(size === "sm" ? "h-3 w-3" : "h-4 w-4")} />
            <span>{option.label}</span>
          </button>
        );
      })}
    </div>
  );
}
