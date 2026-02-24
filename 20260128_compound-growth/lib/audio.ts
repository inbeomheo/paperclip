/**
 * 오디오 녹음 및 처리 유틸리티
 */

export interface AudioRecordingState {
  isRecording: boolean;
  isPaused: boolean;
  duration: number;
  audioBlob: Blob | null;
}

/**
 * 오디오 Blob을 Base64로 변환
 */
export async function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const base64 = reader.result as string;
      resolve(base64.split(",")[1]); // data:audio/webm;base64, 부분 제거
    };
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
}

/**
 * 녹음 시간 포맷
 */
export function formatRecordingTime(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
}

/**
 * 브라우저가 MediaRecorder를 지원하는지 확인
 */
export function isMediaRecorderSupported(): boolean {
  return typeof window !== "undefined" && "MediaRecorder" in window;
}

/**
 * 지원되는 오디오 MIME 타입 확인
 */
export function getSupportedMimeType(): string {
  const mimeTypes = [
    "audio/webm;codecs=opus",
    "audio/webm",
    "audio/ogg;codecs=opus",
    "audio/mp4",
  ];

  for (const mimeType of mimeTypes) {
    if (MediaRecorder.isTypeSupported(mimeType)) {
      return mimeType;
    }
  }

  return "audio/webm"; // 기본값
}

/**
 * 오디오 파일 크기 제한 (25MB - Whisper API 제한)
 */
export const MAX_AUDIO_SIZE = 25 * 1024 * 1024;

/**
 * 오디오 Blob 크기 체크
 */
export function isAudioSizeValid(blob: Blob): boolean {
  return blob.size <= MAX_AUDIO_SIZE;
}
