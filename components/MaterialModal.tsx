
import React, { useState, useEffect } from 'react';
import { Material, MaterialCategory, Supplier } from '../types';
import { X, Save, Package, Ruler, Hash, MapPin, Truck, StickyNote, AlertCircle } from 'lucide-react';
import AnimatedModal from './ui/AnimatedModal';
import { validateMaterial } from '../utils/validation';
import { SELECT } from '../utils';

interface MaterialModalProps {
  isOpen: boolean;
  onClose: () => void;
  suppliers: Supplier[];
  onSave: (material: Omit<Material, 'id'>) => void;
  materials?: Material[]; // 중복 검사를 위해 전체 목록 전달받음
}

const MaterialModal: React.FC<MaterialModalProps> = ({ isOpen, onClose, suppliers, onSave, materials = [] }) => {
  const [formData, setFormData] = useState({
    name: '',
    category: MaterialCategory.OTHER,
    spec: '',
    unit: 'ea',
    minStockLevel: 10,
    maxStockLevel: 100, // Default target (계획 물량)
    quantity: 0,
    location: '',
    note: '',
    defaultSupplierId: ''
  });
  const [error, setError] = useState<string | null>(null);

  // Modal open 시 초기화
  useEffect(() => {
      if (isOpen) {
          setFormData({
            name: '',
            category: MaterialCategory.OTHER,
            spec: '',
            unit: 'ea',
            minStockLevel: 10,
            maxStockLevel: 100,
            quantity: 0,
            location: '',
            note: '',
            defaultSupplierId: ''
          });
          setError(null);
      }
  }, [isOpen]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    // Required field validation
    const { isValid, errors: validationErrors } = validateMaterial({
      name: formData.name,
      spec: formData.spec,
      unit: formData.unit,
    });
    if (!isValid) {
      setError(validationErrors.join(', '));
      return;
    }

    // Validation
    const min = Number(formData.minStockLevel);
    const max = Number(formData.maxStockLevel);
    
    if (min > max) {
        setError('최소 재고는 목표 재고보다 클 수 없습니다.');
        return;
    }

    if (Number(formData.quantity) < 0) {
        setError('재고 수량은 0 이상이어야 합니다.');
        return;
    }

    // Duplicate Check
    const normalizedName = formData.name.replace(/\s+/g, '').toLowerCase();
    const normalizedSpec = formData.spec.replace(/\s+/g, '').toLowerCase();
    
    const isDuplicate = materials.some(m => {
        const mName = m.name.replace(/\s+/g, '').toLowerCase();
        const mSpec = m.spec.replace(/\s+/g, '').toLowerCase();
        return mName === normalizedName && mSpec === normalizedSpec && !m.deletedAt;
    });

    if (isDuplicate) {
        setError('이미 동일한 이름과 규격을 가진 자재가 존재합니다.');
        return;
    }
    
    onSave({
      ...formData,
      minStockLevel: min,
      maxStockLevel: max,
      quantity: Number(formData.quantity)
    });
    onClose();
  };

  return (
    <AnimatedModal isOpen={isOpen} onClose={onClose} maxWidth="max-w-lg">
      <div className="flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="p-5 border-b border-slate-200/60 flex justify-between items-center bg-slate-50 shrink-0 rounded-t-card">
          <h2 className="text-lg font-bold text-slate-800 flex items-center gap-2">
            <Package className="text-brand-600" size={20} />
            신규 자재 등록
          </h2>
          <button onClick={onClose} className="p-2 hover:bg-slate-200 rounded-full transition-colors">
            <X size={20} className="text-slate-500" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 overflow-y-auto">
          <form id="material-form" onSubmit={handleSubmit} className="space-y-4">
            
            {error && (
                <div className="bg-red-50 text-red-700 text-sm p-3 rounded-lg flex items-center gap-2 border border-red-200 animate-shake">
                    <AlertCircle size={16} className="shrink-0" />
                    {error}
                </div>
            )}

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">품목명 <span className="text-red-500">*</span></label>
              <input
                required
                type="text"
                value={formData.name}
                onChange={e => setFormData({...formData, name: e.target.value})}
                className="w-full border border-slate-300 rounded-lg px-3 py-2.5 focus:ring-2 focus:ring-brand-500 outline-none"
                placeholder="예: PVC 파이프"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">카테고리</label>
                <select
                  value={formData.category}
                  onChange={e => setFormData({...formData, category: e.target.value as MaterialCategory})}
                  className={`w-full border border-slate-300 dark:border-slate-600 rounded-lg px-3 py-2.5 focus:ring-2 focus:ring-brand-500 outline-none ${SELECT.base}`}
                >
                  {Object.values(MaterialCategory).map(cat => (
                    <option key={cat} value={cat} className={SELECT.option}>{cat}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">규격 (Spec)</label>
                <div className="relative">
                    <Ruler className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400" size={16} />
                    <input
                        type="text"
                        value={formData.spec}
                        onChange={e => setFormData({...formData, spec: e.target.value})}
                        className="w-full pl-9 pr-3 py-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-brand-500 outline-none"
                        placeholder="예: 25A"
                    />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-4">
               <div className="col-span-1">
                  <label className="block text-sm font-medium text-slate-700 mb-1">단위</label>
                  <input
                    type="text"
                    value={formData.unit}
                    onChange={e => setFormData({...formData, unit: e.target.value})}
                    className="w-full border border-slate-300 rounded-lg px-3 py-2.5 focus:ring-2 focus:ring-brand-500 outline-none"
                    placeholder="ea"
                  />
               </div>
               <div className="col-span-1">
                  <label className="block text-sm font-medium text-slate-700 mb-1">최소 재고</label>
                  <input
                    type="number"
                    min="0"
                    value={formData.minStockLevel}
                    onChange={e => setFormData({...formData, minStockLevel: Number(e.target.value)})}
                    onWheel={(e) => e.currentTarget.blur()}
                    className="w-full border border-slate-300 rounded-lg px-3 py-2.5 focus:ring-2 focus:ring-brand-500 outline-none text-red-600 font-medium"
                  />
               </div>
               <div className="col-span-1">
                  <label className="block text-sm font-medium text-slate-700 mb-1">목표 수량</label>
                  <input
                    type="number"
                    min="0"
                    value={formData.maxStockLevel}
                    onChange={e => setFormData({...formData, maxStockLevel: Number(e.target.value)})}
                    onWheel={(e) => e.currentTarget.blur()}
                    className="w-full border border-slate-300 rounded-lg px-3 py-2.5 focus:ring-2 focus:ring-brand-500 outline-none text-green-600 font-medium"
                  />
               </div>
            </div>
            
            <div className="grid grid-cols-2 gap-4">
                <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">현재 재고</label>
                    <div className="relative">
                        <Hash className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400" size={16} />
                        <input
                            type="number"
                            min="0"
                            value={formData.quantity}
                            onChange={e => setFormData({...formData, quantity: Number(e.target.value)})}
                            onWheel={(e) => e.currentTarget.blur()}
                            className="w-full pl-9 pr-3 py-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-brand-500 outline-none"
                        />
                    </div>
                </div>
                <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">보관 위치</label>
                    <div className="relative">
                        <MapPin className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400" size={16} />
                        <input
                            type="text"
                            value={formData.location}
                            onChange={e => setFormData({...formData, location: e.target.value})}
                            className="w-full pl-9 pr-3 py-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-brand-500 outline-none"
                            placeholder="예: A-101"
                        />
                    </div>
                </div>
            </div>

            <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">기본 거래처</label>
                <div className="relative">
                    <Truck className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400" size={16} />
                    <select
                        value={formData.defaultSupplierId}
                        onChange={e => setFormData({...formData, defaultSupplierId: e.target.value})}
                        className={`w-full pl-9 pr-3 py-2.5 border border-slate-300 dark:border-slate-600 rounded-lg focus:ring-2 focus:ring-brand-500 outline-none appearance-none ${SELECT.base}`}
                    >
                        <option value="" className={SELECT.option}>선택 안함</option>
                        {suppliers.map(s => (
                            <option key={s.id} value={s.id} className={SELECT.option}>{s.name}</option>
                        ))}
                    </select>
                </div>
            </div>

            <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">비고 (메모)</label>
                <div className="relative">
                    <StickyNote className="absolute left-3 top-3 text-slate-400" size={16} />
                    <textarea
                        value={formData.note}
                        onChange={e => setFormData({...formData, note: e.target.value})}
                        className="w-full pl-9 pr-3 py-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-brand-500 outline-none h-20 resize-none"
                        placeholder="자재에 대한 특이사항을 입력하세요 (예: 단종 예정, 무거운 자재)"
                    />
                </div>
            </div>

          </form>
        </div>

        {/* Footer */}
        <div className="p-5 border-t border-slate-200/60 flex justify-end gap-3 bg-slate-50 rounded-b-card shrink-0">
            <button onClick={onClose} className="px-4 py-2.5 text-slate-600 hover:bg-slate-200 rounded-lg font-medium transition-colors text-sm">
                취소
            </button>
            <button
                onClick={handleSubmit}
                className="bg-brand-600 text-white px-6 py-2.5 rounded-lg hover:bg-brand-700 font-medium shadow-sm flex items-center gap-2 transition-colors text-sm"
            >
                <Save size={18} />
                저장하기
            </button>
        </div>
      </div>
    </AnimatedModal>
  );
};

export default MaterialModal;
