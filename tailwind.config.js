/** @type {import('tailwindcss').Config} */
export default {
  content: ['./src/renderer/**/*.{js,ts,jsx,tsx,html}'],
  theme: {
    extend: {
      colors: {
        'quadrant-urgent-important': '#EF4444',
        'quadrant-not-urgent-important': '#3B82F6',
        'quadrant-urgent-not-important': '#F97316',
        'quadrant-not-urgent-not-important': '#6B7280',
        'gray-750': '#2D3748',
      },
    },
  },
  plugins: [],
};
