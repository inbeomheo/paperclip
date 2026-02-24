"use client";

import { useState, type ReactNode } from "react";
import { useKeyboardShortcuts } from "@/hooks";
import { ConceptForm } from "@/components/concepts";

interface Props {
  children: ReactNode;
}

export function KeyboardShortcutsProvider({ children }: Props) {
  const [showNewConcept, setShowNewConcept] = useState(false);

  useKeyboardShortcuts({
    onNewConcept: () => setShowNewConcept(true),
  });

  return (
    <>
      {children}
      {showNewConcept && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg max-w-2xl w-full mx-4 max-h-[90vh] overflow-auto">
            <div className="p-6">
              <ConceptForm
                onSuccess={() => setShowNewConcept(false)}
                onClose={() => setShowNewConcept(false)}
              />
            </div>
          </div>
        </div>
      )}
    </>
  );
}
