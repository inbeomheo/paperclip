import React from 'react';
import {
  Info,
  AlertTriangle,
  CheckCircle,
  HelpCircle,
} from 'lucide-react';

export const SectionContainer = ({ id, title, icon: Icon, children }: { id: string, title: string, icon: React.ComponentType<{ className?: string }>, children?: React.ReactNode }) => (
  <section id={id} className="py-8 md:py-12 border-b border-slate-300 dark:border-slate-700 last:border-0">
    <div className="flex items-center justify-center md:justify-start gap-4 mb-6">
      <div className="p-3 bg-brand-100 dark:bg-brand-900/30 text-brand-600 dark:text-brand-400 rounded-xl shadow-sm transform hover:scale-105 transition-transform duration-300">
        {Icon && <Icon className="w-6 h-6 md:w-8 md:h-8" />}
      </div>
      <h2 className="text-xl md:text-3xl font-extrabold text-slate-800 dark:text-slate-100 tracking-tight">{title}</h2>
    </div>
    <div className="space-y-6 animate-slide-up">
      {children}
    </div>
  </section>
);

export const SubSection = ({ title, children, highlight = false }: { title: string, children?: React.ReactNode, highlight?: boolean }) => (
  <div className={`rounded-2xl shadow-card border overflow-hidden hover:shadow-md transition-all duration-300 group ${highlight ? 'bg-blue-50/50 dark:bg-blue-900/20 border-blue-200 dark:border-blue-800/50' : 'bg-white dark:bg-slate-800 border-slate-300 dark:border-slate-700'}`}>
    <div className={`px-5 md:px-6 py-3 border-b font-bold text-base md:text-lg flex items-center gap-3 ${highlight ? 'bg-blue-100/50 dark:bg-blue-900/30 text-blue-900 dark:text-blue-300 border-blue-200 dark:border-blue-800/50' : 'bg-slate-50/50 dark:bg-slate-700/50 text-slate-800 dark:text-slate-100 border-slate-300 dark:border-slate-700'}`}>
      <div className={`w-2 h-2 rounded-full ring-2 transition-all ${highlight ? 'bg-blue-500 ring-blue-100 dark:ring-blue-800' : 'bg-brand-500 ring-brand-100 dark:ring-brand-800 group-hover:ring-brand-200'}`}></div>
      {title}
    </div>
    <div className="p-5 md:p-6 text-slate-600 dark:text-slate-300 leading-relaxed space-y-4 text-sm md:text-base">
      {children}
    </div>
  </div>
);

export const FeatureCard = ({ title, desc, icon: Icon }: { title: string, desc: string, icon?: React.ComponentType<{ size?: number }> }) => (
  <div className="flex flex-col p-5 bg-slate-50 dark:bg-slate-700/50 rounded-xl border border-slate-300 dark:border-slate-600 hover:bg-white dark:hover:bg-slate-700 hover:border-brand-300 dark:hover:border-brand-600 hover:shadow-md transition-all group h-full">
    <div className="flex items-center gap-3 mb-2">
        {Icon && <div className="p-2 bg-white dark:bg-slate-800 rounded-lg shadow-sm border border-slate-200/60 dark:border-slate-600 text-slate-500 dark:text-slate-400 group-hover:text-brand-600 dark:group-hover:text-brand-400 group-hover:bg-brand-50 dark:group-hover:bg-brand-900/30 transition-colors"><Icon size={18} /></div>}
        <h4 className="font-bold text-slate-900 dark:text-slate-100 text-base group-hover:text-brand-700 dark:group-hover:text-brand-400 transition-colors">{title}</h4>
    </div>
    <p className="text-slate-600 dark:text-slate-300 text-xs md:text-sm leading-relaxed">{desc}</p>
  </div>
);

export const StepGuide = ({ steps }: { steps: { title: string, desc: string, tip?: string }[] }) => (
  <div className="space-y-3">
    {steps.map((step, i) => (
      <div key={i} className="flex gap-4 p-4 bg-slate-50 dark:bg-slate-700/50 rounded-xl border border-slate-200/60 dark:border-slate-600">
        <div className="shrink-0 w-8 h-8 bg-brand-500 text-white rounded-full flex items-center justify-center font-bold text-sm shadow-sm">
          {i + 1}
        </div>
        <div className="flex-1">
          <h4 className="font-bold text-slate-800 dark:text-slate-100 text-sm mb-1">{step.title}</h4>
          <p className="text-xs text-slate-600 dark:text-slate-300">{step.desc}</p>
          {step.tip && (
            <div className="mt-2 flex items-start gap-2 text-xs text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-900/20 p-2 rounded-lg">
              <Info size={14} className="shrink-0 mt-0.5" />
              <span>{step.tip}</span>
            </div>
          )}
        </div>
      </div>
    ))}
  </div>
);

export const KeyboardShortcut = ({ keys, desc }: { keys: string[], desc: string }) => (
  <div className="flex items-center justify-between py-2 border-b border-slate-200 dark:border-slate-700 last:border-0">
    <span className="text-sm text-slate-600 dark:text-slate-300">{desc}</span>
    <div className="flex gap-1">
      {keys.map((key, i) => (
        <kbd key={i} className="px-2 py-1 bg-slate-100 dark:bg-slate-700 border border-slate-300 dark:border-slate-600 rounded text-xs font-mono font-bold text-slate-700 dark:text-slate-300 shadow-sm">
          {key}
        </kbd>
      ))}
    </div>
  </div>
);

export const FAQItem = ({ q, a }: { q: string, a: string }) => (
  <div className="p-4 bg-slate-50 dark:bg-slate-700/50 rounded-xl border border-slate-200/60 dark:border-slate-600">
    <div className="flex items-start gap-3 mb-2">
      <div className="shrink-0 p-1.5 bg-amber-100 dark:bg-amber-900/30 rounded-lg text-amber-600 dark:text-amber-400">
        <HelpCircle size={14} />
      </div>
      <h4 className="font-bold text-slate-800 dark:text-slate-100 text-sm">{q}</h4>
    </div>
    <p className="text-xs text-slate-600 dark:text-slate-300 ml-9 leading-relaxed">{a}</p>
  </div>
);

export const NavItem = ({ icon: Icon, label, active, onClick }: { icon: React.ComponentType<{ size?: number }>, label: string, active?: boolean, onClick?: () => void }) => (
  <button
    onClick={onClick}
    className={`flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium transition-all ${active ? 'bg-brand-100 dark:bg-brand-900/30 text-brand-700 dark:text-brand-400' : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700'}`}
  >
    <Icon size={16} />
    <span className="hidden md:inline">{label}</span>
  </button>
);

export const TipBox = ({ children, type = 'info' }: { children: React.ReactNode, type?: 'info' | 'warning' | 'success' }) => {
  const styles = {
    info: 'bg-blue-50 dark:bg-blue-900/20 border-blue-200 dark:border-blue-800 text-blue-700 dark:text-blue-300',
    warning: 'bg-amber-50 dark:bg-amber-900/20 border-amber-200 dark:border-amber-800 text-amber-700 dark:text-amber-300',
    success: 'bg-green-50 dark:bg-green-900/20 border-green-200 dark:border-green-800 text-green-700 dark:text-green-300'
  };
  const icons = {
    info: <Info size={16} />,
    warning: <AlertTriangle size={16} />,
    success: <CheckCircle size={16} />
  };
  return (
    <div className={`flex items-start gap-3 p-4 rounded-xl border text-sm ${styles[type]}`}>
      <span className="shrink-0 mt-0.5">{icons[type]}</span>
      <div>{children}</div>
    </div>
  );
};
