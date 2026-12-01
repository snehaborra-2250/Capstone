import mongoose, { Document, Schema } from 'mongoose';

export type CodeCategory = 'barcode' | 'qrcode';
export type CodeStatus = 'Active' | 'Expired' | 'Deleted';
export type BarcodeFormat = 'CODE128' | 'CODE39' | 'EAN13' | 'UPC' | 'ITF';
export type CodeFormat = BarcodeFormat | 'QR';
export type InputType =
  | 'text'
  | 'numeric'
  | 'product'
  | 'url'
  | 'image'
  | 'email'
  | 'phone'
  | 'contact';

export interface ICodeCustomization {
  foregroundColor?: string;
  backgroundColor?: string;
  width?: number;
  height?: number;
  displayValue?: boolean;
  size?: number;
  errorCorrectionLevel?: 'L' | 'M' | 'Q' | 'H';
  logoDataUrl?: string;
}

export interface ICode extends Document {
  userId: mongoose.Types.ObjectId | string;
  title: string;
  codeCategory: CodeCategory;
  inputType: InputType;
  content: string;
  format: CodeFormat;
  imageUrl?: string;
  publicId: string;
  createdAt: Date;
  expiresAt: Date;
  expiresInDays: 1 | 7 | 30;
  status: CodeStatus;
  customization: ICodeCustomization;
}

const CodeSchema = new Schema<ICode>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
      minlength: 1,
      maxlength: 120,
    },
    codeCategory: {
      type: String,
      enum: ['barcode', 'qrcode'],
      required: true,
      index: true,
    },
    inputType: {
      type: String,
      enum: ['text', 'numeric', 'product', 'url', 'image', 'email', 'phone', 'contact'],
      required: true,
    },
    content: {
      type: String,
      required: true,
      maxlength: 2048,
    },
    format: {
      type: String,
      enum: ['CODE128', 'CODE39', 'EAN13', 'UPC', 'ITF', 'QR'],
      required: true,
    },
    imageUrl: {
      type: String,
      default: '',
      maxlength: 1024,
    },
    publicId: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    createdAt: {
      type: Date,
      default: Date.now,
      index: true,
    },
    expiresAt: {
      type: Date,
      required: true,
      index: true,
    },
    expiresInDays: {
      type: Number,
      enum: [1, 7, 30],
      required: true,
    },
    status: {
      type: String,
      enum: ['Active', 'Expired', 'Deleted'],
      default: 'Active',
      index: true,
    },
    customization: {
      type: Schema.Types.Mixed,
      default: {},
    },
  },
  {
    versionKey: false,
  }
);

CodeSchema.index({ userId: 1, createdAt: -1 });
CodeSchema.index({ userId: 1, status: 1 });

export const CodeModel =
  mongoose.models.Code || mongoose.model<ICode>('Code', CodeSchema);
