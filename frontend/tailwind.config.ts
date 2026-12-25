/** @type {import('tailwindcss').Config} */
const config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        yara: {
          black: "#1E3A8A",
          royal: "#1E3A8A",
          "royal-dark": "#152C6B",
          ink: "#4B5563",
          cream: "#FFF7E6",
          "cream-soft": "#FFFBF2",
          gold: "#F2C14E",
          amber: "#F2C14E",
          mint: "#2EC4B6",
          surface: "#FFFBF2",
          border: "#F1E6CE",
        },
      },
      fontFamily: {
        sans: ["Inter", "ui-sans-serif", "system-ui", "-apple-system", "Segoe UI", "Roboto", "sans-serif"],
      },
      boxShadow: {
        card: "0 10px 30px -12px rgba(15, 23, 42, 0.14)",
        float: "0 18px 40px -16px rgba(15, 23, 42, 0.22)",
      },
    },
  },
  plugins: [],
};

export default config;
