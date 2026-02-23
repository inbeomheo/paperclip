import toast from 'react-hot-toast';

/**
 * Toast 알림 래퍼 - 일관된 스타일 적용
 */
export const showToast = {
  success: (message: string) =>
    toast.success(message, {
      style: {
        background: '#1C1C1E',
        color: '#fff',
        borderRadius: '16px',
        padding: '12px 20px',
        fontSize: '14px',
        fontWeight: '600',
        border: '1px solid rgba(255,255,255,0.1)',
      },
      iconTheme: { primary: '#34C759', secondary: '#fff' },
      duration: 3000,
    }),

  error: (message: string) =>
    toast.error(message, {
      style: {
        background: '#1C1C1E',
        color: '#fff',
        borderRadius: '16px',
        padding: '12px 20px',
        fontSize: '14px',
        fontWeight: '600',
        border: '1px solid rgba(255,255,255,0.1)',
      },
      iconTheme: { primary: '#FF3B30', secondary: '#fff' },
      duration: 4000,
    }),

  warning: (message: string) =>
    toast(message, {
      icon: '\u26A0\uFE0F',
      style: {
        background: '#1C1C1E',
        color: '#fff',
        borderRadius: '16px',
        padding: '12px 20px',
        fontSize: '14px',
        fontWeight: '600',
        border: '1px solid rgba(255,255,255,0.1)',
      },
      duration: 3500,
    }),
};
