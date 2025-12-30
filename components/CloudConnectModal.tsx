
import React, { useState, useEffect } from 'react';
import { Cloud, X, CheckCircle, AlertCircle, LogOut, QrCode, ScanLine, Copy, Eye, EyeOff, Settings, Database, Terminal } from 'lucide-react';
import QRCode from 'react-qr-code';
import { initSupabase } from '../services/supabase';
import QRScanner from './QRScanner';

interface CloudConnectModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConnect: (config: any) => void;
  onDisconnect: () => void;
  isConnected: boolean;
}

// SQL Script for setup
const SETUP_SQL = `-- [초기화 스크립트]
-- 이 스크립트는 기존 데이터를 삭제하고 테이블과 권한을 새로 설정합니다.
-- Supabase 대시보드의 SQL Editor에 붙여넣고 Run 버튼을 누르세요.

-- 1. 기존 테이블 정리 (데이터 초기화)
DROP TABLE IF EXISTS transactions;
DROP TABLE IF EXISTS materials;
DROP TABLE IF EXISTS suppliers;

-- 2. 자재 (Materials) 테이블 생성
CREATE TABLE materials (
  id text PRIMARY KEY,
  name text NOT NULL,
  spec text,
  category text,
  quantity numeric DEFAULT 0,
  unit text,
  "minStockLevel" numeric DEFAULT 0,
  "maxStockLevel" numeric DEFAULT 0,
  location text,
  note text,
  "defaultSupplierId" text,
  "deletedAt" timestamptz
);

-- 3. 거래처 (Suppliers) 테이블 생성
CREATE TABLE suppliers (
  id text PRIMARY KEY,
  name text NOT NULL,
  "contactPerson" text,
  phone text,
  email text,
  address text,
  "registrationNumber" text,
  "deletedAt" timestamptz
);

-- 4. 입출고 기록 (Transactions) 테이블 생성
CREATE TABLE transactions (
  id text PRIMARY KEY,
  date timestamptz NOT NULL,
  type text NOT NULL,
  items jsonb,
  note text,
  "imageUrl" text,
  "documentUrl" text,
  "projectName" text,
  "targetLocation" text,
  status text,
  "relatedTransactionId" text,
  "supplierId" text,
  "expectedDate" text,
  "metadata" jsonb, -- AI 분석 결과 등을 저장하기 위한 JSON 컬럼 추가
  "deletedAt" timestamptz
);

-- 5. RLS(보안) 정책 설정 (팀원 전체 허용)
-- 자재
ALTER TABLE materials ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Public Materials" ON materials FOR ALL USING (true) WITH CHECK (true);

-- 거래처
ALTER TABLE suppliers ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Public Suppliers" ON suppliers FOR ALL USING (true) WITH CHECK (true);

-- 기록
ALTER TABLE transactions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Public Transactions" ON transactions FOR ALL USING (true) WITH CHECK (true);

-- 6. 스토리지 버킷 생성
-- (1) 이미지 저장소 'images'
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types) 
VALUES ('images', 'images', true, 5242880, null) -- 5MB 제한
ON CONFLICT (id) DO NOTHING;

CREATE POLICY "Public Images" ON storage.objects FOR ALL USING (bucket_id = 'images') WITH CHECK (bucket_id = 'images');

-- (2) 백업 파일 저장소 'backups' (JSON 저장용)
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types) 
VALUES ('backups', 'backups', true, 10485760, ARRAY['application/json']) -- 10MB 제한
ON CONFLICT (id) DO NOTHING;

CREATE POLICY "Public Backups" ON storage.objects FOR ALL USING (bucket_id = 'backups') WITH CHECK (bucket_id = 'backups');
`;

const CloudConnectModal: React.FC<CloudConnectModalProps> = ({ isOpen, onClose, onConnect, onDisconnect, isConnected }) => {
  const [url, setUrl] = useState('');
  const [apiKey, setApiKey] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isConnecting, setIsConnecting] = useState(false);
  const [mode, setMode] = useState<'scan' | 'manual'>('scan'); // Default to scan for easier mobile login
  const [isScannerOpen, setIsScannerOpen] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showSql, setShowSql] = useState(false);

  useEffect(() => {
    if (isOpen) {
        const savedUrl = localStorage.getItem('supabaseUrl');
        const savedKey = localStorage.getItem('supabaseKey');
        
        if (savedUrl) setUrl(savedUrl);
        if (savedKey) setApiKey(savedKey);
        
        // If credentials exist but not connected (or just opened), default to manual view if on desktop, or scan if empty
        if (!savedUrl && !savedKey) setMode('scan');
        else setMode('manual');
        
        setShowSql(false);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleConnect = async () => {
    setError(null);
    setIsConnecting(true);
    try {
        if (!url.trim() || !apiKey.trim()) {
             setError("Project URL과 API Key를 모두 입력해주세요.");
             setIsConnecting(false);
             return;
        }

        const success = initSupabase(url, apiKey);
        if (success) {
            onConnect({ url, apiKey });
            onClose();
        } else {
            setError("연결에 실패했습니다. URL과 Key를 확인해주세요.");
        }
    } catch (e) {
        setError("연결 중 오류가 발생했습니다.");
    } finally {
        setIsConnecting(false);
    }
  };

  const handleSafeDisconnect = () => {
      if (window.confirm("클라우드 연결을 해제하고 로컬 모드로 전환하시겠습니까?")) {
          try {
              onDisconnect();
              setUrl('');
              setApiKey('');
              onClose();
          } catch (e: any) {
              console.error("Disconnect failed, forcing cleanup:", e);
              localStorage.removeItem('supabaseUrl');
              localStorage.removeItem('supabaseKey');
              onClose();
          }
      }
  };

  const handleScanSuccess = (data: string) => {
      setIsScannerOpen(false);
      try {
          // Format: JSON { "sUrl": "...", "sKey": "..." }
          const parsed = JSON.parse(data);
          if (parsed.sUrl && parsed.sKey) {
              setUrl(parsed.sUrl);
              setApiKey(parsed.sKey);
              
              // Auto connect logic
              setIsConnecting(true);
              setTimeout(() => {
                  const success = initSupabase(parsed.sUrl, parsed.sKey);
                  setIsConnecting(false);
                  if (success) {
                      onConnect({ url: parsed.sUrl, apiKey: parsed.sKey });
                      onClose();
                      alert("팀 데이터베이스에 연결되었습니다!");
                  } else {
                      setError("QR 코드 정보로 연결할 수 없습니다.");
                      setMode('manual'); // Switch to manual to show the filled fields and error
                  }
              }, 800);
          } else {
              alert("유효하지 않은 초대 코드입니다.");
          }
      } catch (e) {
          alert("QR 코드 형식이 올바르지 않습니다.");
      }
  };

  // Create QR Data for Invite
  const qrData = JSON.stringify({ sUrl: url, sKey: apiKey });

  const copyToClipboard = () => {
      navigator.clipboard.writeText(JSON.stringify({ url, apiKey }, null, 2));
      alert("설정 정보가 클립보드에 복사되었습니다.");
  };

  const copySqlToClipboard = () => {
      navigator.clipboard.writeText(SETUP_SQL);
      alert("SQL 스크립트가 복사되었습니다. Supabase SQL Editor에 붙여넣으세요.");
  };

  return (
    <div className="fixed inset-0 bg-black/50 z-[100] flex items-center justify-center p-4 backdrop-blur-sm animate-fade-in">
      <div className="bg-white rounded-2xl w-full max-w-2xl shadow-2xl animate-scale-in overflow-hidden flex flex-col max-h-[90vh]">
        <div className="p-5 border-b border-slate-100 flex justify-between items-center bg-slate-50 shrink-0">
          <h2 className="text-lg font-bold text-slate-800 flex items-center gap-2">
            <Cloud className={isConnected ? "text-green-500" : "text-slate-400"} size={24} />
            {isConnected ? '클라우드 연결됨' : '팀원 연결 (로그인)'}
          </h2>
          <button onClick={onClose} className="p-2 hover:bg-slate-200 rounded-full transition-colors">
            <X size={20} className="text-slate-500" />
          </button>
        </div>

        <div className="p-6 space-y-6 overflow-y-auto custom-scrollbar">
            
            {/* 1. Connected State: Show Invite QR */}
            {isConnected ? (
                <div className="space-y-6">
                    <div className="flex flex-col items-center justify-center text-center space-y-2">
                        <div className="w-16 h-16 bg-green-100 text-green-600 rounded-full flex items-center justify-center mb-2">
                            <CheckCircle size={32} />
                        </div>
                        <h3 className="text-xl font-bold text-slate-800">동기화 활성화됨</h3>
                        <p className="text-slate-600 text-sm max-w-sm">
                            현재 Supabase 데이터베이스와 실시간으로 연동되어 있습니다.
                        </p>
                    </div>

                    <div className="bg-slate-50 p-6 rounded-xl border border-slate-200 flex flex-col items-center relative overflow-hidden">
                        <div className="absolute top-0 right-0 bg-blue-100 text-blue-800 text-[10px] font-bold px-2 py-1 rounded-bl-lg">ADMIN</div>
                        <h4 className="font-bold text-slate-800 mb-4 flex items-center gap-2">
                            <QrCode size={18} className="text-blue-600"/>
                            팀원 초대 QR 코드
                        </h4>
                        <div className="bg-white p-4 rounded-xl shadow-sm border border-slate-100 mb-4">
                            <QRCode 
                                value={qrData} 
                                size={180} 
                                style={{ height: "auto", maxWidth: "100%", width: "100%" }}
                                viewBox={`0 0 256 256`}
                            />
                        </div>
                        <p className="text-xs text-slate-500 text-center mb-4 leading-relaxed bg-white/50 p-3 rounded-lg border border-slate-100">
                            다른 팀원의 기기에서<br/>
                            <strong>[클라우드 연결 &gt; QR 스캔 로그인]</strong>으로<br/>
                            이 코드를 찍으면 즉시 연결됩니다.
                        </p>
                        <button onClick={copyToClipboard} className="flex items-center justify-center gap-2 py-2 px-4 bg-white border border-slate-300 rounded-lg text-xs font-medium text-slate-600 hover:bg-slate-50 shadow-sm transition-colors">
                            <Copy size={14} /> 설정 정보 복사 (백업용)
                        </button>
                    </div>

                    <div className="border-t border-slate-100 pt-4">
                        <button 
                            onClick={() => setShowSql(!showSql)}
                            className="flex items-center gap-2 text-sm text-slate-500 hover:text-slate-700 font-medium w-full"
                        >
                            <Database size={16} /> 데이터베이스 설정 스크립트 보기 {showSql ? '▲' : '▼'}
                        </button>
                        {showSql && (
                            <div className="mt-3 bg-slate-800 text-slate-300 p-4 rounded-xl text-xs font-mono relative group">
                                <button onClick={copySqlToClipboard} className="absolute top-2 right-2 bg-white/10 hover:bg-white/20 text-white p-1.5 rounded transition-colors" title="복사">
                                    <Copy size={14} />
                                </button>
                                <pre className="whitespace-pre-wrap overflow-x-auto max-h-60 custom-scrollbar-dark leading-relaxed">
                                    {SETUP_SQL}
                                </pre>
                            </div>
                        )}
                    </div>
                </div>
            ) : (
                /* 2. Disconnected State: Tabbed Interface */
                <div className="space-y-6">
                    {/* Mode Tabs */}
                    <div className="flex bg-slate-100 p-1 rounded-xl">
                        <button 
                            onClick={() => setMode('scan')}
                            className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-lg text-sm font-bold transition-all ${mode === 'scan' ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
                        >
                            <ScanLine size={18} /> QR 스캔 로그인
                        </button>
                        <button 
                            onClick={() => setMode('manual')}
                            className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-lg text-sm font-bold transition-all ${mode === 'manual' ? 'bg-white text-slate-800 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
                        >
                            <Settings size={18} /> 관리자 설정
                        </button>
                    </div>

                    {mode === 'scan' ? (
                        <div className="flex flex-col items-center justify-center py-8 animate-fade-in">
                            <div className="bg-blue-50 p-6 rounded-full mb-6">
                                <QrCode size={64} className="text-blue-500" />
                            </div>
                            <h3 className="text-xl font-bold text-slate-800 mb-2">팀 초대 코드가 있나요?</h3>
                            <p className="text-slate-500 text-center max-w-xs mb-8 text-sm leading-relaxed">
                                관리자의 화면에 있는 QR 코드를 스캔하면<br/>
                                복잡한 입력 없이 즉시 로그인됩니다.
                            </p>
                            <button 
                                onClick={() => setIsScannerOpen(true)}
                                className="w-full max-w-sm bg-blue-600 text-white py-4 rounded-xl font-bold text-lg shadow-lg shadow-blue-600/30 hover:bg-blue-700 transition-all flex items-center justify-center gap-3 active:scale-95"
                            >
                                <ScanLine size={24} /> 카메라 켜기
                            </button>
                        </div>
                    ) : (
                        <div className="space-y-4 animate-fade-in">
                            <div className="bg-slate-50 p-4 rounded-lg border border-slate-200 text-xs text-slate-600 mb-2">
                                <p>Supabase 프로젝트의 URL과 API Key를 직접 입력하여 연결합니다.</p>
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-slate-700 mb-1.5">Project URL</label>
                                <input 
                                    type="text" 
                                    value={url}
                                    onChange={(e) => setUrl(e.target.value)}
                                    className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none bg-white transition-colors text-sm"
                                    placeholder="https://your-project.supabase.co"
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-slate-700 mb-1.5">API Key (Password)</label>
                                <div className="relative">
                                    <input 
                                        type={showPassword ? "text" : "password"}
                                        value={apiKey}
                                        onChange={(e) => setApiKey(e.target.value)}
                                        className="w-full pl-4 pr-10 py-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none bg-white font-mono text-sm transition-colors"
                                        placeholder="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
                                    />
                                    <button 
                                        type="button"
                                        onClick={() => setShowPassword(!showPassword)}
                                        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-1"
                                    >
                                        {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                                    </button>
                                </div>
                            </div>
                            
                            <div className="pt-4">
                                <button 
                                    onClick={handleConnect}
                                    disabled={isConnecting}
                                    className="w-full flex items-center justify-center gap-2 py-3 bg-slate-800 text-white hover:bg-slate-900 rounded-xl font-bold transition-all shadow-md disabled:opacity-50 hover:scale-[1.02] active:scale-95"
                                >
                                    {isConnecting ? '연결 중...' : '연결 확인 및 저장'}
                                </button>
                            </div>

                            <div className="border-t border-slate-100 pt-4 mt-4">
                                <button 
                                    onClick={() => setShowSql(!showSql)}
                                    className="flex items-center gap-2 text-xs text-slate-400 hover:text-slate-600 w-full justify-center"
                                >
                                    <Terminal size={14} /> DB 초기 설정 스크립트 보기
                                </button>
                                {showSql && (
                                    <div className="mt-3 bg-slate-800 text-slate-300 p-4 rounded-xl text-xs font-mono relative group">
                                        <button onClick={copySqlToClipboard} className="absolute top-2 right-2 bg-white/10 hover:bg-white/20 text-white p-1.5 rounded transition-colors" title="복사">
                                            <Copy size={14} />
                                        </button>
                                        <pre className="whitespace-pre-wrap overflow-x-auto max-h-60 custom-scrollbar-dark leading-relaxed">
                                            {SETUP_SQL}
                                        </pre>
                                    </div>
                                )}
                            </div>
                        </div>
                    )}
                </div>
            )}

            {error && (
                <div className="flex items-center gap-2 text-red-700 text-sm bg-red-50 p-3 rounded-lg border border-red-200 animate-shake font-medium">
                    <AlertCircle size={18} className="shrink-0 text-red-500" />
                    <span>{error}</span>
                </div>
            )}
        </div>

        {isConnected && (
            <div className="p-5 border-t border-slate-100 flex justify-center bg-slate-50 shrink-0">
               <button 
                onClick={handleSafeDisconnect}
                className="flex items-center gap-2 px-6 py-2.5 text-red-600 bg-white border border-red-200 hover:bg-red-50 rounded-lg font-bold transition-colors shadow-sm text-sm"
               >
                   <LogOut size={18} />
                   연결 해제 (로그아웃)
               </button>
            </div>
        )}
      </div>
      
      <QRScanner 
        isOpen={isScannerOpen} 
        onClose={() => setIsScannerOpen(false)} 
        onScan={handleScanSuccess} 
      />
    </div>
  );
};

export default CloudConnectModal;
