
import React, { useState, useRef, useEffect } from 'react';
import { Save, Upload, Clock, Download, AlertTriangle, FileJson, RefreshCw, X, CheckCircle2, Info, HardDrive, Cloud, CloudUpload, CloudDownload } from 'lucide-react';
import { BackupData } from '../types';
import { useEscapeKey } from '../hooks/useEscapeKey';

interface CloudBackupFile {
  name: string;
  created_at: string;
  metadata?: { size?: number };
}

interface BackupModalProps {
  isOpen: boolean;
  onClose: () => void;
  onExport: () => BackupData;
  onImport: (data: BackupData) => Promise<void>;
  localBackups: { key: string, date: string, size: number }[];
  onRestoreLocal: (key: string) => boolean;
  isCloudConnected: boolean;
  uploadCloudBackup: () => Promise<void>;
  fetchCloudBackups: () => Promise<CloudBackupFile[]>;
  restoreCloudBackup: (path: string) => Promise<void>;
}

const BackupModal: React.FC<BackupModalProps> = ({ isOpen, onClose, onExport, onImport, localBackups, onRestoreLocal, isCloudConnected, uploadCloudBackup, fetchCloudBackups, restoreCloudBackup }) => {
  const [activeTab, setActiveTab] = useState<'manual' | 'auto' | 'cloud'>('manual');
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [cloudBackups, setCloudBackups] = useState<CloudBackupFile[]>([]);
  const [isLoadingCloud, setIsLoadingCloud] = useState(false);

  // ESC 키로 모달 닫기
  useEscapeKey(isOpen, onClose);

  useEffect(() => {
      if (isOpen) {
          setActiveTab('manual');
          setIsProcessing(false);
      }
  }, [isOpen]);

  useEffect(() => {
      if (isOpen && activeTab === 'cloud' && isCloudConnected) {
          loadCloudBackups();
      }
  }, [isOpen, activeTab, isCloudConnected]);

  const loadCloudBackups = async () => {
      setIsLoadingCloud(true);
      try {
          const backups = await fetchCloudBackups();
          setCloudBackups(backups || []);
      } catch (e) {
          console.error(e);
      } finally {
          setIsLoadingCloud(false);
      }
  };

  if (!isOpen) return null;

  const handleDownload = () => {
      const data = onExport();
      const jsonString = JSON.stringify(data, null, 2);
      const blob = new Blob([jsonString], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `PipeMaster_Backup_${new Date().toISOString().split('T')[0]}.json`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (!file) return;

      setIsProcessing(true);
      try {
          const text = await file.text();
          const data = JSON.parse(text) as BackupData;
          
          if (!data.materials || !data.transactions) {
              throw new Error("Invalid backup file format");
          }

          if (window.confirm(`백업 파일(${file.name})로 복구하시겠습니까?\n현재 데이터가 모두 덮어씌워집니다.`)) {
              await onImport(data);
              alert("복구가 완료되었습니다.");
              onClose();
          }
      } catch (err) {
          console.error(err);
          alert("백업 파일을 읽는 중 오류가 발생했습니다. 올바른 JSON 파일인지 확인해주세요.");
      } finally {
          setIsProcessing(false);
          if (fileInputRef.current) fileInputRef.current.value = '';
      }
  };

  const handleRestoreSnapshot = (key: string, date: string) => {
      if (window.confirm(`${date} 자동 백업본으로 복구하시겠습니까?\n현재 데이터가 해당 시점으로 되돌아갑니다.`)) {
          const success = onRestoreLocal(key);
          if (success) {
              alert("복구가 완료되었습니다.");
              onClose();
          } else {
              alert("복구에 실패했습니다.");
          }
      }
  };

  const handleCreateCloudBackup = async () => {
      setIsProcessing(true);
      try {
          await uploadCloudBackup();
          await loadCloudBackups();
          alert("클라우드에 백업이 저장되었습니다.");
      } catch (e: unknown) {
          alert("백업 실패: " + (e instanceof Error ? e.message : String(e)));
      } finally {
          setIsProcessing(false);
      }
  };

  const handleRestoreCloudBackup = async (name: string) => {
      if (window.confirm("클라우드 백업 데이터로 복원하시겠습니까?\n현재 데이터가 덮어씌워집니다.")) {
          setIsProcessing(true);
          try {
              await restoreCloudBackup(name);
              alert("복원이 완료되었습니다.");
              onClose();
          } catch (e: unknown) {
              alert("복원 실패: " + (e instanceof Error ? e.message : String(e)));
          } finally {
              setIsProcessing(false);
          }
      }
  };

  const formatSize = (bytes: number) => {
      if (bytes < 1024) return bytes + ' B';
      return (bytes / 1024).toFixed(1) + ' KB';
  };

  return (
    <div className="fixed inset-0 bg-black/50 z-70 flex items-center justify-center p-4 backdrop-blur-sm animate-fade-in">
      <div className="bg-white dark:bg-[#0a0a0a] rounded-2xl w-full max-w-lg shadow-2xl flex flex-col max-h-[90vh] animate-scale-in overflow-hidden">

        {/* Header */}
        <div className="p-5 border-b border-slate-200/60 dark:border-slate-700 flex justify-between items-center bg-slate-50 dark:bg-white/[0.06] shrink-0">
          <h2 className="text-lg font-bold text-slate-800 dark:text-white flex items-center gap-2">
            <Save className="text-blue-600" size={24} />
            데이터 백업 및 복구
          </h2>
          <button onClick={onClose} className="p-2 hover:bg-slate-200 dark:hover:bg-white/[0.1] rounded-full transition-colors text-slate-500 dark:text-slate-400">
            <X size={20} />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex border-b border-slate-200 dark:border-slate-700 overflow-x-auto no-scrollbar">
            <button
                onClick={() => setActiveTab('manual')}
                className={`flex-1 py-3 text-sm font-bold flex items-center justify-center gap-2 transition-colors border-b-2 px-4 whitespace-nowrap ${activeTab === 'manual' ? 'border-blue-500 text-blue-600 bg-blue-50/50 dark:bg-blue-900/30' : 'border-transparent text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-white/[0.08]'}`}
            >
                <FileJson size={16} /> 파일(PC)
            </button>
            <button
                onClick={() => setActiveTab('auto')}
                className={`flex-1 py-3 text-sm font-bold flex items-center justify-center gap-2 transition-colors border-b-2 px-4 whitespace-nowrap ${activeTab === 'auto' ? 'border-blue-500 text-blue-600 bg-blue-50/50 dark:bg-blue-900/30' : 'border-transparent text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-white/[0.08]'}`}
            >
                <Clock size={16} /> 자동(Local)
            </button>
            <button
                onClick={() => setActiveTab('cloud')}
                className={`flex-1 py-3 text-sm font-bold flex items-center justify-center gap-2 transition-colors border-b-2 px-4 whitespace-nowrap ${activeTab === 'cloud' ? 'border-blue-500 text-blue-600 bg-blue-50/50 dark:bg-blue-900/30' : 'border-transparent text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-white/[0.08]'}`}
            >
                <Cloud size={16} /> 클라우드
            </button>
        </div>

        {/* Content */}
        <div className="p-6 overflow-y-auto flex-1 bg-white dark:bg-[#0a0a0a]">
            {activeTab === 'manual' && (
                <div className="space-y-6">
                    <div className="bg-blue-50 dark:bg-blue-900/30 p-4 rounded-xl border border-blue-100 dark:border-blue-800 flex flex-col items-center text-center">
                        <div className="w-12 h-12 bg-white dark:bg-white/[0.06] rounded-full flex items-center justify-center mb-3 shadow-sm text-blue-500">
                            <Download size={24} />
                        </div>
                        <h3 className="font-bold text-slate-800 dark:text-white mb-1">현재 데이터 내보내기</h3>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">
                            모든 자재, 거래처, 입출고 이력을<br/>하나의 파일(.json)로 PC에 저장합니다.
                        </p>
                        <button
                            onClick={handleDownload}
                            className="bg-blue-600 text-white px-6 py-2.5 rounded-lg hover:bg-blue-700 font-bold shadow-md transition-all active:scale-95 text-sm w-full md:w-auto"
                        >
                            백업 파일 다운로드
                        </button>
                    </div>

                    <div className="flex items-center gap-4">
                        <div className="h-px bg-slate-200 dark:bg-white/[0.06] flex-1"></div>
                        <span className="text-xs text-slate-400 font-medium">OR</span>
                        <div className="h-px bg-slate-200 dark:bg-white/[0.06] flex-1"></div>
                    </div>

                    <div className="bg-slate-50 dark:bg-white/[0.06] p-4 rounded-xl border border-slate-200/60 dark:border-slate-700 flex flex-col items-center text-center">
                        <div className="w-12 h-12 bg-white dark:bg-white/[0.06] rounded-full flex items-center justify-center mb-3 shadow-sm text-slate-500 dark:text-slate-300">
                            <Upload size={24} />
                        </div>
                        <h3 className="font-bold text-slate-800 dark:text-white mb-1">데이터 불러오기</h3>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">
                            PC에 저장된 백업 파일을 불러와<br/>현재 데이터를 복원합니다. (덮어쓰기)
                        </p>
                        <button
                            onClick={() => fileInputRef.current?.click()}
                            disabled={isProcessing}
                            className="bg-white dark:bg-white/[0.06] border border-slate-300 dark:border-slate-500 text-slate-700 dark:text-slate-200 px-6 py-2.5 rounded-lg hover:bg-slate-50 dark:hover:bg-white/[0.1] font-bold shadow-sm transition-all active:scale-95 text-sm w-full md:w-auto flex items-center gap-2"
                        >
                            {isProcessing ? <RefreshCw size={16} className="animate-spin"/> : <FileJson size={16} />}
                            백업 파일 선택 (.json)
                        </button>
                        <input
                            type="file"
                            ref={fileInputRef}
                            className="hidden"
                            accept=".json"
                            onChange={handleFileChange}
                        />
                    </div>
                </div>
            )}

            {activeTab === 'auto' && (
                <div className="space-y-4">
                    <div className="bg-slate-50 dark:bg-white/[0.06] p-4 rounded-lg border border-slate-200/60 dark:border-slate-700 text-xs text-slate-600 dark:text-slate-300 space-y-2">
                        <div className="flex items-start gap-2 font-bold text-slate-800 dark:text-white">
                            <HardDrive size={14} className="shrink-0 mt-0.5 text-blue-500"/>
                            <span>브라우저 내부 저장소 (Local Storage)</span>
                        </div>
                        <p className="leading-relaxed pl-5">
                            매일 밤 <strong>10시</strong>에 데이터 사본이 현재 사용 중인 브라우저(Chrome 등) 내부에 자동으로 저장됩니다. (최근 7일분 보관)
                        </p>
                        <div className="flex items-start gap-2 text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-900/30 p-2 rounded border border-amber-100 dark:border-amber-800">
                            <AlertTriangle size={14} className="shrink-0 mt-0.5" />
                            <p><strong>주의:</strong> "인터넷 사용 기록 삭제"를 하거나 다른 PC로 접속하면 이 백업 내역은 보이지 않습니다. 중요한 데이터는 반드시 <strong>[파일 백업]</strong>을 이용하세요.</p>
                        </div>
                    </div>

                    {localBackups.length === 0 ? (
                        <div className="py-10 text-center text-slate-400 flex flex-col items-center border-2 border-dashed border-slate-200/60 dark:border-slate-700 rounded-xl">
                            <Clock size={32} className="mb-2 opacity-30"/>
                            <p className="text-sm font-medium">아직 자동 저장된 백업이 없습니다.</p>
                            <p className="text-xs mt-1 opacity-70">밤 10시 이후에 자동으로 생성됩니다.</p>
                        </div>
                    ) : (
                        <div className="space-y-2">
                            <h4 className="text-xs font-bold text-slate-500 dark:text-slate-400 mb-2 pl-1">저장된 스냅샷 목록</h4>
                            {localBackups.map((backup) => (
                                <div key={backup.key} className="flex items-center justify-between p-3 bg-white dark:bg-white/[0.06] border border-slate-200/60 dark:border-slate-700 rounded-xl hover:border-blue-300 dark:hover:border-blue-600 transition-colors group">
                                    <div className="flex items-center gap-3">
                                        <div className="w-8 h-8 rounded-full bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 flex items-center justify-center font-bold text-xs border border-blue-100 dark:border-blue-800">
                                            {new Date(backup.date).getDate()}
                                        </div>
                                        <div>
                                            <div className="font-bold text-slate-800 dark:text-white text-sm">{backup.date}</div>
                                            <div className="text-[10px] text-slate-400">{formatSize(backup.size)}</div>
                                        </div>
                                    </div>
                                    <button
                                        onClick={() => handleRestoreSnapshot(backup.key, backup.date)}
                                        className="text-xs bg-slate-100 dark:bg-white/[0.06] text-slate-600 dark:text-slate-200 hover:bg-blue-600 hover:text-white px-3 py-1.5 rounded-lg transition-colors font-medium flex items-center gap-1"
                                    >
                                        <RefreshCw size={12} /> 복원
                                    </button>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            )}

            {activeTab === 'cloud' && (
                <div className="space-y-4">
                    {!isCloudConnected ? (
                        <div className="flex flex-col items-center justify-center py-10 text-center space-y-4">
                            <div className="bg-slate-100 dark:bg-white/[0.06] p-4 rounded-full">
                                <Cloud size={32} className="text-slate-400" />
                            </div>
                            <p className="text-slate-600 dark:text-slate-300 font-medium text-sm">
                                클라우드 저장소를 사용하려면 먼저 연결이 필요합니다.
                            </p>
                            <div className="text-xs text-slate-400 max-w-xs">
                                좌측 하단의 <strong>[클라우드 연결]</strong> 메뉴에서 설정을 완료해주세요.
                            </div>
                        </div>
                    ) : (
                        <>
                            <div className="bg-blue-50 dark:bg-blue-900/30 border border-blue-100 dark:border-blue-800 p-4 rounded-xl flex justify-between items-center">
                                <div className="text-sm text-blue-800 dark:text-blue-200">
                                    <h4 className="font-bold flex items-center gap-2"><Cloud size={16}/> Supabase Storage</h4>
                                    <p className="text-xs mt-1 opacity-80">현재 상태를 클라우드에 영구 저장합니다.</p>
                                </div>
                                <button
                                    onClick={handleCreateCloudBackup}
                                    disabled={isProcessing}
                                    className="bg-blue-600 text-white px-4 py-2 rounded-lg text-xs font-bold hover:bg-blue-700 shadow-sm flex items-center gap-2 transition-colors disabled:opacity-50"
                                >
                                    {isProcessing ? <RefreshCw size={14} className="animate-spin"/> : <CloudUpload size={14}/>}
                                    백업 생성
                                </button>
                            </div>

                            <div className="space-y-2">
                                <div className="flex justify-between items-center mb-2 px-1">
                                    <h4 className="text-xs font-bold text-slate-500 dark:text-slate-400">저장된 클라우드 백업</h4>
                                    <button onClick={loadCloudBackups} className="text-xs text-blue-600 dark:text-blue-400 hover:underline flex items-center gap-1">
                                        <RefreshCw size={10} className={isLoadingCloud ? "animate-spin" : ""} /> 새로고침
                                    </button>
                                </div>

                                {isLoadingCloud ? (
                                    <div className="py-8 text-center text-slate-400"><RefreshCw size={24} className="mx-auto animate-spin mb-2"/>불러오는 중...</div>
                                ) : cloudBackups.length === 0 ? (
                                    <div className="py-8 text-center text-slate-400 border-2 border-dashed border-slate-200/60 dark:border-slate-700 rounded-xl">
                                        <Cloud size={32} className="mx-auto mb-2 opacity-30"/>
                                        <p className="text-sm">저장된 백업이 없습니다.</p>
                                    </div>
                                ) : (
                                    <div className="space-y-2 max-h-[300px] overflow-y-auto custom-scrollbar">
                                        {cloudBackups.map((file) => (
                                            <div key={file.name} className="flex items-center justify-between p-3 bg-white dark:bg-white/[0.06] border border-slate-200/60 dark:border-slate-700 rounded-xl hover:border-blue-300 dark:hover:border-blue-600 transition-colors">
                                                <div className="flex items-center gap-3 overflow-hidden">
                                                    <div className="w-8 h-8 rounded-full bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
                                                        <FileJson size={16} />
                                                    </div>
                                                    <div className="min-w-0">
                                                        <div className="font-bold text-slate-800 dark:text-white text-sm truncate">{file.name}</div>
                                                        <div className="text-[10px] text-slate-400">
                                                            {new Date(file.created_at).toLocaleString()} | {formatSize(file.metadata?.size || 0)}
                                                        </div>
                                                    </div>
                                                </div>
                                                <button
                                                    onClick={() => handleRestoreCloudBackup(file.name)}
                                                    disabled={isProcessing}
                                                    className="text-xs bg-slate-100 dark:bg-white/[0.06] text-slate-600 dark:text-slate-200 hover:bg-blue-600 hover:text-white px-3 py-1.5 rounded-lg transition-colors font-medium flex items-center gap-1 shrink-0"
                                                >
                                                    <CloudDownload size={12} /> 복원
                                                </button>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        </>
                    )}
                </div>
            )}
        </div>
      </div>
    </div>
  );
};

export default BackupModal;
