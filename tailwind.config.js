/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './index.html',
    './src/**/*.{js,ts,jsx,tsx}'
  ],
  theme: {
    extend: {
      colors: {
        // Couleurs de base et corrections PostCSS (border, input, etc.)
        border: "hsl(217, 19%, 27%)",
        input: "hsl(217, 19%, 27%)",
        ring: "#D4AF37",
        background: "#050A18",
        foreground: "#F3E5AB",

        // Correction spécifique pour l'erreur "border-primary"
        primary: {
          DEFAULT: "#D4AF37",
          foreground: "#050A18",
        },

        // Définition spécifique pour votre design Luxury
        'midnight-card': "#1C1F26", 
        
        card: {
          DEFAULT: "#1C1F26",
          foreground: "#F3E5AB",
        },
        
        // La couleur Or Signature et ses variantes
        gold: {
          DEFAULT: "#D4AF37",
          dark: "#B8860B",
          light: "#F3E5AB",
        },
      },
      fontFamily: {
        // Répare l'erreur font-display
        display: ['DM Sans', 'sans-serif'],
        sans: ['Inter', 'Manrope', 'sans-serif'],
        mono: ['JetBrains Mono', 'monospace'],
      },
      // Ajout d'animations pour le côté "Luxury"
      animation: {
        'pulse-slow': 'pulse 4s cubic-bezier(0.4, 0, 0.6, 1) infinite',
      }
    },
  },
  plugins: [],
};