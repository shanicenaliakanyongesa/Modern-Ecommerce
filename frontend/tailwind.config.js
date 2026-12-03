/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: "#17243a",
        accent: "#13866d",
        "accent-dark": "#0e6f5a",
        mint: "#e9f3ef",
        paper: "#f8f8f5",
      },
    },
  },
  plugins: [],
};
