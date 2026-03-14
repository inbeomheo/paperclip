import React, { useState } from 'react';
import { BookOpen } from 'lucide-react';
import { NavItem } from './manual/ManualPrimitives';
import { manualNavItems, heroTags } from './manual/manualNav';
import GettingStartedSection from './manual/sections/GettingStartedSection';
import DashboardSection from './manual/sections/DashboardSection';
import InventorySection from './manual/sections/InventorySection';
import OrdersSection from './manual/sections/OrdersSection';
import QuantitySection from './manual/sections/QuantitySection';
import HistorySection from './manual/sections/HistorySection';
import DocumentsSection from './manual/sections/DocumentsSection';
import SuppliersSection from './manual/sections/SuppliersSection';
import CloudSection from './manual/sections/CloudSection';
import SettingsSection from './manual/sections/SettingsSection';
import FaqSection from './manual/sections/FaqSection';

const Manual: React.FC = () => {
  const [activeSection, setActiveSection] = useState('intro');

  const scrollToSection = (id: string) => {
    setActiveSection(id);
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div className="min-h-full bg-slate-100 dark:bg-slate-900 font-sans text-slate-800 dark:text-slate-100 pb-10 transition-colors duration-300">

      {/* Top Bar for Branding */}
      <div className="h-1 bg-gradient-to-r from-brand-400 via-brand-500 to-brand-600 w-full sticky top-0 z-10"></div>

      <div className="max-w-4xl mx-auto bg-white dark:bg-slate-800 min-h-screen shadow-card border-x border-slate-300 dark:border-slate-700">

        {/* Header / Hero Area */}
        <header className="bg-gradient-to-b from-brand-50/50 dark:from-brand-900/20 to-white dark:to-slate-800 pt-12 pb-8 px-6 md:px-12 text-center relative overflow-hidden">
          {/* Decor */}
          <div className="absolute top-[-10%] left-[-10%] w-[30%] h-[30%] bg-brand-100/20 dark:bg-brand-500/10 rounded-full blur-3xl"></div>
          <div className="absolute bottom-[-10%] right-[-10%] w-[30%] h-[30%] bg-blue-100/20 dark:bg-blue-500/10 rounded-full blur-3xl"></div>

          <div className="relative z-10 animate-fade-in">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white dark:bg-slate-700 shadow-sm text-brand-700 dark:text-brand-400 text-[10px] font-bold mb-4 border border-brand-200 dark:border-brand-700">
              <span className="w-1.5 h-1.5 rounded-full bg-brand-500 animate-pulse"></span>
              PipeMaster v2.1 User Guide
            </div>

            <h1 className="text-3xl md:text-5xl font-black text-slate-900 dark:text-slate-100 mb-4 leading-tight tracking-tighter">
              자재 관리의 <span className="text-brand-600 dark:text-brand-400">새로운 기준</span>
            </h1>

            <p className="text-sm md:text-base text-slate-500 dark:text-slate-400 max-w-xl mx-auto mb-6 leading-relaxed font-medium">
              복잡한 배관/건설 자재 관리를 쉽고 스마트하게.<br/>
              재고 파악부터 AI 성적서 분석까지 한 곳에서 해결하세요.
            </p>

            <div className="flex flex-wrap justify-center gap-1.5 md:gap-2">
              {heroTags.map((tag, i) => (
                <span key={i} className={`px-2.5 py-1 rounded-md border font-bold text-[10px] md:text-xs ${tag.color}`}>
                  {tag.label}
                </span>
              ))}
            </div>
          </div>
        </header>

        {/* Quick Navigation */}
        <div className="sticky top-1 z-20 bg-white/80 dark:bg-slate-800/80 backdrop-blur-lg border-b border-slate-200 dark:border-slate-700 px-4 py-2 overflow-x-auto">
          <div className="flex gap-1 min-w-max">
            {manualNavItems.map(item => (
              <NavItem key={item.id} icon={item.icon} label={item.label} active={activeSection === item.id} onClick={() => scrollToSection(item.id)} />
            ))}
          </div>
        </div>

        <div className="px-6 md:px-12 pb-16">
          <GettingStartedSection />
          <DashboardSection />
          <InventorySection />
          <OrdersSection />
          <QuantitySection />
          <HistorySection />
          <DocumentsSection />
          <SuppliersSection />
          <CloudSection />
          <SettingsSection />
          <FaqSection />

          {/* Footer */}
          <div className="mt-12 pt-8 border-t border-slate-200 dark:border-slate-700 text-center">
            <div className="inline-flex items-center gap-2 text-slate-400 dark:text-slate-500 text-sm">
              <BookOpen size={16} />
              <span>PipeMaster User Guide v2.1</span>
            </div>
            <p className="text-xs text-slate-400 dark:text-slate-500 mt-2">
              문의사항은 관리자에게 연락해 주세요.
            </p>
            <p className="text-xs text-slate-300 dark:text-slate-500 mt-4">
              Last updated: {new Date().toLocaleDateString('ko-KR')}
            </p>
          </div>

        </div>
      </div>
    </div>
  );
};

export default Manual;
