import type { Config } from 'tailwindcss';
import tailwindcssAnimate from 'tailwindcss-animate';

export default {
  darkMode: 'class',
  content: [
    './**/*.{tsx,ts,html}',
    '!./node_modules/**',
    '!./dist/**',
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: [
          'SF Pro Display', 'SF Pro Text', 'Pretendard', '-apple-system',
          'BlinkMacSystemFont', 'system-ui', 'Roboto', 'Helvetica Neue',
          'Segoe UI', 'Apple SD Gothic Neo', 'Noto Sans KR', 'Malgun Gothic', 'sans-serif',
        ],
      },
      colors: {
        // Base Grays (Cool/Neutral Zinc)
        slate: {
          50: '#F9FAFB',
          100: '#F2F4F6',
          200: '#E5E7EB',
          300: '#D1D5DB',
          400: '#9CA3AF',
          500: '#6B7280',
          600: '#4B5563',
          700: '#374151',
          800: '#1F2937',
          900: '#111827',
          950: '#030712',
        },
        // Apple System Blue Palette
        brand: {
          50: '#F0F7FF',
          100: '#E0F0FF',
          200: '#BAE0FF',
          300: '#7CC4FA',
          400: '#36A2EB',
          500: '#007AFF',
          600: '#0062CC',
          700: '#004999',
          800: '#003066',
          900: '#001833',
          950: '#000C1A',
        },
        // Apple Semantic Colors
        semantic: {
          success: '#34C759',
          warning: '#FF9500',
          danger: '#FF3B30',
          info: '#5856D6',
        },
        // Apple HIG Dark Mode Layered Darkness
        dark: {
          base: '#000000',
          surface: '#1C1C1E',
          elevated: '#2C2C2E',
          overlay: '#3A3A3C',
          float: '#48484A',
        },
        // Surface Colors
        surface: {
          light: '#F5F5F7',
          muted: '#E5E5EA',
        },
      },
      zIndex: {
        60: '60',
        70: '70',
        80: '80',
        90: '90',
      },
      borderRadius: {
        card: '24px',
        hero: '32px',
      },
      boxShadow: {
        soft: '0 2px 8px -2px rgba(0, 0, 0, 0.04), 0 4px 16px -4px rgba(0, 0, 0, 0.02)',
        glow: '0 0 20px rgba(0, 122, 255, 0.25)',
        card: '0 1px 2px rgba(0,0,0,0.04), 0 4px 12px rgba(0,0,0,0.04)',
        float: '0 12px 32px -4px rgba(0,0,0,0.12), 0 4px 12px -2px rgba(0,0,0,0.08)',
        'inner-light': 'inset 0 1px 2px rgba(255,255,255,0.5)',
        glass: '0 8px 32px 0 rgba(31, 38, 135, 0.07)',
      },
      animation: {
        'fade-in': 'fadeIn 0.3s ease-out',
        'slide-up': 'slideUp 0.4s cubic-bezier(0.2, 0.8, 0.2, 1)',
        'slide-in-right': 'slideInRight 0.3s cubic-bezier(0.2, 0.8, 0.2, 1)',
        'scale-in': 'scaleIn 0.2s cubic-bezier(0.2, 0.8, 0.2, 1)',
        'bounce-soft': 'bounceSoft 2s infinite',
        shake: 'shake 0.5s cubic-bezier(.36,.07,.19,.97) both',
        'pulse-success': 'pulseSuccess 1.5s infinite',
        'slide-down': 'slideDown 0.3s ease-out',
      },
      keyframes: {
        fadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        slideUp: {
          '0%': { transform: 'translateY(10px)', opacity: '0' },
          '100%': { transform: 'translateY(0)', opacity: '1' },
        },
        slideInRight: {
          '0%': { transform: 'translateX(20px)', opacity: '0' },
          '100%': { transform: 'translateX(0)', opacity: '1' },
        },
        scaleIn: {
          '0%': { transform: 'scale(0.96)', opacity: '0' },
          '100%': { transform: 'scale(1)', opacity: '1' },
        },
        bounceSoft: {
          '0%, 100%': { transform: 'translateY(0)' },
          '50%': { transform: 'translateY(-4px)' },
        },
        shake: {
          '0%, 100%': { transform: 'translateX(0)' },
          '10%, 30%, 50%, 70%, 90%': { transform: 'translateX(-4px)' },
          '20%, 40%, 60%, 80%': { transform: 'translateX(4px)' },
        },
        pulseSuccess: {
          '0%': { boxShadow: '0 0 0 0 rgba(52, 199, 89, 0.5)' },
          '70%': { boxShadow: '0 0 0 10px rgba(52, 199, 89, 0)' },
          '100%': { boxShadow: '0 0 0 0 rgba(52, 199, 89, 0)' },
        },
        slideDown: {
          '0%': { transform: 'translateY(-10px)', opacity: '0' },
          '100%': { transform: 'translateY(0)', opacity: '1' },
        },
      },
    },
  },
  plugins: [tailwindcssAnimate],
} satisfies Config;
