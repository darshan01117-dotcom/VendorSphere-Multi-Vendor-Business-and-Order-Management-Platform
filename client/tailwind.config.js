/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./labs.html",
    "./src/**/*.{js,jsx}",
    "../learning-labs/**/*.{js,jsx}",
  ],
  theme: {
    extend: {
      colors: {
        navy: {
          950: "#0f172a",
          900: "#162033",
          800: "#1e293b",
          700: "#334155",
        },
        brand: {
          50: "#eff6ff",
          100: "#dbeafe",
          500: "#3b82f6",
          600: "#2563eb",
          700: "#1d4ed8",
        },
      },
      boxShadow: {
        card: "0 1px 3px 0 rgba(15, 23, 42, 0.06), 0 1px 2px -1px rgba(15, 23, 42, 0.06)",
      },
    },
  },
  plugins: [],
};
