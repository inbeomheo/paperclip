
import React, { useState, useEffect, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { Material, Transaction, TransactionType, Supplier } from '../types';
import { X, Printer, Edit2, Check, Trash2, AlertTriangle } from 'lucide-react';
import { useEscapeKey } from '../hooks/useEscapeKey';

interface TransactionReceiptModalProps {
  isOpen: boolean;
  onClose: () => void;
  transaction: Transaction | null;
  materials: Material[];
  suppliers: Supplier[];
  onDelete?: (id: string) => void;
}

interface CompanyDetails {
  regNum: string;
  name: string;
  owner: string;
  address: string;
  bizType: string; // 업태
  bizClass: string; // 종목
  phone: string;
}

const MY_COMPANY_STORAGE_KEY = 'pipeMaster_myCompanyInfo';

const DEFAULT_MY_COMPANY: CompanyDetails = {
  name: "자재관리 (본사)",
  regNum: "123-45-67890",
  owner: "홍길동",
  address: "서울시 강남구 테헤란로 123",
  bizType: "도소매",
  bizClass: "건설자재",
  phone: "02-1234-5678"
};

// Natural Sort for Specs (e.g. 25A < 100A)
const naturalSort = new Intl.Collator('ko', { numeric: true, sensitivity: 'base' }).compare;

const EditableCell = ({ 
  value, 
  onChange, 
  isEditing, 
  className = "",
  placeholder = ""
}: { 
  value: string, 
  onChange: (val: string) => void, 
  isEditing: boolean, 
  className?: string,
  placeholder?: string
}) => {
    if (isEditing) {
        return (
            <input 
                type="text" 
                value={value}
                onChange={(e) => onChange(e.target.value)}
                className={`w-full h-full bg-blue-50 px-1 outline-none text-center text-blue-900 ${className}`}
                placeholder={placeholder}
            />
        );
    }
    return <span className={`block w-full truncate px-1 ${className}`}>{value || '-'}</span>;
};

const ReceiptContent = ({ 
    transaction, 
    materials, 
    suppliers, 
    myCompany, 
    isEditingCompany, 
    setMyCompany, 
    setIsEditingCompany, 
    saveCompanyInfo,
    isPrintView = false
}: {
    transaction: Transaction, 
    materials: Material[], 
    suppliers: Supplier[],
    myCompany: CompanyDetails,
    isEditingCompany: boolean,
    setMyCompany: React.Dispatch<React.SetStateAction<CompanyDetails>>,
    setIsEditingCompany: React.Dispatch<React.SetStateAction<boolean>>,
    saveCompanyInfo: () => void,
    isPrintView?: boolean
}) => {
    const supplier = suppliers.find(s => s.id === transaction.supplierId);
  
    const getMaterialName = (id: string) => {
        const m = materials.find(mat => mat.id === id);
        return m ? m.name : id;
    };

    const getMaterialSpec = (id: string) => {
        const m = materials.find(mat => mat.id === id);
        return m ? m.spec : '';
    };

    const getMaterialUnit = (id: string) => {
        const m = materials.find(mat => mat.id === id);
        return m ? m.unit : '';
    };

    // Sort items for display: Category -> Name -> Spec (Natural)
    const sortedItems = useMemo(() => {
        return [...transaction.items].sort((a, b) => {
            const matA = materials.find(m => m.id === a.materialId);
            const matB = materials.find(m => m.id === b.materialId);
            if (!matA || !matB) return 0;
            
            const catDiff = matA.category.localeCompare(matB.category);
            if (catDiff !== 0) return catDiff;
            
            const nameDiff = matA.name.localeCompare(matB.name);
            if (nameDiff !== 0) return nameDiff;
            
            return naturalSort(matA.spec || '', matB.spec || '');
        });
    }, [transaction.items, materials]);

    const date = new Date(transaction.date);
    const dateStr = date.toLocaleDateString('ko-KR', { year: 'numeric', month: 'long', day: 'numeric' });
    
    // Determine Document Type
    const isOrder = transaction.type === TransactionType.ORDER;
    const title = isOrder ? "발 주 서" : "거 래 명 세 서";
    const subTitle = isOrder ? "(공급자 제출용)" : "(공급받는자 보관용)";
    const footerText = isOrder ? "위와 같이 발주합니다." : "위와 같이 정히 영수(청구)함.";

    // Determine who is Supplier vs Receiver based on transaction type
    const isExternalSupplier = transaction.type === TransactionType.INBOUND || transaction.type === TransactionType.ORDER;

    const provider = isExternalSupplier ? {
        regNum: supplier?.registrationNumber || '',
        name: supplier?.name || '',
        owner: supplier?.contactPerson || '',
        address: supplier?.address || '',
        bizType: '', 
        bizClass: '',
        phone: supplier?.phone || ''
    } : myCompany;

    const receiver = isExternalSupplier ? myCompany : {
        regNum: '',
        name: transaction.projectName || transaction.targetLocation || '현장 불출',
        owner: '',
        address: transaction.targetLocation || '',
        bizType: '',
        bizClass: '',
        phone: ''
    };

    const totalQty = transaction.items.reduce((acc, item) => acc + item.quantity, 0);

    return (
        <div className={`bg-white text-black font-sans leading-tight ${isPrintView ? 'w-[210mm] min-h-[140mm] mx-auto p-[10mm]' : 'p-6 max-w-3xl mx-auto'}`}>
            
            {/* Header Title */}
            <div className="flex justify-between items-end mb-1 border-b-2 border-black pb-1 relative">
                <div className="w-1/3 text-xs">
                    일련번호 : <span className="font-mono">{transaction.id.slice(-8).toUpperCase()}</span>
                </div>
                <h1 className="w-1/3 text-center text-3xl font-black tracking-[0.3em] underline decoration-2 underline-offset-4">{title}</h1>
                <div className="w-1/3 text-right text-sm font-bold">
                    {subTitle}
                </div>
                
                {!isPrintView && !isExternalSupplier && !isOrder && (
                    <div className="absolute top-0 right-0">
                        <button 
                            onClick={() => isEditingCompany ? saveCompanyInfo() : setIsEditingCompany(true)}
                            className="flex items-center gap-1 px-2 py-1 text-xs bg-slate-100 hover:bg-blue-100 text-slate-600 rounded border border-slate-300 print:hidden"
                        >
                            {isEditingCompany ? <Check size={12}/> : <Edit2 size={12}/>}
                            {isEditingCompany ? '저장' : '내 정보 수정'}
                        </button>
                    </div>
                )}
                {/* For Orders, allow editing my info (Receiver) */}
                {!isPrintView && isOrder && (
                    <div className="absolute top-0 right-0">
                        <button 
                            onClick={() => isEditingCompany ? saveCompanyInfo() : setIsEditingCompany(true)}
                            className="flex items-center gap-1 px-2 py-1 text-xs bg-slate-100 hover:bg-blue-100 text-slate-600 rounded border border-slate-300 print:hidden"
                        >
                            {isEditingCompany ? <Check size={12}/> : <Edit2 size={12}/>}
                            {isEditingCompany ? '저장' : '내 정보 수정'}
                        </button>
                    </div>
                )}
            </div>

            {/* Date */}
            <div className="text-center text-sm font-bold mb-2">
                {dateStr}
                {isOrder && transaction.expectedDate && (
                    <span className="ml-3 font-medium text-slate-700">
                        (납기요청: {new Date(transaction.expectedDate).toLocaleDateString()})
                    </span>
                )}
            </div>

            {/* Provider / Receiver Grid */}
            <div className="flex border-2 border-black mb-4">
                {/* Left: Provider (공급자) */}
                <div className="w-1/2 border-r border-black">
                    <div className="text-center bg-slate-100 border-b border-black py-1 text-sm font-bold print:bg-slate-100/30">
                        공 급 자
                    </div>
                    <div className="flex text-xs h-[100px]">
                        <div className="w-6 bg-slate-100 border-r border-slate-400 flex items-center justify-center text-center leading-none py-2 font-bold print:bg-slate-100/30">
                            등록<br/>번호
                        </div>
                        <div className="flex-1">
                            <div className="h-1/4 flex border-b border-slate-400">
                                <div className="flex-1 flex items-center justify-center font-bold text-sm tracking-widest">
                                    {isExternalSupplier ? provider.regNum : 
                                        <EditableCell value={myCompany.regNum} onChange={v => setMyCompany(p=>({...p, regNum:v}))} isEditing={isEditingCompany} />
                                    }
                                </div>
                            </div>
                            <div className="h-1/4 flex border-b border-slate-400">
                                <div className="w-10 bg-slate-100 border-r border-slate-400 flex items-center justify-center font-bold print:bg-slate-100/30">상호</div>
                                <div className="flex-1 flex items-center px-2 font-bold">
                                    {isExternalSupplier ? provider.name : 
                                        <EditableCell value={myCompany.name} onChange={v => setMyCompany(p=>({...p, name:v}))} isEditing={isEditingCompany} />
                                    }
                                </div>
                                <div className="w-10 bg-slate-100 border-l border-r border-slate-400 flex items-center justify-center font-bold print:bg-slate-100/30">성명</div>
                                <div className="w-20 flex items-center justify-center relative">
                                    {isExternalSupplier ? provider.owner : 
                                        <EditableCell value={myCompany.owner} onChange={v => setMyCompany(p=>({...p, owner:v}))} isEditing={isEditingCompany} className="text-center"/>
                                    }
                                    <span className="absolute right-1 top-1/2 -translate-y-1/2 opacity-30 select-none text-[8px]">(인)</span>
                                </div>
                            </div>
                            <div className="h-1/4 flex border-b border-slate-400">
                                <div className="w-10 bg-slate-100 border-r border-slate-400 flex items-center justify-center font-bold print:bg-slate-100/30">주소</div>
                                <div className="flex-1 flex items-center px-2 truncate">
                                    {isExternalSupplier ? provider.address : 
                                        <EditableCell value={myCompany.address} onChange={v => setMyCompany(p=>({...p, address:v}))} isEditing={isEditingCompany} />
                                    }
                                </div>
                            </div>
                            <div className="h-1/4 flex">
                                <div className="w-10 bg-slate-100 border-r border-slate-400 flex items-center justify-center font-bold print:bg-slate-100/30">업태</div>
                                <div className="flex-1 flex items-center justify-center border-r border-slate-400 px-1">
                                    {isExternalSupplier ? provider.bizType : 
                                        <EditableCell value={myCompany.bizType} onChange={v => setMyCompany(p=>({...p, bizType:v}))} isEditing={isEditingCompany} className="text-center"/>
                                    }
                                </div>
                                <div className="w-10 bg-slate-100 border-r border-slate-400 flex items-center justify-center font-bold print:bg-slate-100/30">종목</div>
                                <div className="flex-1 flex items-center justify-center px-1">
                                    {isExternalSupplier ? provider.bizClass : 
                                        <EditableCell value={myCompany.bizClass} onChange={v => setMyCompany(p=>({...p, bizClass:v}))} isEditing={isEditingCompany} className="text-center"/>
                                    }
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Right: Receiver (공급받는자) */}
                <div className="w-1/2">
                    <div className="text-center bg-slate-100 border-b border-black py-1 text-sm font-bold print:bg-slate-100/30">
                        공급받는자 {isOrder && "(발주처)"}
                    </div>
                    <div className="flex text-xs h-[100px]">
                        <div className="w-6 bg-slate-100 border-r border-slate-400 flex items-center justify-center text-center leading-none py-2 font-bold print:bg-slate-100/30">
                            등록<br/>번호
                        </div>
                        <div className="flex-1">
                            <div className="h-1/4 flex border-b border-slate-400">
                                <div className="flex-1 flex items-center justify-center font-bold text-sm tracking-widest">
                                    {!isExternalSupplier ? receiver.regNum : 
                                        <EditableCell value={myCompany.regNum} onChange={v => setMyCompany(p=>({...p, regNum:v}))} isEditing={isEditingCompany} />
                                    }
                                </div>
                            </div>
                            <div className="h-1/4 flex border-b border-slate-400">
                                <div className="w-10 bg-slate-100 border-r border-slate-400 flex items-center justify-center font-bold print:bg-slate-100/30">상호</div>
                                <div className="flex-1 flex items-center px-2 font-bold">
                                    {!isExternalSupplier ? receiver.name : 
                                        <EditableCell value={myCompany.name} onChange={v => setMyCompany(p=>({...p, name:v}))} isEditing={isEditingCompany} />
                                    }
                                </div>
                                <div className="w-10 bg-slate-100 border-l border-r border-slate-400 flex items-center justify-center font-bold print:bg-slate-100/30">성명</div>
                                <div className="w-20 flex items-center justify-center relative">
                                    {!isExternalSupplier ? receiver.owner : 
                                        <EditableCell value={myCompany.owner} onChange={v => setMyCompany(p=>({...p, owner:v}))} isEditing={isEditingCompany} className="text-center"/>
                                    }
                                    <span className="absolute right-1 top-1/2 -translate-y-1/2 opacity-30 select-none text-[8px]">(인)</span>
                                </div>
                            </div>
                            <div className="h-1/4 flex border-b border-slate-400">
                                <div className="w-10 bg-slate-100 border-r border-slate-400 flex items-center justify-center font-bold print:bg-slate-100/30">주소</div>
                                <div className="flex-1 flex items-center px-2 truncate">
                                    {!isExternalSupplier ? receiver.address : 
                                        <EditableCell value={myCompany.address} onChange={v => setMyCompany(p=>({...p, address:v}))} isEditing={isEditingCompany} />
                                    }
                                </div>
                            </div>
                            <div className="h-1/4 flex">
                                <div className="w-10 bg-slate-100 border-r border-slate-400 flex items-center justify-center font-bold print:bg-slate-100/30">업태</div>
                                <div className="flex-1 flex items-center justify-center border-r border-slate-400 px-1">
                                    {!isExternalSupplier ? receiver.bizType : 
                                        <EditableCell value={myCompany.bizType} onChange={v => setMyCompany(p=>({...p, bizType:v}))} isEditing={isEditingCompany} className="text-center"/>
                                    }
                                </div>
                                <div className="w-10 bg-slate-100 border-r border-slate-400 flex items-center justify-center font-bold print:bg-slate-100/30">종목</div>
                                <div className="flex-1 flex items-center justify-center px-1">
                                    {!isExternalSupplier ? receiver.bizClass : 
                                        <EditableCell value={myCompany.bizClass} onChange={v => setMyCompany(p=>({...p, bizClass:v}))} isEditing={isEditingCompany} className="text-center"/>
                                    }
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* Items Table */}
            <div className="border-2 border-black mb-2">
                <table className="w-full text-xs border-collapse">
                    <thead>
                        <tr className="bg-slate-100 border-b border-black text-center h-8 print:bg-slate-100/30">
                            <th className="border-r border-black w-10">No</th>
                            <th className="border-r border-black">품목명</th>
                            <th className="border-r border-black w-20">규격</th>
                            <th className="border-r border-black w-12">단위</th>
                            <th className="border-r border-black w-16">수량</th>
                            <th className="border-r border-black w-20">단가</th>
                            <th className="border-r border-black w-24">공급가액</th>
                            <th className="w-20">비고</th>
                        </tr>
                    </thead>
                    <tbody>
                        {sortedItems.map((item, idx) => (
                            <tr key={idx} className="border-b border-slate-400 h-8">
                                <td className="border-r border-slate-400 text-center">{idx + 1}</td>
                                <td className="border-r border-slate-400 px-2 font-medium">{getMaterialName(item.materialId)}</td>
                                <td className="border-r border-slate-400 text-center px-1 truncate">{getMaterialSpec(item.materialId)}</td>
                                <td className="border-r border-slate-400 text-center">{getMaterialUnit(item.materialId)}</td>
                                <td className="border-r border-slate-400 text-right px-2 font-bold">{item.quantity}</td>
                                <td className="border-r border-slate-400 text-right px-2"></td>
                                <td className="border-r border-slate-400 text-right px-2"></td>
                                <td className="px-2 truncate">{item.fromLocation || ''}</td>
                            </tr>
                        ))}
                        
                        {/* Fill Empty Rows (Target 12 rows total) */}
                        {Array.from({ length: Math.max(0, 12 - transaction.items.length) }).map((_, idx) => (
                            <tr key={`empty-${idx}`} className="border-b border-slate-400 h-8">
                                <td className="border-r border-slate-400"></td>
                                <td className="border-r border-slate-400"></td>
                                <td className="border-r border-slate-400"></td>
                                <td className="border-r border-slate-400"></td>
                                <td className="border-r border-slate-400"></td>
                                <td className="border-r border-slate-400"></td>
                                <td className="border-r border-slate-400"></td>
                                <td></td>
                            </tr>
                        ))}

                        {/* Total Row */}
                        <tr className="bg-slate-50 h-8 font-bold border-t border-black print:bg-slate-100/20">
                            <td colSpan={4} className="border-r border-slate-400 text-center">합 계</td>
                            <td className="border-r border-slate-400 text-right px-2">{totalQty}</td>
                            <td className="border-r border-slate-400"></td>
                            <td className="border-r border-slate-400"></td>
                            <td></td>
                        </tr>
                    </tbody>
                </table>
            </div>

            {/* Footer Text */}
            <div className="flex justify-between items-end mt-6 px-4">
                <div className="text-xs">
                    <p className="mb-1 font-bold">{footerText}</p>
                </div>
                <div className="flex gap-8 text-sm">
                    <div>
                        <span className="mr-2">{isOrder ? '발주자' : '인수자'} :</span>
                        <span className="inline-block w-24 border-b border-black"></span>
                        <span className="ml-1">(인)</span>
                    </div>
                </div>
            </div>
        </div>
    );
}

const TransactionReceiptModal: React.FC<TransactionReceiptModalProps> = ({ isOpen, onClose, transaction, materials, suppliers, onDelete }) => {
  const [myCompany, setMyCompany] = useState<CompanyDetails>(DEFAULT_MY_COMPANY);
  const [isEditingCompany, setIsEditingCompany] = useState(false);

  // ESC 키로 모달 닫기
  useEscapeKey(isOpen, onClose);

  useEffect(() => {
    const saved = localStorage.getItem(MY_COMPANY_STORAGE_KEY);
    if (saved) {
      try {
        setMyCompany(JSON.parse(saved));
      } catch (e) {
        setMyCompany(DEFAULT_MY_COMPANY);
      }
    }
  }, []);

  const saveCompanyInfo = () => {
    localStorage.setItem(MY_COMPANY_STORAGE_KEY, JSON.stringify(myCompany));
    setIsEditingCompany(false);
  };

  const handleDelete = () => {
      if (!onDelete || !transaction) return;

      // Negative Stock Validation Logic
      let warningMessage = '정말 이 기록을 삭제하시겠습니까?';
      if (transaction.type === TransactionType.INBOUND || transaction.type === TransactionType.RETURN) {
          const riskyItems: string[] = [];
          transaction.items.forEach(item => {
              const mat = materials.find(m => m.id === item.materialId);
              if (mat) {
                  const currentStock = mat.quantity;
                  const reducedStock = currentStock - item.quantity;
                  if (reducedStock < 0) {
                      riskyItems.push(`- ${mat.name} (${mat.spec})`);
                  }
              }
          });
          
          if (riskyItems.length > 0) {
              warningMessage = `⚠️ [재고 부족 경고]\n\n이 입고 기록을 삭제하면 재고가 마이너스가 됩니다.\n\n${riskyItems.join('\n')}\n\n그래도 삭제하시겠습니까?`;
          }
      }

      if (window.confirm(warningMessage)) {
          onDelete(transaction.id);
          onClose();
      }
  };

  if (!isOpen || !transaction) return null;

  const handlePrint = () => {
    window.print();
  };

  return (
    <>
        {/* 1. On-Screen Modal (Preview) */}
        <div className="fixed inset-0 bg-black/50 z-70 flex items-center justify-center p-4 backdrop-blur-sm print:hidden">
            <div className="bg-white rounded-2xl w-full max-w-4xl shadow-2xl flex flex-col max-h-[90vh]">
                {/* Header */}
                <div className="p-4 border-b border-slate-200/60 flex justify-between items-center bg-slate-50 shrink-0 rounded-t-2xl">
                    <h2 className="text-lg font-bold text-slate-800 flex items-center gap-2">
                        <Printer size={20} className="text-slate-500" />
                        {transaction.type === TransactionType.ORDER ? "발주서 (미리보기)" : "거래명세서 (미리보기)"}
                    </h2>
                    <button onClick={onClose} className="p-2 hover:bg-slate-200 rounded-full transition-colors">
                        <X size={20} className="text-slate-500" />
                    </button>
                </div>

                {/* Content */}
                <div className="flex-1 overflow-y-auto bg-slate-100 p-4">
                    <div className="shadow-lg">
                        <ReceiptContent 
                            transaction={transaction}
                            materials={materials}
                            suppliers={suppliers}
                            myCompany={myCompany}
                            isEditingCompany={isEditingCompany}
                            setMyCompany={setMyCompany}
                            setIsEditingCompany={setIsEditingCompany}
                            saveCompanyInfo={saveCompanyInfo}
                        />
                    </div>
                </div>

                {/* Footer */}
                <div className="p-5 border-t border-slate-200/60 flex justify-end gap-3 bg-slate-50 rounded-b-2xl shrink-0">
                    {onDelete && (
                        <button 
                            onClick={handleDelete}
                            className="mr-auto text-red-500 hover:bg-red-50 px-4 py-2 rounded-lg text-sm font-medium flex items-center gap-2"
                        >
                            <Trash2 size={16} /> 삭제
                        </button>
                    )}
                    <button onClick={onClose} className="px-5 py-2.5 text-slate-600 hover:bg-slate-200 rounded-lg font-medium transition-colors text-sm">
                        닫기
                    </button>
                    <button 
                        onClick={handlePrint}
                        className="bg-slate-800 text-white px-6 py-2.5 rounded-lg hover:bg-slate-900 font-medium shadow-md flex items-center gap-2 transition-colors text-sm"
                    >
                        <Printer size={18} />
                        인쇄하기
                    </button>
                </div>
            </div>
        </div>

        {/* 2. Print-Only Portal (Actual Print Layout) */}
        {createPortal(
            <div className="print-portal">
                <style type="text/css">
                    {`
                        @media screen {
                            .print-portal { display: none; }
                        }
                        @media print {
                            @page {
                                size: auto;
                                margin: 0;
                            }
                            html, body {
                                height: auto !important;
                                overflow: visible !important;
                                margin: 0 !important;
                                padding: 0 !important;
                                background: white !important;
                            }
                            /* Hide everything in body */
                            body > *:not(.print-portal) {
                                display: none !important;
                            }
                            /* Force show the print portal */
                            .print-portal {
                                display: block !important;
                                position: absolute !important;
                                top: 0 !important;
                                left: 0 !important;
                                width: 100% !important;
                                height: auto !important;
                                z-index: 99999 !important;
                                background: white !important;
                            }
                            * {
                                -webkit-print-color-adjust: exact !important;
                                print-color-adjust: exact !important;
                            }
                        }
                    `}
                </style>
                <ReceiptContent 
                    transaction={transaction}
                    materials={materials}
                    suppliers={suppliers}
                    myCompany={myCompany}
                    isEditingCompany={false}
                    setMyCompany={setMyCompany}
                    setIsEditingCompany={setIsEditingCompany}
                    saveCompanyInfo={saveCompanyInfo}
                    isPrintView={true}
                />
            </div>,
            document.body
        )}
    </>
  );
};

export default TransactionReceiptModal;
