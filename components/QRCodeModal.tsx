
import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import QRCode from 'react-qr-code';
import { Material } from '../types';
import { X, Printer, PackagePlus, RotateCcw } from 'lucide-react';
import { useEscapeKey } from '../hooks/useEscapeKey';

interface QRCodeModalProps {
  isOpen: boolean;
  onClose: () => void;
  material: Material | null;
}

const QRCodeModal: React.FC<QRCodeModalProps> = ({ isOpen, onClose, material }) => {
  const [quantity, setQuantity] = useState<string>('');

  // ESC 키로 모달 닫기
  useEscapeKey(isOpen, onClose);

  useEffect(() => {
      if (isOpen) {
          setQuantity('');
      }
  }, [isOpen, material?.id]);

  if (!isOpen || !material) return null;

  // Determine QR Value: Plain ID or JSON with Quantity
  const hasQuantity = quantity !== '' && parseInt(quantity) > 0;
  const qrValue = hasQuantity 
      ? JSON.stringify({ id: material.id, qty: parseInt(quantity) })
      : material.id;

  const handlePrint = () => {
    window.print();
  };

  // Content Component for Reuse
  const QRContent = ({ isPrint = false }) => (
    <div className={`flex flex-col items-center justify-center bg-white ${isPrint ? 'p-2 w-full h-full' : 'p-8'}`}>
        <div className={`text-center ${isPrint ? 'mb-1' : 'mb-4'}`}>
            <h3 className={`${isPrint ? 'text-lg' : 'text-xl'} font-bold text-slate-900 leading-tight`}>{material.name}</h3>
            <p className={`${isPrint ? 'text-sm' : 'text-lg'} text-slate-500 font-mono`}>{material.spec}</p>
        </div>

        <div className={`bg-white border-4 border-slate-900 rounded-xl relative ${isPrint ? 'p-1 mb-1 border-2' : 'p-4 mb-4'}`}>
            <QRCode 
                value={qrValue} 
                size={isPrint ? 140 : 180} 
                style={{ height: "auto", maxWidth: "100%", width: "100%" }}
                viewBox={`0 0 256 256`}
            />
            {hasQuantity && (
                <div className="absolute -bottom-3 -right-3 bg-blue-600 text-white text-xs font-bold px-2 py-1 rounded-lg shadow-md border-2 border-white print:border-black print:text-black print:bg-white print:text-[10px] print:px-1 print:py-0 print:-bottom-2 print:-right-2">
                    x{quantity}
                </div>
            )}
        </div>
        
        <div className="text-center space-y-0.5">
            {!isPrint && <p className="text-xs text-slate-400 uppercase tracking-widest">Material ID</p>}
            <p className={`${isPrint ? 'text-[10px]' : 'text-sm'} font-mono bg-slate-100 px-2 py-0.5 rounded text-slate-600 break-all border print:border-slate-300`}>{material.id}</p>
        </div>

        {hasQuantity && !isPrint && (
                <p className="mt-2 text-sm text-blue-600 font-medium">
                스캔 시 수량 {quantity}{material.unit} 자동 입력됨
                </p>
        )}
        
        {!isPrint && (
            <div className="mt-8 text-xs text-slate-400 text-center">
                자재관리 앱 Inventory Label
            </div>
        )}
    </div>
  );

  return (
    <>
      {/* 1. On-Screen Modal */}
      <div className="fixed inset-0 bg-black/50 z-70 flex items-center justify-center p-4 backdrop-blur-sm print:hidden">
        <div className="bg-white rounded-2xl w-full max-w-sm shadow-2xl overflow-hidden animate-scale-in relative flex flex-col max-h-[90vh]">
            {/* Header */}
            <div className="p-4 border-b border-slate-200/60 flex justify-between items-center bg-slate-50 shrink-0">
            <h2 className="text-lg font-bold text-slate-800">자재 QR 코드</h2>
            <button onClick={onClose} className="p-2 hover:bg-slate-200 rounded-full transition-colors">
                <X size={20} className="text-slate-500" />
            </button>
            </div>

            {/* Content */}
            <div className="overflow-y-auto flex-1">
                <QRContent />

                {/* Settings Area */}
                <div className="px-6 pb-6">
                    <div className="bg-slate-50 p-4 rounded-xl border border-slate-200/60">
                        <label className="block text-sm font-medium text-slate-700 mb-2 flex items-center gap-2">
                            <PackagePlus size={16} className="text-blue-500"/>
                            고정 수량 설정 (선택사항)
                        </label>
                        <div className="flex gap-2">
                            <input 
                                type="number" 
                                placeholder="예: 50 (박스 단위 등)" 
                                value={quantity}
                                onChange={(e) => setQuantity(e.target.value)}
                                className="flex-1 border border-slate-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 outline-none"
                            />
                            {quantity && (
                                <button 
                                    onClick={() => setQuantity('')}
                                    className="px-3 py-2 text-slate-500 hover:bg-slate-200 rounded-lg bg-white border border-slate-200/60"
                                    title="수량 초기화"
                                >
                                    <RotateCcw size={16} />
                                </button>
                            )}
                        </div>
                        <p className="text-xs text-slate-400 mt-2">
                            수량을 설정하면 스캔 시 해당 수량이 자동으로 입력되어 입출고 처리가 빨라집니다.
                        </p>
                    </div>
                </div>
            </div>

            {/* Footer Actions */}
            <div className="p-4 border-t border-slate-200/60 bg-slate-50 flex gap-2 shrink-0">
            <button 
                onClick={handlePrint}
                className="flex-1 bg-slate-800 text-white py-2.5 rounded-lg hover:bg-slate-900 font-medium transition-colors flex items-center justify-center gap-2 shadow-sm"
            >
                <Printer size={18} />
                라벨 인쇄
            </button>
            </div>
        </div>
      </div>

      {/* 2. Print-Only Portal */}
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
                            margin: 0; /* Minimal margins for label printing */
                        }
                        html, body {
                            height: 100%;
                            overflow: visible !important;
                            margin: 0 !important;
                            padding: 0 !important;
                        }
                        /* Hide everything in body */
                        body > *:not(.print-portal) {
                            display: none !important;
                        }
                        /* Force show the print portal */
                        .print-portal {
                            display: flex !important;
                            position: absolute !important;
                            top: 0;
                            left: 0;
                            width: 100%;
                            height: 100%;
                            z-index: 99999 !important;
                            background: white !important;
                            align-items: center !important;
                            justify-content: center !important;
                        }
                        .print-portal * {
                            visibility: visible !important;
                            color: black !important;
                        }
                    }
                `}
            </style>
            <QRContent isPrint={true} />
        </div>,
        document.body
      )}
    </>
  );
};

export default QRCodeModal;
