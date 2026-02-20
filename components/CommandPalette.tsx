
import React, { useMemo, useCallback } from 'react';
import { Package, ShoppingCart, ArrowUpRight, ArrowDownLeft, ArrowRightLeft, Users, LayoutDashboard, History } from 'lucide-react';
import { Material, Supplier, TransactionType } from '../types';
import {
  Command,
  CommandInput,
  CommandList,
  CommandEmpty,
  CommandGroup,
  CommandItem,
  CommandSeparator,
} from './ui/command';
import { Dialog, DialogContent, DialogTitle, DialogDescription } from './ui/dialog';

interface CommandPaletteProps {
  isOpen: boolean;
  onClose: () => void;
  materials: Material[];
  suppliers: Supplier[];
  onNavigate: (tab: 'dashboard' | 'inventory' | 'orders' | 'history' | 'suppliers') => void;
  onAction: (type: TransactionType) => void;
  onSelectMaterial: (material: Material) => void;
}

const CommandPalette: React.FC<CommandPaletteProps> = ({
  isOpen,
  onClose,
  materials,
  suppliers,
  onNavigate,
  onAction,
  onSelectMaterial
}) => {
  const runAndClose = useCallback((fn: () => void) => {
    fn();
    onClose();
  }, [onClose]);

  const materialItems = useMemo(() =>
    materials.slice(0, 50).map(m => ({
      id: m.id,
      name: m.name,
      sub: `${m.spec} | 재고: ${m.quantity}${m.unit}`,
      keywords: [m.name, m.spec, m.category].join(' '),
      action: () => runAndClose(() => onSelectMaterial(m)),
    })),
    [materials, onSelectMaterial, runAndClose]
  );

  const supplierItems = useMemo(() =>
    suppliers.slice(0, 30).map(s => ({
      id: s.id,
      name: s.name,
      sub: s.contactPerson ? `${s.contactPerson} (${s.phone})` : s.phone,
      keywords: [s.name, s.contactPerson, s.phone].filter(Boolean).join(' '),
      action: () => runAndClose(() => onNavigate('suppliers')),
    })),
    [suppliers, onNavigate, runAndClose]
  );

  return (
    <Dialog open={isOpen} onOpenChange={(open) => { if (!open) onClose(); }}>
      <DialogContent className="overflow-hidden p-0 shadow-2xl sm:max-w-xl [&>button]:hidden border-slate-200 dark:border-white/[0.3] bg-white dark:bg-[#0a0a0a] top-[40%]">
        <DialogTitle className="sr-only">Command Palette</DialogTitle>
        <DialogDescription className="sr-only">자재, 거래처, 메뉴를 검색하고 빠른 작업을 실행합니다.</DialogDescription>
        <Command
          className="bg-white dark:bg-[#0a0a0a]"
          filter={(value, search) => {
            if (value.toLowerCase().includes(search.toLowerCase())) return 1;
            return 0;
          }}
        >
          <CommandInput
            placeholder="어떤 작업을 하시겠습니까? (자재, 거래처, 메뉴 검색)"
            className="h-12 text-base text-slate-800 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500"
          />
          <CommandList className="max-h-[60vh] custom-scrollbar">
            <CommandEmpty className="py-8 text-slate-500 dark:text-slate-400 text-sm">
              검색 결과가 없습니다.
            </CommandEmpty>

            {/* Navigation */}
            <CommandGroup heading="이동">
              <CommandItem value="대시보드 이동 dashboard home 메인" onSelect={() => runAndClose(() => onNavigate('dashboard'))}>
                <div className="flex items-center justify-center w-8 h-8 rounded-lg shrink-0 bg-slate-100 dark:bg-white/[0.06]">
                  <LayoutDashboard size={18} className="text-slate-600 dark:text-slate-300" />
                </div>
                <span className="font-medium text-slate-700 dark:text-slate-200">대시보드 이동</span>
              </CommandItem>
              <CommandItem value="자재 현황 이동 inventory stock 재고" onSelect={() => runAndClose(() => onNavigate('inventory'))}>
                <div className="flex items-center justify-center w-8 h-8 rounded-lg shrink-0 bg-slate-100 dark:bg-white/[0.06]">
                  <Package size={18} className="text-slate-600 dark:text-slate-300" />
                </div>
                <span className="font-medium text-slate-700 dark:text-slate-200">자재 현황 이동</span>
              </CommandItem>
              <CommandItem value="발주 관리 이동 order purchase 발주" onSelect={() => runAndClose(() => onNavigate('orders'))}>
                <div className="flex items-center justify-center w-8 h-8 rounded-lg shrink-0 bg-slate-100 dark:bg-white/[0.06]">
                  <ShoppingCart size={18} className="text-slate-600 dark:text-slate-300" />
                </div>
                <span className="font-medium text-slate-700 dark:text-slate-200">발주 관리 이동</span>
              </CommandItem>
              <CommandItem value="입출고 이력 이동 history log 기록" onSelect={() => runAndClose(() => onNavigate('history'))}>
                <div className="flex items-center justify-center w-8 h-8 rounded-lg shrink-0 bg-slate-100 dark:bg-white/[0.06]">
                  <History size={18} className="text-slate-600 dark:text-slate-300" />
                </div>
                <span className="font-medium text-slate-700 dark:text-slate-200">입출고 이력 이동</span>
              </CommandItem>
              <CommandItem value="거래처 관리 이동 supplier vendor 업체" onSelect={() => runAndClose(() => onNavigate('suppliers'))}>
                <div className="flex items-center justify-center w-8 h-8 rounded-lg shrink-0 bg-slate-100 dark:bg-white/[0.06]">
                  <Users size={18} className="text-slate-600 dark:text-slate-300" />
                </div>
                <span className="font-medium text-slate-700 dark:text-slate-200">거래처 관리 이동</span>
              </CommandItem>
            </CommandGroup>

            <CommandSeparator className="bg-slate-100 dark:bg-white/[0.06]" />

            {/* Actions */}
            <CommandGroup heading="작업">
              <CommandItem value="출고 사용 등록 outbound use 불출" onSelect={() => runAndClose(() => onAction(TransactionType.OUTBOUND))}>
                <div className="flex items-center justify-center w-8 h-8 rounded-lg shrink-0 bg-slate-100 dark:bg-white/[0.06]">
                  <ArrowDownLeft size={18} className="text-orange-500" />
                </div>
                <span className="font-medium text-slate-700 dark:text-slate-200">출고(사용) 등록</span>
                <span className="ml-auto text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">Run</span>
              </CommandItem>
              <CommandItem value="입고 등록 inbound receive" onSelect={() => runAndClose(() => onAction(TransactionType.INBOUND))}>
                <div className="flex items-center justify-center w-8 h-8 rounded-lg shrink-0 bg-slate-100 dark:bg-white/[0.06]">
                  <ArrowUpRight size={18} className="text-green-500" />
                </div>
                <span className="font-medium text-slate-700 dark:text-slate-200">입고 등록</span>
                <span className="ml-auto text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">Run</span>
              </CommandItem>
              <CommandItem value="발주 신청 order buy 구매" onSelect={() => runAndClose(() => onAction(TransactionType.ORDER))}>
                <div className="flex items-center justify-center w-8 h-8 rounded-lg shrink-0 bg-slate-100 dark:bg-white/[0.06]">
                  <ShoppingCart size={18} className="text-blue-500" />
                </div>
                <span className="font-medium text-slate-700 dark:text-slate-200">발주 신청</span>
                <span className="ml-auto text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">Run</span>
              </CommandItem>
              <CommandItem value="재고 이동 transfer move" onSelect={() => runAndClose(() => onAction(TransactionType.TRANSFER))}>
                <div className="flex items-center justify-center w-8 h-8 rounded-lg shrink-0 bg-slate-100 dark:bg-white/[0.06]">
                  <ArrowRightLeft size={18} className="text-purple-500" />
                </div>
                <span className="font-medium text-slate-700 dark:text-slate-200">재고 이동</span>
                <span className="ml-auto text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">Run</span>
              </CommandItem>
            </CommandGroup>

            {/* Materials */}
            {materialItems.length > 0 && (
              <>
                <CommandSeparator className="bg-slate-100 dark:bg-white/[0.06]" />
                <CommandGroup heading="자재">
                  {materialItems.map(item => (
                    <CommandItem key={item.id} value={item.keywords} onSelect={item.action}>
                      <div className="flex items-center justify-center w-8 h-8 rounded-lg shrink-0 bg-slate-100 dark:bg-white/[0.06]">
                        <Package size={16} className="text-slate-400 dark:text-slate-500" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="font-medium text-slate-700 dark:text-slate-200">{item.name}</div>
                        <div className="text-xs truncate text-slate-400 dark:text-slate-500">{item.sub}</div>
                      </div>
                    </CommandItem>
                  ))}
                </CommandGroup>
              </>
            )}

            {/* Suppliers */}
            {supplierItems.length > 0 && (
              <>
                <CommandSeparator className="bg-slate-100 dark:bg-white/[0.06]" />
                <CommandGroup heading="거래처">
                  {supplierItems.map(item => (
                    <CommandItem key={item.id} value={item.keywords} onSelect={item.action}>
                      <div className="flex items-center justify-center w-8 h-8 rounded-lg shrink-0 bg-slate-100 dark:bg-white/[0.06]">
                        <Users size={16} className="text-slate-400 dark:text-slate-500" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="font-medium text-slate-700 dark:text-slate-200">{item.name}</div>
                        <div className="text-xs truncate text-slate-400 dark:text-slate-500">{item.sub}</div>
                      </div>
                    </CommandItem>
                  ))}
                </CommandGroup>
              </>
            )}
          </CommandList>

          {/* Footer */}
          <div className="border-t border-slate-100 dark:border-white/[0.3] px-4 py-2 text-[10px] text-slate-400 dark:text-slate-500 flex justify-between items-center">
            <span>
              <strong>↑↓</strong> 이동
              <span className="mx-2">·</span>
              <strong>Enter</strong> 선택
              <span className="mx-2">·</span>
              <strong>ESC</strong> 닫기
            </span>
            <span>Command Palette</span>
          </div>
        </Command>
      </DialogContent>
    </Dialog>
  );
};

export default CommandPalette;
