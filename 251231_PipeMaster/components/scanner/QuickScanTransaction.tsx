import React, { useState, useRef, useEffect, useCallback } from 'react';
import { ScanLine, X, Package, ArrowUpRight, ArrowDownLeft, Camera, CameraOff, Keyboard } from 'lucide-react';
import { Material } from '../../types';
import { CARD } from '../../utils';

interface QuickScanProps {
  materials: Material[];
  onTransaction: (materialId: string, type: 'INBOUND' | 'OUTBOUND', quantity: number) => void;
  onClose: () => void;
}

type ScanStep = 'scanning' | 'found' | 'manual';

const QuickScanTransaction: React.FC<QuickScanProps> = ({ materials, onTransaction, onClose }) => {
  const [step, setStep] = useState<ScanStep>('scanning');
  const [matchedMaterial, setMatchedMaterial] = useState<Material | null>(null);
  const [quantity, setQuantity] = useState(1);
  const [txType, setTxType] = useState<'INBOUND' | 'OUTBOUND'>('INBOUND');
  const [manualSearch, setManualSearch] = useState('');
  const [cameraError, setCameraError] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');
  const scannerRef = useRef<HTMLDivElement>(null);
  const html5QrCodeRef = useRef<any>(null);

  // 스캐너 초기화
  useEffect(() => {
    let mounted = true;

    const initScanner = async () => {
      try {
        const { Html5Qrcode } = await import('html5-qrcode');
        if (!mounted || !scannerRef.current) return;

        const scanner = new Html5Qrcode('qr-reader');
        html5QrCodeRef.current = scanner;

        await scanner.start(
          { facingMode: 'environment' },
          { fps: 10, qrbox: { width: 250, height: 250 } },
          (decodedText: string) => {
            // 자재 ID, 이름, 규격으로 매칭
            const found = materials.find(
              m => m.id === decodedText || m.name === decodedText || (m.spec && decodedText.includes(m.spec))
            );
            if (found) {
              setMatchedMaterial(found);
              setStep('found');
              scanner.stop().catch(() => {});
            }
          },
          () => {} // 스캔 중 오류 무시
        );
      } catch {
        if (mounted) {
          setCameraError(true);
          setStep('manual');
        }
      }
    };

    if (step === 'scanning') {
      initScanner();
    }

    return () => {
      mounted = false;
      if (html5QrCodeRef.current) {
        html5QrCodeRef.current.stop().catch(() => {});
      }
    };
  }, [step, materials]);

  const handleManualSelect = (material: Material) => {
    setMatchedMaterial(material);
    setStep('found');
  };

  const handleSubmit = useCallback(() => {
    if (!matchedMaterial || quantity <= 0) return;
    setIsProcessing(true);
    onTransaction(matchedMaterial.id, txType, quantity);
    setSuccessMsg(`${matchedMaterial.name} ${txType === 'INBOUND' ? '입고' : '출고'} ${quantity}${matchedMaterial.unit} 완료`);
    setTimeout(() => {
      setIsProcessing(false);
      setSuccessMsg('');
      setMatchedMaterial(null);
      setQuantity(1);
      setStep('scanning');
    }, 1500);
  }, [matchedMaterial, quantity, txType, onTransaction]);

  const filteredMaterials = manualSearch
    ? materials.filter(m =>
        !m.deletedAt &&
        (m.name.toLowerCase().includes(manualSearch.toLowerCase()) ||
         m.spec?.toLowerCase().includes(manualSearch.toLowerCase()))
      ).slice(0, 8)
    : [];

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white dark:bg-dark-surface rounded-2xl shadow-2xl w-full max-w-md overflow-hidden">
        {/* 헤더 */}
        <div className="flex items-center justify-between p-4 border-b border-slate-100 dark:border-slate-700">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-brand-500/10 rounded-xl">
              <ScanLine size={20} className="text-brand-500" />
            </div>
            <h2 className="font-bold text-lg text-slate-800 dark:text-slate-100">빠른 입출고</h2>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-lg transition-colors">
            <X size={20} className="text-slate-400" />
          </button>
        </div>

        {/* 콘텐츠 */}
        <div className="p-4">
          {/* 성공 메시지 */}
          {successMsg && (
            <div className="mb-4 p-3 bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-200 dark:border-emerald-800/30 rounded-xl text-center">
              <p className="text-emerald-700 dark:text-emerald-400 font-bold">{successMsg}</p>
            </div>
          )}

          {/* 스캔 단계 */}
          {step === 'scanning' && !cameraError && (
            <div className="space-y-4">
              <div id="qr-reader" ref={scannerRef} className="rounded-xl overflow-hidden bg-black aspect-square" />
              <div className="flex gap-2">
                <button
                  onClick={() => setStep('manual')}
                  className="flex-1 flex items-center justify-center gap-2 py-3 bg-slate-100 dark:bg-slate-700 rounded-xl text-sm font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-600 transition-colors"
                >
                  <Keyboard size={16} /> 수동 입력
                </button>
              </div>
            </div>
          )}

          {/* 수동 검색 단계 */}
          {step === 'manual' && (
            <div className="space-y-4">
              {cameraError && (
                <div className="p-3 bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800/30 rounded-xl text-center">
                  <CameraOff size={24} className="mx-auto mb-2 text-amber-500" />
                  <p className="text-sm text-amber-700 dark:text-amber-400 font-medium">카메라 접근 불가. 수동으로 검색하세요.</p>
                </div>
              )}
              <input
                type="text"
                placeholder="자재명 또는 규격으로 검색..."
                value={manualSearch}
                onChange={e => setManualSearch(e.target.value)}
                className="w-full px-4 py-3 bg-slate-50 dark:bg-dark-elevated border border-slate-200 dark:border-slate-700 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
                autoFocus
              />
              {filteredMaterials.length > 0 && (
                <div className="space-y-1 max-h-[300px] overflow-y-auto">
                  {filteredMaterials.map(m => (
                    <button
                      key={m.id}
                      onClick={() => handleManualSelect(m)}
                      className="w-full text-left p-3 bg-slate-50 dark:bg-slate-800 rounded-xl hover:bg-blue-50 dark:hover:bg-blue-900/20 transition-colors"
                    >
                      <div className="font-bold text-sm text-slate-700 dark:text-slate-200">{m.name}</div>
                      <div className="text-xs text-slate-400">{m.spec} · 재고: {m.quantity}{m.unit}</div>
                    </button>
                  ))}
                </div>
              )}
              <button
                onClick={() => { setCameraError(false); setStep('scanning'); }}
                className="flex items-center justify-center gap-2 w-full py-2 text-sm text-brand-500 font-bold hover:bg-brand-50 dark:hover:bg-brand-900/10 rounded-lg transition-colors"
              >
                <Camera size={16} /> 카메라 스캔으로 돌아가기
              </button>
            </div>
          )}

          {/* 자재 발견 단계 - 거래 폼 */}
          {step === 'found' && matchedMaterial && (
            <div className="space-y-4">
              <div className="p-4 bg-blue-50 dark:bg-blue-900/10 border border-blue-200 dark:border-blue-800/30 rounded-xl">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-blue-500/10 rounded-lg">
                    <Package size={20} className="text-blue-500" />
                  </div>
                  <div>
                    <div className="font-bold text-slate-800 dark:text-slate-100">{matchedMaterial.name}</div>
                    <div className="text-sm text-slate-500">{matchedMaterial.spec} · 현재 재고: {matchedMaterial.quantity}{matchedMaterial.unit}</div>
                  </div>
                </div>
              </div>

              {/* 거래 타입 선택 */}
              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={() => setTxType('INBOUND')}
                  className={`p-3 rounded-xl border-2 font-bold text-sm flex items-center justify-center gap-2 transition-all ${
                    txType === 'INBOUND'
                      ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-900/20 text-emerald-700 dark:text-emerald-400'
                      : 'border-slate-200 dark:border-slate-700 text-slate-500 hover:border-slate-300'
                  }`}
                >
                  <ArrowUpRight size={16} /> 입고
                </button>
                <button
                  onClick={() => setTxType('OUTBOUND')}
                  className={`p-3 rounded-xl border-2 font-bold text-sm flex items-center justify-center gap-2 transition-all ${
                    txType === 'OUTBOUND'
                      ? 'border-orange-500 bg-orange-50 dark:bg-orange-900/20 text-orange-700 dark:text-orange-400'
                      : 'border-slate-200 dark:border-slate-700 text-slate-500 hover:border-slate-300'
                  }`}
                >
                  <ArrowDownLeft size={16} /> 출고
                </button>
              </div>

              {/* 수량 입력 */}
              <div>
                <label className="text-sm font-bold text-slate-600 dark:text-slate-300 mb-1 block">수량</label>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setQuantity(Math.max(1, quantity - 1))}
                    className="w-10 h-10 bg-slate-100 dark:bg-slate-700 rounded-lg text-lg font-bold hover:bg-slate-200 dark:hover:bg-slate-600 transition-colors"
                  >-</button>
                  <input
                    type="number"
                    min="1"
                    value={quantity}
                    onChange={e => setQuantity(Math.max(1, parseInt(e.target.value) || 1))}
                    className="flex-1 text-center text-lg font-bold py-2 bg-slate-50 dark:bg-dark-elevated border border-slate-200 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-500"
                  />
                  <button
                    onClick={() => setQuantity(quantity + 1)}
                    className="w-10 h-10 bg-slate-100 dark:bg-slate-700 rounded-lg text-lg font-bold hover:bg-slate-200 dark:hover:bg-slate-600 transition-colors"
                  >+</button>
                </div>
              </div>

              {/* 제출 버튼 */}
              <button
                onClick={handleSubmit}
                disabled={isProcessing}
                className={`w-full py-3 rounded-xl font-bold text-white transition-all ${
                  txType === 'INBOUND'
                    ? 'bg-emerald-500 hover:bg-emerald-600'
                    : 'bg-orange-500 hover:bg-orange-600'
                } disabled:opacity-50`}
              >
                {isProcessing ? '처리 중...' : `${txType === 'INBOUND' ? '입고' : '출고'} 처리`}
              </button>

              <button
                onClick={() => { setMatchedMaterial(null); setStep('scanning'); }}
                className="w-full py-2 text-sm text-slate-500 font-medium hover:text-slate-700 dark:hover:text-slate-300"
              >
                다시 스캔
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default QuickScanTransaction;
