import { Loader2 } from 'lucide-react';

export default function TabLoadingFallback() {
  return (
    <div className="flex items-center justify-center h-[calc(100vh-64px)]" role="status" aria-live="polite">
      <div className="flex flex-col items-center gap-3">
        <Loader2 className="w-8 h-8 animate-spin text-brand-500" />
        <p className="text-sm text-slate-500 dark:text-slate-400">로딩 중...</p>
      </div>
    </div>
  );
}
