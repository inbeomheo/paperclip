
import React, { useEffect, useRef, useState } from 'react';
import jsQR from 'jsqr';
import { X, Camera, AlertCircle } from 'lucide-react';
import { logger } from '../utils/logger';

interface QRScannerProps {
  isOpen: boolean;
  onClose: () => void;
  onScan: (data: string) => void;
}

const QRScanner: React.FC<QRScannerProps> = ({ isOpen, onClose, onScan }) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [error, setError] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(true);
  const requestRef = useRef<number>(0);

  useEffect(() => {
    if (!isOpen) return;

    let stream: MediaStream | null = null;

    const startCamera = async () => {
      setLoading(true);
      setError('');
      
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
          setError("이 브라우저는 카메라 접근을 지원하지 않습니다.");
          setLoading(false);
          return;
      }

      try {
        // Attempt 1: Try specifically for the back camera (environment)
        try {
            stream = await navigator.mediaDevices.getUserMedia({ 
                video: { facingMode: { exact: "environment" } } 
            });
        } catch (e) {
            logger.log("Environment camera not found, trying fallback...");
            // Attempt 2: Fallback to any available video device
            stream = await navigator.mediaDevices.getUserMedia({ 
                video: true 
            });
        }

        if (videoRef.current && stream) {
          videoRef.current.srcObject = stream;
          // Crucial for iOS and some Android browsers to allow autoplay without fullscreen
          videoRef.current.setAttribute("playsinline", "true"); 
          await videoRef.current.play();
          requestRef.current = requestAnimationFrame(tick);
        } else {
            throw new Error("Stream initialization failed");
        }
        setLoading(false);
      } catch (err: any) {
        console.error("Error accessing camera:", err);
        let msg = "카메라에 접근할 수 없습니다.";
        
        if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
            msg = "카메라 권한이 거부되었습니다. 브라우저 설정에서 허용해주세요.";
        } else if (err.name === 'NotFoundError' || err.name === 'DevicesNotFoundError') {
            msg = "사용 가능한 카메라 장치를 찾을 수 없습니다.";
        } else if (err.name === 'NotReadableError' || err.name === 'TrackStartError') {
            msg = "카메라를 시작할 수 없습니다. 다른 앱에서 사용 중인지 확인해주세요.";
        }
        
        setError(msg);
        setLoading(false);
      }
    };

    startCamera();

    return () => {
      if (stream) {
        stream.getTracks().forEach(track => track.stop());
      }
      if (requestRef.current) {
        cancelAnimationFrame(requestRef.current);
      }
    };
  }, [isOpen]);

  const tick = () => {
    if (videoRef.current && videoRef.current.readyState === videoRef.current.HAVE_ENOUGH_DATA) {
        const video = videoRef.current;
        const canvas = canvasRef.current;
        
        if (canvas) {
            const ctx = canvas.getContext('2d');
            if (ctx) {
                canvas.height = video.videoHeight;
                canvas.width = video.videoWidth;
                ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
                
                const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
                const code = jsQR(imageData.data, imageData.width, imageData.height, {
                    inversionAttempts: "dontInvert",
                });

                if (code && code.data) {
                    // Found QR code
                    onScan(code.data);
                    return; // Stop loop
                }
            }
        }
    }
    requestRef.current = requestAnimationFrame(tick);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black z-[70] flex flex-col animate-fade-in">
      {/* Header */}
      <div className="absolute top-0 left-0 right-0 p-4 flex justify-between items-center z-20 bg-gradient-to-b from-black/70 to-transparent">
        <div className="text-white font-bold flex items-center gap-2">
            <Camera size={20} />
            QR 스캐너
        </div>
        <button 
            onClick={onClose} 
            className="bg-white/20 text-white p-2 rounded-full backdrop-blur-md hover:bg-white/30 transition-colors"
        >
            <X size={24} />
        </button>
      </div>

      {/* Scanner View */}
      <div className="flex-1 relative flex items-center justify-center bg-black overflow-hidden">
         {error ? (
             <div className="text-white text-center p-6 max-w-xs bg-white/10 rounded-2xl backdrop-blur-sm border border-white/10">
                 <AlertCircle size={48} className="mx-auto mb-4 text-red-400" />
                 <p className="mb-2 font-bold text-lg">카메라 오류</p>
                 <p className="text-sm text-white/70">{error}</p>
                 <button onClick={onClose} className="mt-6 px-6 py-2 bg-white text-black rounded-full font-medium text-sm">
                    닫기
                 </button>
             </div>
         ) : (
             <>
                <video 
                    ref={videoRef} 
                    className="absolute inset-0 w-full h-full object-cover" 
                    muted 
                    playsInline 
                />
                <canvas ref={canvasRef} className="hidden" />
                
                {/* Overlay UI */}
                <div className="absolute inset-0 z-10 flex flex-col items-center justify-center pointer-events-none">
                    <div className="relative w-64 h-64 border-2 border-white/50 rounded-3xl overflow-hidden shadow-[0_0_0_9999px_rgba(0,0,0,0.6)]">
                        <div className="absolute top-0 left-0 w-full h-1 bg-blue-500 shadow-[0_0_15px_rgba(59,130,246,1)] animate-scan-line"></div>
                        
                        {/* Corner markers */}
                        <div className="absolute top-0 left-0 w-6 h-6 border-t-4 border-l-4 border-blue-500 rounded-tl-xl"></div>
                        <div className="absolute top-0 right-0 w-6 h-6 border-t-4 border-r-4 border-blue-500 rounded-tr-xl"></div>
                        <div className="absolute bottom-0 left-0 w-6 h-6 border-b-4 border-l-4 border-blue-500 rounded-bl-xl"></div>
                        <div className="absolute bottom-0 right-0 w-6 h-6 border-b-4 border-r-4 border-blue-500 rounded-br-xl"></div>
                    </div>
                    <p className="mt-8 text-white/80 font-medium text-sm bg-black/50 px-4 py-2 rounded-full backdrop-blur">
                        {loading ? '카메라 시작 중...' : 'QR 코드를 사각형 안에 비추세요'}
                    </p>
                </div>
             </>
         )}
      </div>
    </div>
  );
};

export default QRScanner;
