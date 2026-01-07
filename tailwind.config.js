/** @type {import('tailwindcss').Config} */
module.exports = {
    content: [
        "./app/**/*.{js,ts,jsx,tsx,mdx}",
        "./components/**/*.{js,ts,jsx,tsx,mdx}",
    ],
    theme: {
        extend: {
        colors: {
                'sci-blue': '#7AB8E1', 
                'sci-dark': '#333333',
            },
        },
    },
    plugins: [],
}