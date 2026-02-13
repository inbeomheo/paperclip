
import React, { useState } from 'react';
import { Supplier } from '../types';
import { Users, Plus, Edit2, Trash2, Phone, Mail, MapPin, Search, Save, X, Building2, FileText, User, LayoutGrid, List } from 'lucide-react';
import ConfirmationModal from './ConfirmationModal';

interface SupplierManagementProps {
  suppliers: Supplier[];
  onAdd: (supplier: Supplier) => void;
  onUpdate: (id: string, supplier: Partial<Supplier>) => void;
  onDelete: (id: string) => void;
}

const SupplierManagement: React.FC<SupplierManagementProps> = ({ suppliers, onAdd, onUpdate, onDelete }) => {
  const [viewMode, setViewMode] = useState<'grid' | 'table'>('table');
  const [isEditing, setIsEditing] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  
  // Delete Modal State
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [deleteTargetId, setDeleteTargetId] = useState<string | null>(null);
  
  const initialFormState: Omit<Supplier, 'id'> = {
    name: '',
    contactPerson: '',
    phone: '',
    email: '',
    address: '',
    registrationNumber: ''
  };

  const [formData, setFormData] = useState<Omit<Supplier, 'id'>>(initialFormState);

  const filteredSuppliers = suppliers.filter(s => 
    s.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    s.contactPerson.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleEdit = (e: React.MouseEvent, supplier: Supplier) => {
    e.stopPropagation();
    setEditingId(supplier.id);
    setFormData({
      name: supplier.name,
      contactPerson: supplier.contactPerson,
      phone: supplier.phone,
      email: supplier.email,
      address: supplier.address,
      registrationNumber: supplier.registrationNumber
    });
    setIsEditing(true);
  };

  const handleAddNew = () => {
    setEditingId(null);
    setFormData(initialFormState);
    setIsEditing(true);
  };

  const handleSubmit = () => {
    if (!formData.name.trim()) {
        alert('거래처명을 입력해주세요.');
        return;
    }

    if (editingId) {
      onUpdate(editingId, formData);
    } else {
      onAdd({
        id: `sup-${Date.now()}`,
        ...formData
      });
    }
    setIsEditing(false);
    setFormData(initialFormState);
    setEditingId(null);
  };

  const handleDeleteClick = (e: React.MouseEvent, id: string) => {
    e.preventDefault();
    e.stopPropagation();
    setDeleteTargetId(id);
    setDeleteModalOpen(true);
  };

  const confirmDelete = () => {
    if (deleteTargetId) {
        onDelete(deleteTargetId);
        setDeleteModalOpen(false);
        setDeleteTargetId(null);
    }
  };

  // Helper for highlighting text
  const HighlightText = ({ text, term }: { text: string, term: string }) => {
      if (!term.trim()) return <>{text}</>;
      const regex = new RegExp(`(${term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'gi');
      const parts = text.split(regex);
      return (
          <>
              {parts.map((part, i) => 
                  regex.test(part) ? <span key={i} className="bg-yellow-300 text-black px-0.5 rounded-[1px]">{part}</span> : part
              )}
          </>
      );
  };

  return (
    <div className="p-2 md:p-4 h-full flex flex-col space-y-4 pb-24">
      {/* Header */}
      <div className="bg-white dark:bg-slate-800 p-4 rounded-xl shadow-card border border-slate-200/60 dark:border-slate-700 flex flex-col md:flex-row justify-between items-center gap-4 sticky top-0 z-20">
        <div className="flex items-center gap-2 w-full md:w-auto">
          <div className="bg-blue-50 dark:bg-blue-900/30 p-2 rounded-lg text-blue-600 dark:text-blue-400">
            <Users size={24} />
          </div>
          <div>
            <h2 className="text-lg font-bold text-slate-800 dark:text-slate-100">거래처 관리</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">총 {suppliers.length}개 업체 등록됨</p>
          </div>
        </div>
        
        <div className="flex w-full md:w-auto gap-2">
          <div className="relative flex-1 md:w-64">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400 dark:text-slate-500" size={18} />
            <input
              type="text"
              placeholder="거래처명, 담당자 검색..."
              className="w-full pl-10 pr-4 py-2.5 rounded-lg border border-slate-200 dark:border-slate-600 bg-slate-50 dark:bg-slate-700 dark:text-slate-100 focus:bg-white dark:focus:bg-slate-600 focus:ring-2 focus:ring-blue-500 outline-none transition-all shadow-sm placeholder:text-slate-400 dark:placeholder:text-slate-500"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>

          <div className="flex items-center bg-slate-100 dark:bg-slate-700 rounded-lg p-1 border border-slate-200 dark:border-slate-600 shrink-0">
                <button onClick={() => setViewMode('table')} className={`p-1.5 rounded-md transition-all ${viewMode === 'table' ? 'bg-white dark:bg-slate-600 text-blue-600 dark:text-blue-400 shadow-sm' : 'text-slate-400 hover:text-slate-600 dark:hover:text-slate-300'}`} title="리스트 뷰"><List size={18} /></button>
                <button onClick={() => setViewMode('grid')} className={`p-1.5 rounded-md transition-all ${viewMode === 'grid' ? 'bg-white dark:bg-slate-600 text-blue-600 dark:text-blue-400 shadow-sm' : 'text-slate-400 hover:text-slate-600 dark:hover:text-slate-300'}`} title="그리드 뷰"><LayoutGrid size={18} /></button>
          </div>

          <button 
            onClick={handleAddNew}
            className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 flex items-center gap-2 shadow-md shadow-blue-600/20 whitespace-nowrap transition-all hover:scale-105 active:scale-95"
          >
            <Plus size={18} />
            <span className="hidden md:inline font-medium">등록</span>
          </button>
        </div>
      </div>

      {/* Content */}
      <div className="flex-1">
        {filteredSuppliers.length === 0 ? (
          <div className="h-96 flex flex-col items-center justify-center text-slate-400 dark:text-slate-500 bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 border-dashed m-1">
            <div className="bg-slate-50 dark:bg-slate-700 p-6 rounded-full mb-4">
                <Users size={48} className="opacity-20" />
            </div>
            <p className="text-lg font-medium text-slate-500 dark:text-slate-400">등록된 거래처가 없습니다</p>
            <p className="text-sm mb-6 dark:text-slate-500">새로운 공급업체를 등록하여 발주 관리를 시작하세요.</p>
            <button onClick={handleAddNew} className="text-blue-600 dark:text-blue-400 hover:underline font-medium">
              새 거래처 등록하기
            </button>
          </div>
        ) : (
          <>
            {viewMode === 'grid' ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 pb-20">
                    {filteredSuppliers.map(supplier => (
                    <div key={supplier.id} className="bg-white dark:bg-slate-800 p-5 rounded-xl shadow-sm border border-slate-100 dark:border-slate-700 hover:shadow-md hover:border-blue-100 dark:hover:border-blue-800 transition-all group flex flex-col cursor-pointer" onClick={(e) => handleEdit(e, supplier)}>
                        <div className="flex justify-between items-start mb-4">
                        <div className="flex items-start gap-3">
                            <div className="bg-slate-50 dark:bg-slate-700 p-2.5 rounded-lg text-slate-600 dark:text-slate-400">
                                <Building2 size={20} />
                            </div>
                            <div>
                                <h3 className="font-bold text-lg text-slate-800 dark:text-slate-100 leading-tight"><HighlightText text={supplier.name} term={searchTerm} /></h3>
                                <p className="text-xs text-slate-400 dark:text-slate-500 font-mono mt-1 flex items-center gap-1">
                                    <FileText size={10} />
                                    {supplier.registrationNumber || '사업자번호 미등록'}
                                </p>
                            </div>
                        </div>
                        <div className="flex gap-1">
                            <button
                            onClick={(e) => handleDeleteClick(e, supplier.id)}
                            className="p-2 text-slate-300 dark:text-slate-600 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-900/30 rounded-lg transition-colors"
                            title="삭제"
                            >
                            <Trash2 size={16} />
                            </button>
                        </div>
                        </div>

                        <div className="space-y-3 text-sm text-slate-600 dark:text-slate-300 flex-1 bg-slate-50/50 dark:bg-slate-700/50 p-4 rounded-lg border border-slate-50 dark:border-slate-600">
                        <div className="flex items-center gap-3">
                            <User size={14} className="text-slate-400 dark:text-slate-500 shrink-0" />
                            <span className="font-medium text-slate-900 dark:text-slate-100"><HighlightText text={supplier.contactPerson || '-'} term={searchTerm} /></span>
                        </div>
                        <div className="flex items-center gap-3">
                            <Phone size={14} className="text-slate-400 dark:text-slate-500 shrink-0" />
                            <span>{supplier.phone || '-'}</span>
                        </div>
                        <div className="flex items-center gap-3">
                            <Mail size={14} className="text-slate-400 dark:text-slate-500 shrink-0" />
                            <span className="truncate text-blue-500 dark:text-blue-400 underline decoration-blue-200 dark:decoration-blue-700 underline-offset-2">{supplier.email || '-'}</span>
                        </div>
                        <div className="flex items-start gap-3">
                            <MapPin size={14} className="text-slate-400 dark:text-slate-500 shrink-0 mt-0.5" />
                            <span className="line-clamp-2 text-xs leading-relaxed">{supplier.address || '-'}</span>
                        </div>
                        </div>
                    </div>
                    ))}
                </div>
            ) : (
                // Table View
                <div className="bg-white dark:bg-slate-800 rounded-xl shadow-card border border-slate-200/60 dark:border-slate-700 overflow-hidden">
                    <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse">
                            <thead className="bg-slate-50/80 dark:bg-slate-700/80 backdrop-blur sticky top-0 z-30 border-b-2 border-slate-300 dark:border-slate-600">
                                <tr>
                                    <th className="p-4 text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider w-1/4 border-r border-slate-200 dark:border-slate-600">거래처명 / 사업자번호</th>
                                    <th className="p-4 text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider w-1/5 border-r border-slate-200 dark:border-slate-600">담당자</th>
                                    <th className="p-4 text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider w-1/5 border-r border-slate-200 dark:border-slate-600">연락처</th>
                                    <th className="p-4 text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider w-1/4 border-r border-slate-200 dark:border-slate-600">이메일 / 주소</th>
                                    <th className="p-4 text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider text-center w-24">관리</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-200 dark:divide-slate-700">
                                {filteredSuppliers.map(supplier => (
                                    <tr key={supplier.id} className="hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors group cursor-pointer bg-white dark:bg-slate-800" onClick={(e) => handleEdit(e, supplier)}>
                                        <td className="p-4 align-top border-r border-slate-100 dark:border-slate-700">
                                            <div className="font-bold text-slate-800 dark:text-slate-100"><HighlightText text={supplier.name} term={searchTerm} /></div>
                                            <div className="text-xs text-slate-400 dark:text-slate-500 font-mono mt-0.5">{supplier.registrationNumber}</div>
                                        </td>
                                        <td className="p-4 align-top border-r border-slate-100 dark:border-slate-700">
                                            <div className="flex items-center gap-2">
                                                <User size={14} className="text-slate-400 dark:text-slate-500" />
                                                <span className="text-sm font-medium text-slate-700 dark:text-slate-200"><HighlightText text={supplier.contactPerson || '-'} term={searchTerm} /></span>
                                            </div>
                                        </td>
                                        <td className="p-4 align-top border-r border-slate-100 dark:border-slate-700">
                                            <div className="flex items-center gap-2">
                                                <Phone size={14} className="text-slate-400 dark:text-slate-500" />
                                                <span className="text-sm text-slate-600 dark:text-slate-300 font-mono">{supplier.phone || '-'}</span>
                                            </div>
                                        </td>
                                        <td className="p-4 align-top border-r border-slate-100 dark:border-slate-700">
                                            <div className="flex flex-col gap-1">
                                                {supplier.email && (
                                                    <div className="flex items-center gap-2 text-xs text-blue-600 dark:text-blue-400">
                                                        <Mail size={12} />
                                                        {supplier.email}
                                                    </div>
                                                )}
                                                {supplier.address && (
                                                    <div className="flex items-start gap-2 text-xs text-slate-500 dark:text-slate-400">
                                                        <MapPin size={12} className="mt-0.5 shrink-0" />
                                                        {supplier.address}
                                                    </div>
                                                )}
                                            </div>
                                        </td>
                                        <td className="p-4 align-top text-center">
                                            <button
                                                onClick={(e) => handleDeleteClick(e, supplier.id)}
                                                className="p-2 text-slate-300 dark:text-slate-600 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-900/30 rounded-lg transition-colors"
                                                title="삭제"
                                            >
                                                <Trash2 size={16} />
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}
          </>
        )}
      </div>

      {/* Add/Edit Modal */}
      {isEditing && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4 backdrop-blur-sm animate-fade-in">
          <div className="bg-white dark:bg-slate-800 rounded-2xl w-full max-w-lg shadow-2xl animate-scale-in overflow-hidden flex flex-col max-h-[90vh]">
            {/* Header */}
            <div className="p-5 border-b border-slate-100 dark:border-slate-700 flex justify-between items-center bg-slate-50 dark:bg-slate-700 shrink-0">
              <h2 className="text-lg font-bold text-slate-800 dark:text-slate-100 flex items-center gap-2">
                {editingId ? <Edit2 size={20} className="text-blue-600 dark:text-blue-400" /> : <Plus size={20} className="text-blue-600 dark:text-blue-400" />}
                {editingId ? '거래처 정보 수정' : '새 거래처 등록'}
              </h2>
              <button onClick={() => setIsEditing(false)} className="p-2 hover:bg-slate-200 dark:hover:bg-slate-600 rounded-full transition-colors text-slate-500 dark:text-slate-400">
                <X size={20} />
              </button>
            </div>
            
            {/* Scrollable Content */}
            <div className="p-6 overflow-y-auto">
              <form id="supplier-form" onSubmit={(e) => { e.preventDefault(); handleSubmit(); }} className="space-y-5">

                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1.5 flex items-center gap-1">
                    거래처명 <span className="text-red-500">*</span>
                  </label>
                  <div className="relative">
                    <Building2 className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400 dark:text-slate-500" size={18} />
                    <input
                      required
                      type="text"
                      value={formData.name}
                      onChange={e => setFormData({...formData, name: e.target.value})}
                      className="w-full pl-10 pr-4 py-2.5 border border-slate-300 dark:border-slate-600 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none transition-shadow bg-white dark:bg-slate-700 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500"
                      placeholder="예: (주)파이프마스터"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                    <div>
                        <label className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1.5">사업자번호</label>
                        <input
                            type="text"
                            value={formData.registrationNumber}
                            onChange={e => setFormData({...formData, registrationNumber: e.target.value})}
                            className="w-full px-3 py-2.5 border border-slate-300 dark:border-slate-600 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none bg-white dark:bg-slate-700 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500"
                            placeholder="000-00-00000"
                        />
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1.5">담당자명</label>
                         <div className="relative">
                            <User className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400 dark:text-slate-500" size={18} />
                            <input
                                type="text"
                                value={formData.contactPerson}
                                onChange={e => setFormData({...formData, contactPerson: e.target.value})}
                                className="w-full pl-10 pr-4 py-2.5 border border-slate-300 dark:border-slate-600 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none bg-white dark:bg-slate-700 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500"
                                placeholder="홍길동 대리"
                            />
                        </div>
                    </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                    <div>
                        <label className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1.5">전화번호</label>
                        <div className="relative">
                            <Phone className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400 dark:text-slate-500" size={18} />
                            <input
                                type="tel"
                                value={formData.phone}
                                onChange={e => setFormData({...formData, phone: e.target.value})}
                                className="w-full pl-10 pr-4 py-2.5 border border-slate-300 dark:border-slate-600 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none bg-white dark:bg-slate-700 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500"
                                placeholder="010-0000-0000"
                            />
                        </div>
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1.5">이메일</label>
                        <div className="relative">
                            <Mail className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400 dark:text-slate-500" size={18} />
                            <input
                                type="email"
                                value={formData.email}
                                onChange={e => setFormData({...formData, email: e.target.value})}
                                className="w-full pl-10 pr-4 py-2.5 border border-slate-300 dark:border-slate-600 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none bg-white dark:bg-slate-700 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500"
                                placeholder="mail@company.com"
                            />
                        </div>
                    </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1.5">주소</label>
                  <div className="relative">
                    <MapPin className="absolute left-3 top-3 text-slate-400 dark:text-slate-500" size={18} />
                    <textarea
                      value={formData.address}
                      onChange={e => setFormData({...formData, address: e.target.value})}
                      className="w-full pl-10 pr-4 py-2.5 border border-slate-300 dark:border-slate-600 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none resize-none h-24 bg-white dark:bg-slate-700 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500"
                      placeholder="상세 주소를 입력하세요"
                    />
                  </div>
                </div>
              </form>
            </div>

            {/* Footer */}
            <div className="p-5 border-t border-slate-100 dark:border-slate-700 flex justify-end gap-3 bg-slate-50 dark:bg-slate-700 shrink-0">
                <button
                  type="button"
                  onClick={() => setIsEditing(false)}
                  className="px-5 py-2.5 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-600 rounded-lg font-medium transition-colors text-sm"
                >
                  취소
                </button>
                <button
                  onClick={handleSubmit}
                  className="bg-blue-600 text-white px-6 py-2.5 rounded-lg hover:bg-blue-700 font-medium shadow-md flex items-center gap-2 transition-colors text-sm"
                >
                  <Save size={18} />
                  {editingId ? '변경사항 저장' : '거래처 등록'}
                </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      <ConfirmationModal
        isOpen={deleteModalOpen}
        onClose={() => setDeleteModalOpen(false)}
        onConfirm={confirmDelete}
        title="거래처 삭제"
        message="정말 이 거래처를 삭제하시겠습니까? 거래처 정보가 휴지통으로 이동합니다."
        confirmText="삭제하기"
        cancelText="취소"
      />
    </div>
  );
};

export default SupplierManagement;
