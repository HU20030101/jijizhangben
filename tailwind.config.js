/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        expense: {
          DEFAULT: '#ef4444',
          50: '#fef2f2',
          100: '#fee2e2',
          200: '#fecaca',
          300: '#fca5a5',
          400: '#f87171',
          500: '#ef4444',
          600: '#dc2626',
          700: '#b91c1c',
        },
        income: {
          DEFAULT: '#10b981',
          50: '#ecfdf5',
          100: '#d1fae5',
          200: '#a7f3d0',
          300: '#6ee7b7',
          400: '#34d399',
          500: '#10b981',
          600: '#059669',
          700: '#047857',
        },
      },
      boxShadow: {
        card: '0 4px 24px -6px rgba(0, 0, 0, 0.08), 0 2px 8px -4px rgba(0, 0, 0, 0.04)',
        'card-hover': '0 8px 32px -8px rgba(0, 0, 0, 0.12), 0 4px 12px -6px rgba(0, 0, 0, 0.06)',
        mic: '0 12px 28px -8px rgba(239, 68, 68, 0.45)',
        'mic-ring': '0 0 0 10px rgba(239, 68, 68, 0.12)',
        item: '0 1px 3px rgba(0, 0, 0, 0.04)',
        modal: '0 24px 64px -16px rgba(0, 0, 0, 0.22)',
      },
      keyframes: {
        'fade-in': {
          from: { opacity: '0' },
          to: { opacity: '1' },
        },
        'scale-in': {
          from: { opacity: '0', transform: 'translateY(12px) scale(0.97)' },
          to: { opacity: '1', transform: 'translateY(0) scale(1)' },
        },
        'slide-down': {
          from: { opacity: '0', transform: 'translateY(-10px)' },
          to: { opacity: '1', transform: 'translateY(0)' },
        },
        'list-in': {
          from: { opacity: '0', transform: 'translateY(8px)' },
          to: { opacity: '1', transform: 'translateY(0)' },
        },
        'pulse-ring': {
          '0%': { transform: 'scale(1)', opacity: '0.6' },
          '100%': { transform: 'scale(1.8)', opacity: '0' },
        },
        'toggle-pop': {
          '0%': { transform: 'scale(0.85)', opacity: '0.4' },
          '60%': { transform: 'scale(1.08)', opacity: '1' },
          '100%': { transform: 'scale(1)' },
        },
        'confirm-pop': {
          '0%': { transform: 'scale(0.5) translateX(8px)', opacity: '0' },
          '55%': { transform: 'scale(1.12) translateX(0)', opacity: '1' },
          '100%': { transform: 'scale(1) translateX(0)', opacity: '1' },
        },
        'fly-to-trash': {
          '0%': { transform: 'translate(0, 0) scale(1) rotate(0deg)', opacity: '1' },
          '25%': { transform: 'translate(30px, -24px) scale(0.9) rotate(-6deg)', opacity: '0.9' },
          '100%': { transform: 'translate(160px, 36px) scale(0.08) rotate(-32deg)', opacity: '0' },
        },
      },
      animation: {
        'fade-in': 'fade-in 0.2s ease-out',
        'scale-in': 'scale-in 0.22s cubic-bezier(0.16, 1, 0.3, 1)',
        'slide-down': 'slide-down 0.18s ease-out',
        'list-in': 'list-in 0.28s cubic-bezier(0.16, 1, 0.3, 1) both',
        'pulse-ring': 'pulse-ring 1.6s ease-out infinite',
        'toggle-pop': 'toggle-pop 0.42s cubic-bezier(0.34, 1.56, 0.64, 1)',
        'confirm-pop': 'confirm-pop 0.42s cubic-bezier(0.34, 1.56, 0.64, 1)',
        'fly-to-trash': 'fly-to-trash 0.5s cubic-bezier(0.5, 0, 0.75, 0) forwards',
      },
    },
  },
  plugins: [],
};
