/** @type {import('tailwindcss').Config} */
export default {
    content: [
        "./index.html",
        "./src/**/*.{js,ts,jsx,tsx}",
    ],
    theme: {
        extend: {
            colors: {
                morocco: {
                    red: '#C1272D',
                    green: '#006233',
                    gold: '#FFD700',
                },
                urgent: {
                    critical: '#DC2626',
                    high: '#EA580C',
                    medium: '#EAB308',
                    low: '#22C55E',
                }
            },
            fontFamily: {
                arabic: ['Noto Sans Arabic', 'sans-serif'],
            },
            animation: {
                'pulse-slow': 'pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite',
                'flow': 'flow 2s ease-in-out infinite',
            },
            keyframes: {
                flow: {
                    '0%, 100%': { transform: 'translateX(0)' },
                    '50%': { transform: 'translateX(10px)' },
                }
            }
        },
    },
    plugins: [],
}
