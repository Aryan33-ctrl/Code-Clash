/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        // Near-black graphite & deep midnight navy foundation
        surface: {
          DEFAULT: '#06080f',
          50: '#0b1120',
          100: '#101829',
          200: '#182238',
          300: '#24324d',
          400: '#334566',
        },
        // Crisp white & cool grey text
        ink: {
          DEFAULT: '#f1f5f9',
          muted: '#94a3b8',
          dim: '#64748b',
        },
        // Primary accent: Electric Cyan
        cyan: {
          DEFAULT: '#00f0ff',
          soft: '#38f6ff',
          mid: '#06b6d4',
          deep: '#0891b2',
        },
        // Secondary accent: Neon Amber / Orange
        accent: {
          DEFAULT: '#ff8c00',
          soft: '#fbbf24',
          deep: '#d97706',
        },
        // Success: Emerald
        emerald: {
          DEFAULT: '#10b981',
          soft: '#34d399',
        },
        // Danger: Neon Red
        danger: {
          DEFAULT: '#ff3355',
          soft: '#fb7185',
        },
      },
      fontFamily: {
        display: ['Orbitron', 'Rajdhani', 'system-ui', 'sans-serif'],
        hud: ['Rajdhani', 'Inter', 'system-ui', 'sans-serif'],
        sans: ['Inter', 'system-ui', 'sans-serif'],
        mono: ['JetBrains Mono', 'Fira Code', 'monospace'],
      },
      boxShadow: {
        card: '0 8px 32px rgba(0, 0, 0, 0.55)',
        'cyan-glow': '0 0 24px rgba(0, 240, 255, 0.22)',
        'amber-glow': '0 0 24px rgba(255, 140, 0, 0.22)',
        'emerald-glow': '0 0 20px rgba(16, 185, 129, 0.22)',
        'danger-glow': '0 0 20px rgba(255, 51, 85, 0.22)',
        hud: 'inset 0 1px 0 rgba(255,255,255,0.06), 0 12px 40px rgba(0,0,0,0.6)',
      },
      keyframes: {
        'pulse-slow': {
          '0%, 100%': { opacity: '0.55' },
          '50%': { opacity: '1' },
        },
        'float-y': {
          '0%, 100%': { transform: 'translateY(0px)' },
          '50%': { transform: 'translateY(-6px)' },
        },
        shimmer: {
          '0%': { backgroundPosition: '-200% 0' },
          '100%': { backgroundPosition: '200% 0' },
        },
        'countdown-pop': {
          '0%': { transform: 'scale(1.35)', opacity: '0.2' },
          '35%': { transform: 'scale(0.98)', opacity: '1' },
          '100%': { transform: 'scale(1)', opacity: '1' },
        },
        'slide-up': {
          '0%': { transform: 'translateY(10px)', opacity: '0' },
          '100%': { transform: 'translateY(0)', opacity: '1' },
        },
      },
      animation: {
        'pulse-slow': 'pulse-slow 3.5s ease-in-out infinite',
        'float-y': 'float-y 5s ease-in-out infinite',
        shimmer: 'shimmer 2s linear infinite',
        'countdown-pop': 'countdown-pop 0.45s cubic-bezier(0.22, 1, 0.36, 1)',
        'slide-up': 'slide-up 0.25s cubic-bezier(0.22, 1, 0.36, 1)',
      },
    },
  },
  plugins: [],
};
