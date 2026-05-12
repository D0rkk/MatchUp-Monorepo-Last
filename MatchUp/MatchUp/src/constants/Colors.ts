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

const colors: ColorPalette = {
  // Proje Tanımınız minimal UI tasarımına vurgu yapıyor, 
  // bu nedenle buraya güçlü, spor temalı renkler seçelim
  primary: '#007AFF',      // Mavi (Ana vurgu rengi)
  secondary: '#808080',
  dark: '#1C1C1E',         // Koyu Gri/Siyah
  success: '#34C759',      // Yeşil (Başarılı işlemler için)
  background:'#F9F9F9',
  white: '#FFFFFF',
  warning:'#FFC107',
  danger:'#DC3545',
  gray: '#8E8E93',
  lightGray: '#D1D1D6',
  card: '#FFFFFF',
  border: '#E5E5EA',
  text: '#1C1C1E',
  textSecondary: '#8E8E93',
};

export default colors;