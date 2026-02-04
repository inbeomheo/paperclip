"use client";

import { forwardRef, type InputHTMLAttributes } from "react";
import { cn } from "@/lib/utils";
import { Check } from "lucide-react";

export interface CheckboxProps extends Omit<InputHTMLAttributes<HTMLInputElement>, "type"> {
  label?: string;
}

const Checkbox = forwardRef<HTMLInputElement, CheckboxProps>(
  ({ className, label, id, checked, ...props }, ref) => {
    return (
      <label
        htmlFor={id}
        className={cn("flex items-center gap-2 cursor-pointer", className)}
      >
        <div className="relative">
          <input
            type="checkbox"
            id={id}
            ref={ref}
            checked={checked}
            className="sr-only peer"
            {...props}
          />
          <div
            className={cn(
              "h-5 w-5 rounded border-2 border-gray-300 transition-colors",
              "peer-focus:ring-2 peer-focus:ring-blue-500 peer-focus:ring-offset-2",
              "peer-checked:bg-blue-600 peer-checked:border-blue-600",
              "peer-disabled:opacity-50 peer-disabled:cursor-not-allowed"
            )}
          >
            {checked && (
              <Check className="h-4 w-4 text-white absolute top-0.5 left-0.5" strokeWidth={3} />
            )}
          </div>
        </div>
        {label && <span className="text-sm text-gray-700">{label}</span>}
      </label>
    );
  }
);

Checkbox.displayName = "Checkbox";

export { Checkbox };
