
import React from 'react';
import { X, Keyboard, Command } from 'lucide-react';
import { useEscapeKey } from '../hooks/useEscapeKey';

interface KeyboardShortcutsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const KeyboardShortcutsModal: React.FC<KeyboardShortcutsModalProps> = ({ isOpen, onClose }) => {
  // ESC 키로 모달 닫기
  useEscapeKey(isOpen, onClose);

  if (!isOpen) return null;

  const shortcuts = [
    { category: '전역', items: [
      { keys: ['1'], desc: '대시보드' },
      { keys: ['2'], desc: '자재 현황' },
      { keys: ['3'], desc: '발주 관리' },
      { keys: ['4'], desc: '물량 현황' },
      { keys: ['5'], desc: '입출고 이력' },
      { keys: ['6'], desc: '성적서 관리' },
      { keys: ['7'], desc: '거래처 관리' },
      { keys: ['8'], desc: '사용 매뉴얼' },
      { keys: ['9'], desc: '업데이트 내역' },
    ]},
    { category: '작업', items: [
      { keys: ['N'], desc: '새 작업 등록' },
      { keys: ['/'], desc: '검색창 포커스' },
      { keys: ['?'], desc: '단축키 도움말 (현재 창)' },
      { keys: ['Ctrl', 'K'], desc: '새 작업 등록' },
      { keys: ['Alt', 'K'], desc: '명령어 팔레트' },
    ]},
    { category: '리스트 탐색', items: [
      { keys: ['↑', '↓'], desc: '항목 이동' },
      { keys: ['Enter'], desc: '선택 항목 상세 보기' },
      { keys: ['Space'], desc: '체크박스 토글' },
      { keys: ['Ctrl', 'A'], desc: '전체 선택/해제' },
      { keys: ['Home'], desc: '첫 항목으로' },
      { keys: ['End'], desc: '마지막 항목으로' },
      { keys: ['PageUp', 'PageDown'], desc: '10개씩 이동' },
    ]},
    { category: '테이블', items: [
      { keys: ['우클릭'], desc: '컨텍스트 메뉴 열기' },
      { keys: ['Shift', '헤더클릭'], desc: '다중 열 정렬 추가' },
      { keys: ['드래그'], desc: '열 너비 조절 (헤더 경계)' },
    ]},
    { category: '모달', items: [
      { keys: ['Esc'], desc: '모달 닫기 / 포커스 해제' },
      { keys: ['Ctrl', 'Enter'], desc: '저장 (입력 모달에서)' },
    ]},
  ];

  return (
    <div className="fixed inset-0 bg-black/50 z-70 flex items-center justify-center p-4 backdrop-blur-sm animate-fade-in">
      <div className="bg-white dark:bg-[#0a0a0a] rounded-2xl w-full max-w-lg shadow-2xl animate-scale-in overflow-hidden">
        {/* Header */}
        <div className="p-5 border-b border-slate-200/60 dark:border-slate-700 flex justify-between items-center bg-slate-50 dark:bg-[#0a0a0a]">
          <h2 className="text-lg font-bold text-slate-800 dark:text-slate-100 flex items-center gap-2">
            <Keyboard size={20} className="text-brand-600" />
            키보드 단축키
          </h2>
          <button onClick={onClose} className="p-2 hover:bg-slate-200 dark:hover:bg-white/[0.08] rounded-full transition-colors text-slate-500">
            <X size={20} />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 max-h-[60vh] overflow-y-auto custom-scrollbar">
          {shortcuts.map((section) => (
            <div key={section.category} className="mb-6 last:mb-0">
              <h3 className="text-sm font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-3">
                {section.category}
              </h3>
              <div className="space-y-2">
                {section.items.map((item, idx) => (
                  <div key={idx} className="flex items-center justify-between py-2 px-3 rounded-lg hover:bg-slate-50 dark:hover:bg-white/[0.04] transition-colors">
                    <span className="text-sm text-slate-700 dark:text-slate-300">{item.desc}</span>
                    <div className="flex items-center gap-1">
                      {item.keys.map((key, kidx) => (
                        <React.Fragment key={kidx}>
                          <kbd className="px-2 py-1 text-xs font-mono bg-slate-100 dark:bg-white/[0.06] text-slate-700 dark:text-slate-300 rounded border border-slate-200/60 dark:border-slate-700 shadow-sm min-w-[24px] text-center">
                            {key}
                          </kbd>
                          {kidx < item.keys.length - 1 && (
                            <span className="text-slate-400 text-xs">+</span>
                          )}
                        </React.Fragment>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-slate-200/60 dark:border-slate-700 bg-slate-50 dark:bg-[#0a0a0a]">
          <p className="text-xs text-slate-500 dark:text-slate-400 text-center">
            입력창에 포커스가 있을 때는 단축키가 비활성화됩니다
          </p>
        </div>
      </div>
    </div>
  );
};

export default KeyboardShortcutsModal;
