// Bu dosyayı src/constants/Colors.ts olarak kaydedin

interface ColorPalette {
  primary: string;
  secondary:string;
  dark: string;
  success: string;
  white: string;
  background:string;
  warning:string;
  danger:string;
  gray: string;
  lightGray: string;
  card: string;
  border: string;
  text: string;
  textSecondary: string;
}

export const lightColors: ColorPalette = {
  primary: '#007AFF',      
  secondary: '#808080',
  dark: '#1C1C1E',         
  success: '#34C759',      
  background: '#F9F9F9',
  white: '#FFFFFF',
  warning: '#FFC107',
  danger: '#DC3545',
  gray: '#8E8E93',
  lightGray: '#D1D1D6',
  card: '#FFFFFF',
  border: '#E5E5EA',
  text: '#1C1C1E',
  textSecondary: '#8E8E93',
};

export const darkColors: ColorPalette = {
  primary: '#0A84FF',      
  secondary: '#98989D',
  dark: '#FFFFFF',         // Reversed for dark mode: dark is white
  success: '#32D74B',      
  background: '#000000',
  white: '#1C1C1E',        // Reversed for dark mode: white is dark
  warning: '#FFD60A',
  danger: '#FF453A',
  gray: '#8E8E93',
  lightGray: '#3A3A3C',
  card: '#1C1C1E',
  border: '#38383A',
  text: '#FFFFFF',
  textSecondary: '#EBEBF5',
};

// Default export for backward compatibility
export default lightColors;