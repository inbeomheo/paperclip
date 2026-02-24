/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        // Anthropic Brand Colors
        primary: {
          DEFAULT: '#E07845', // Anthropic Orange
          50: '#FDF5F2',
          100: '#FBEAE3',
          200: '#F5D0C1',
          300: '#EEB69F',
          400: '#E7975C',
          500: '#E07845',
          600: '#C96034',
          700: '#A64B29',
          800: '#83391F',
          900: '#602A17',
        },
        // Surface Colors
        surface: {
          DEFAULT: '#FFFFFF',
          secondary: '#F9FAFB',
          tertiary: '#F3F4F6',
        },
        // Text Colors
        text: {
          primary: '#111827',
          secondary: '#6B7280',
          tertiary: '#9CA3AF',
        },
        // Node Colors
        node: {
          agent: '#E07845',
          mcp: '#8B5CF6',
          tool: '#10B981',
          prompt: '#3B82F6',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        mono: ['JetBrains Mono', 'Consolas', 'monospace'],
      },
      spacing: {
        18: '4.5rem',
        88: '22rem',
      },
      borderRadius: {
        '4xl': '2rem',
      },
    },
  },
  plugins: [],
};
