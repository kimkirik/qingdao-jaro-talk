/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Pretendard Variable"', 'Pretendard', '-apple-system', 'BlinkMacSystemFont', '"Apple SD Gothic Neo"', '"Noto Sans KR"', 'system-ui', 'sans-serif'],
        zh: ['"PingFang SC"', '"Hiragino Sans GB"', '"Noto Sans SC"', '"Microsoft YaHei"', 'sans-serif'],
      },
      colors: {
        ink: { DEFAULT: '#191F28', 2: '#333D4B', 3: '#6B7684', 4: '#8B95A1', 5: '#B0B8C1' },
        line: '#F2F4F6',
        canvas: '#F7F8FA',
        brand: { DEFAULT: '#3182F6', soft: '#E8F3FF', deep: '#1B64DA' },
      },
      boxShadow: {
        card: '0 1px 2px rgba(0,0,0,0.04), 0 8px 24px rgba(0,0,0,0.04)',
      },
    },
  },
  plugins: [],
};
