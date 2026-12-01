export type CodeCategory = 'barcode' | 'qrcode';
export type CodeStatus = 'Active' | 'Expired' | 'Deleted';
export type BarcodeFormat = 'CODE128' | 'CODE39' | 'EAN13' | 'UPC' | 'ITF';
export type CodeFormat = BarcodeFormat | 'QR';
export type QRInputType = 'text' | 'url' | 'image' | 'email' | 'phone' | 'contact';
export type BarcodeInputType = 'text' | 'numeric' | 'product';
export type InputType = QRInputType | BarcodeInputType;
export type ExpiryDays = 1 | 7 | 30;

export interface User {
  id: string;
  name: string;
  email: string;
  createdAt: string;
}

export interface CodeCustomization {
  foregroundColor?: string;
  backgroundColor?: string;
  width?: number;
  height?: number;
  displayValue?: boolean;
  size?: number;
  errorCorrectionLevel?: 'L' | 'M' | 'Q' | 'H';
  logoDataUrl?: string;
}

export interface CodeItem {
  id: string;
  userId: string;
  title: string;
  codeCategory: CodeCategory;
  inputType: InputType;
  content: string;
  format: CodeFormat;
  imageUrl?: string;
  publicId: string;
  createdAt: string;
  expiresAt: string;
  expiresInDays: ExpiryDays;
  status: CodeStatus;
  customization: CodeCustomization;
}

export interface DashboardStatsResponse {
  stats: {
    totalCodes: number;
    totalBarcodes: number;
    totalQrCodes: number;
    activeCodes: number;
    expiredCodes: number;
  };
  dailyActivity: Array<{
    date: string;
    barcodes: number;
    qrcodes: number;
  }>;
  formatBreakdown: Array<{
    format: string;
    count: number;
  }>;
  recentCodes: CodeItem[];
}

export interface PublicCodeResponse {
  status: 'active' | 'expired' | 'deleted';
  message?: string;
  expiresAt?: string;
  code?: {
    publicId: string;
    title: string;
    codeCategory: CodeCategory;
    inputType: InputType;
    content: string;
    format: CodeFormat;
    imageUrl?: string;
    customization: CodeCustomization;
    createdAt: string;
    expiresAt: string;
  };
}
