import type { LucideIcon } from 'lucide-react';

interface EmptyStateProps {
  icon?: LucideIcon;
  title: string;
  description?: string;
  action?: { label: string; onClick: () => void; icon?: LucideIcon };
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

const sizeConfig = {
  sm: { padding: 'py-6', iconSize: 0, titleText: 'text-sm', descText: 'text-xs' },
  md: { padding: 'py-12', iconSize: 40, titleText: 'text-base', descText: 'text-sm' },
  lg: { padding: 'py-16', iconSize: 48, titleText: 'text-lg', descText: 'text-sm' },
} as const;

export default function EmptyState({ icon: Icon, title, description, action, size = 'md', className = '' }: EmptyStateProps) {
  const config = sizeConfig[size];

  return (
    <div className={`flex flex-col items-center justify-center text-center ${config.padding} ${className}`}>
      {Icon && size !== 'sm' && (
        <div className="bg-slate-50 dark:bg-white/[0.04] rounded-full p-5 mb-4">
          <Icon size={config.iconSize} className="text-slate-300 dark:text-slate-600" strokeWidth={1.5} />
        </div>
      )}
      <h3 className={`font-bold text-slate-700 dark:text-slate-200 ${config.titleText}`}>{title}</h3>
      {description && (
        <p className={`text-slate-500 dark:text-slate-400 ${config.descText} mt-1 max-w-[280px]`}>{description}</p>
      )}
      {action && size === 'lg' && (
        <button
          onClick={action.onClick}
          className="mt-5 px-6 py-2.5 bg-brand-500 hover:bg-brand-600 text-white rounded-full text-sm font-bold transition-all shadow-lg shadow-brand-500/30 flex items-center gap-2 active:scale-95"
        >
          {action.icon && <action.icon size={16} />}
          {action.label}
        </button>
      )}
    </div>
  );
}
