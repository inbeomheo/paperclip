import { type HTMLAttributes } from "react";
import { cn } from "@/lib/utils";

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  variant?: "default" | "secondary" | "success" | "warning" | "destructive" | "outline";
}

function Badge({ className, variant = "default", ...props }: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium",
        {
          "bg-gray-900 text-white dark:bg-gray-100 dark:text-gray-900": variant === "default",
          "bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-200": variant === "secondary",
          "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300": variant === "success",
          "bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300": variant === "warning",
          "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300": variant === "destructive",
          "border border-gray-300 text-gray-700 dark:border-gray-600 dark:text-gray-300": variant === "outline",
        },
        className
      )}
      {...props}
    />
  );
}

export { Badge };
