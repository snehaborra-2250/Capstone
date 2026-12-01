import { BarcodeFormat, CodeCategory, InputType } from '../models/Code.js';

export function asCleanString(value: unknown, maxLen = 2048): string | null {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  if (!trimmed || trimmed.length > maxLen) return null;
  return trimmed;
}

export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) && email.length <= 160;
}

export function isValidHexColor(color: unknown, fallback: string): string {
  if (typeof color === 'string' && /^#[0-9a-fA-F]{6}$/.test(color.trim())) {
    return color.trim();
  }
  return fallback;
}

export function isSafeHttpUrl(urlStr: string): boolean {
  try {
    const parsed = new URL(urlStr);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export function isSafePublicDestination(urlStr: string): boolean {
  if (urlStr.startsWith('/api/media/')) {
    return true;
  }
  try {
    const parsed = new URL(urlStr);
    return (
      parsed.protocol === 'http:' ||
      parsed.protocol === 'https:' ||
      parsed.protocol === 'mailto:' ||
      parsed.protocol === 'tel:'
    );
  } catch {
    return false;
  }
}

function validateEan13CheckDigit(digits: string): boolean {
  if (digits.length === 12) return true; // JsBarcode calculates 13th check digit automatically
  if (digits.length !== 13) return false;
  let sum = 0;
  for (let i = 0; i < 12; i++) {
    const num = Number(digits[i]);
    sum += i % 2 === 0 ? num : num * 3;
  }
  const expected = (10 - (sum % 10)) % 10;
  return Number(digits[12]) === expected;
}

function validateUpcCheckDigit(digits: string): boolean {
  if (digits.length === 11) return true; // JsBarcode calculates 12th check digit automatically
  if (digits.length !== 12) return false;
  let oddSum = 0;
  let evenSum = 0;
  for (let i = 0; i < 11; i++) {
    const num = Number(digits[i]);
    if (i % 2 === 0) oddSum += num;
    else evenSum += num;
  }
  const total = oddSum * 3 + evenSum;
  const expected = (10 - (total % 10)) % 10;
  return Number(digits[11]) === expected;
}

export function validateBarcodeContent(
  format: BarcodeFormat,
  content: string
): { valid: boolean; error?: string } {
  switch (format) {
    case 'CODE128': {
      if (content.length < 1 || content.length > 80) {
        return { valid: false, error: 'CODE128 content must be 1 to 80 characters.' };
      }
      if (!/^[\x20-\x7E]+$/.test(content)) {
        return { valid: false, error: 'CODE128 supports standard printable ASCII characters only.' };
      }
      return { valid: true };
    }
    case 'CODE39': {
      if (content.length < 1 || content.length > 40) {
        return { valid: false, error: 'CODE39 content must be 1 to 40 characters.' };
      }
      if (!/^[A-Z0-9\-. $/+%]+$/.test(content)) {
        return {
          valid: false,
          error: 'CODE39 supports uppercase A-Z, 0-9, spaces, and - . $ / + % only.',
        };
      }
      return { valid: true };
    }
    case 'EAN13': {
      if (!/^\d{12,13}$/.test(content)) {
        return { valid: false, error: 'EAN-13 requires exactly 12 or 13 numeric digits.' };
      }
      if (!validateEan13CheckDigit(content)) {
        return { valid: false, error: 'EAN-13 13th digit check digit is invalid.' };
      }
      return { valid: true };
    }
    case 'UPC': {
      if (!/^\d{11,12}$/.test(content)) {
        return { valid: false, error: 'UPC-A requires exactly 11 or 12 numeric digits.' };
      }
      if (!validateUpcCheckDigit(content)) {
        return { valid: false, error: 'UPC-A 12th digit check digit is invalid.' };
      }
      return { valid: true };
    }
    case 'ITF': {
      if (!/^\d{2,40}$/.test(content) || content.length % 2 !== 0) {
        return {
          valid: false,
          error: 'ITF requires an even number of numeric digits (2 to 40 digits).',
        };
      }
      return { valid: true };
    }
    default:
      return { valid: false, error: 'Unsupported barcode format.' };
  }
}

export function validateQrContent(
  inputType: InputType,
  content: string,
  imageUrl?: string
): { valid: boolean; error?: string } {
  if (inputType === 'url') {
    if (!isSafeHttpUrl(content)) {
      return { valid: false, error: 'Please enter a valid http:// or https:// website URL.' };
    }
  } else if (inputType === 'email') {
    const rawEmail = content.startsWith('mailto:') ? content.slice(7).split('?')[0] : content;
    if (!isValidEmail(rawEmail)) {
      return { valid: false, error: 'Please enter a valid email address.' };
    }
  } else if (inputType === 'phone') {
    const rawPhone = content.startsWith('tel:') ? content.slice(4) : content;
    if (!/^[+\d\s().-]{6,24}$/.test(rawPhone)) {
      return { valid: false, error: 'Please enter a valid phone number.' };
    }
  } else if (inputType === 'image') {
    const candidate = imageUrl || content;
    if (!candidate || (!isSafeHttpUrl(candidate) && !candidate.startsWith('/api/media/'))) {
      return { valid: false, error: 'Please upload a valid image first.' };
    }
  } else if (content.length < 1 || content.length > 2048) {
    return { valid: false, error: 'QR content must be between 1 and 2048 characters.' };
  }
  return { valid: true };
}

export function validateCategoryAndInput(
  category: unknown,
  inputType: unknown,
  format: unknown
): category is CodeCategory {
  if (category === 'barcode') {
    const validFormats = ['CODE128', 'CODE39', 'EAN13', 'UPC', 'ITF'];
    const validInputs: InputType[] = ['text', 'numeric', 'product'];
    return (
      typeof format === 'string' &&
      validFormats.includes(format) &&
      typeof inputType === 'string' &&
      validInputs.includes(inputType as InputType)
    );
  }
  if (category === 'qrcode') {
    const validInputs: InputType[] = ['text', 'url', 'image', 'email', 'phone', 'contact'];
    return (
      format === 'QR' &&
      typeof inputType === 'string' &&
      validInputs.includes(inputType as InputType)
    );
  }
  return false;
}

export function detectImageExtension(buffer: Buffer): 'png' | 'jpg' | 'webp' | null {
  if (buffer.length < 12) return null;
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47
  ) {
    return 'png';
  }
  // JPEG: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return 'jpg';
  }
  // WEBP: RIFF....WEBP
  if (
    buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buffer.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return 'webp';
  }
  return null;
}
