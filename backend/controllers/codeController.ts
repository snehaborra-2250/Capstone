import crypto from 'crypto';
import { Request, Response } from 'express';
import fs from 'fs';
import jwt from 'jsonwebtoken';
import { resolveLocalMediaPath, uploadImageAsset } from '../config/cloudinary.js';
import { AuthRequest, extractAuthToken, getJwtSecret } from '../middleware/auth.js';
import { BarcodeFormat, CodeFormat, ICodeCustomization, InputType } from '../models/Code.js';
import {
  createCodeRecord,
  findUserCodeById,
  isLocalMediaActive,
  listUserCodes,
  softDeleteUserCode,
} from '../utils/dataStore.js';
import { computeExpiryDate, validateExpiryDays } from '../utils/expiry.js';
import {
  asCleanString,
  detectImageExtension,
  isValidHexColor,
  validateBarcodeContent,
  validateCategoryAndInput,
  validateQrContent,
} from '../utils/validation.js';

function sanitizeCustomization(raw: unknown): ICodeCustomization {
  if (!raw || typeof raw !== 'object') return {};
  const obj = raw as Record<string, unknown>;
  const clean: ICodeCustomization = {
    foregroundColor: isValidHexColor(obj.foregroundColor, '#0F172A'),
    backgroundColor: isValidHexColor(obj.backgroundColor, '#FFFFFF'),
  };

  if (typeof obj.width === 'number' && Number.isFinite(obj.width)) {
    clean.width = Math.min(4, Math.max(1, obj.width));
  }
  if (typeof obj.height === 'number' && Number.isFinite(obj.height)) {
    clean.height = Math.min(200, Math.max(40, Math.round(obj.height)));
  }
  if (typeof obj.displayValue === 'boolean') {
    clean.displayValue = obj.displayValue;
  }
  if (typeof obj.size === 'number' && Number.isFinite(obj.size)) {
    clean.size = Math.min(512, Math.max(128, Math.round(obj.size)));
  }
  if (
    typeof obj.errorCorrectionLevel === 'string' &&
    ['L', 'M', 'Q', 'H'].includes(obj.errorCorrectionLevel)
  ) {
    clean.errorCorrectionLevel = obj.errorCorrectionLevel as 'L' | 'M' | 'Q' | 'H';
  }
  if (
    typeof obj.logoDataUrl === 'string' &&
    obj.logoDataUrl.startsWith('data:image/') &&
    obj.logoDataUrl.length <= 200_000
  ) {
    // Allow only safe raster data URLs (PNG/JPEG/WEBP) for embedded QR center logo
    if (/^data:image\/(png|jpeg|jpg|webp);base64,[A-Za-z0-9+/=]+$/.test(obj.logoDataUrl)) {
      clean.logoDataUrl = obj.logoDataUrl;
    }
  }

  return clean;
}

export async function createCode(req: AuthRequest, res: Response): Promise<void> {
  if (!req.user) {
    res.status(401).json({ error: 'Unauthorized.' });
    return;
  }

  const title = asCleanString(req.body?.title, 120);
  const codeCategory = req.body?.codeCategory;
  const inputType = req.body?.inputType;
  const format = req.body?.format;
  const content = asCleanString(req.body?.content, 2048);
  const imageUrl =
    typeof req.body?.imageUrl === 'string' ? req.body.imageUrl.trim().slice(0, 1024) : '';
  const expiresInDays = validateExpiryDays(req.body?.expiresInDays);

  if (!title) {
    res.status(400).json({ error: 'Please provide a title for this code.' });
    return;
  }
  if (!validateCategoryAndInput(codeCategory, inputType, format)) {
    res.status(400).json({ error: 'Invalid code category, input type, or format.' });
    return;
  }
  if (!content) {
    res.status(400).json({ error: 'Code content is required.' });
    return;
  }
  if (!expiresInDays) {
    res.status(400).json({ error: 'Expiration period must be 1, 7, or 30 days.' });
    return;
  }

  if (codeCategory === 'barcode') {
    const check = validateBarcodeContent(format as BarcodeFormat, content);
    if (!check.valid) {
      res.status(400).json({ error: check.error });
      return;
    }
  } else {
    const check = validateQrContent(inputType as InputType, content, imageUrl);
    if (!check.valid) {
      res.status(400).json({ error: check.error });
      return;
    }
  }

  const createdAt = new Date();
  const expiresAt = computeExpiryDate(createdAt, expiresInDays);
  const publicId = crypto.randomBytes(6).toString('hex');
  const customization = sanitizeCustomization(req.body?.customization);

  const code = await createCodeRecord({
    userId: req.user.id,
    title,
    codeCategory,
    inputType: inputType as InputType,
    content,
    format: format as CodeFormat,
    imageUrl: inputType === 'image' ? imageUrl || content : '',
    publicId,
    createdAt: createdAt.toISOString(),
    expiresAt: expiresAt.toISOString(),
    expiresInDays,
    status: 'Active',
    customization,
  });

  res.status(201).json({ code });
}

export async function getCodes(req: AuthRequest, res: Response): Promise<void> {
  if (!req.user) {
    res.status(401).json({ error: 'Unauthorized.' });
    return;
  }

  let codes = await listUserCodes(req.user.id);

  const category = typeof req.query.category === 'string' ? req.query.category : '';
  const status = typeof req.query.status === 'string' ? req.query.status : '';
  const format = typeof req.query.format === 'string' ? req.query.format : '';
  const search = typeof req.query.search === 'string' ? req.query.search.trim().toLowerCase() : '';
  const sort = typeof req.query.sort === 'string' ? req.query.sort : 'newest';

  if (category === 'barcode' || category === 'qrcode') {
    codes = codes.filter((c) => c.codeCategory === category);
  }
  if (status === 'Active' || status === 'Expired') {
    codes = codes.filter((c) => c.status === status);
  }
  if (format && format !== 'all') {
    codes = codes.filter((c) => c.format === format);
  }
  if (search) {
    codes = codes.filter(
      (c) =>
        c.title.toLowerCase().includes(search) ||
        c.content.toLowerCase().includes(search) ||
        c.format.toLowerCase().includes(search) ||
        c.publicId.toLowerCase().includes(search)
    );
  }

  codes.sort((a, b) => {
    if (sort === 'oldest') {
      return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
    }
    if (sort === 'expiring-soon') {
      return new Date(a.expiresAt).getTime() - new Date(b.expiresAt).getTime();
    }
    if (sort === 'title') {
      return a.title.localeCompare(b.title);
    }
    return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
  });

  res.json({ codes });
}

export async function getCodeById(req: AuthRequest, res: Response): Promise<void> {
  if (!req.user) {
    res.status(401).json({ error: 'Unauthorized.' });
    return;
  }

  const id = String(req.params.id || '');
  const code = await findUserCodeById(id, req.user.id);
  if (!code || code.status === 'Deleted') {
    res.status(404).json({ error: 'Code not found.' });
    return;
  }

  res.json({ code });
}

export async function deleteCode(req: AuthRequest, res: Response): Promise<void> {
  if (!req.user) {
    res.status(401).json({ error: 'Unauthorized.' });
    return;
  }

  const id = String(req.params.id || '');
  const deleted = await softDeleteUserCode(id, req.user.id);
  if (!deleted) {
    res.status(404).json({ error: 'Code not found or already deleted.' });
    return;
  }

  res.json({ message: 'Code deleted and public link disabled.', id: deleted.id });
}

export async function getDashboardStats(req: AuthRequest, res: Response): Promise<void> {
  if (!req.user) {
    res.status(401).json({ error: 'Unauthorized.' });
    return;
  }

  const codes = await listUserCodes(req.user.id);

  const totalCodes = codes.length;
  const totalBarcodes = codes.filter((c) => c.codeCategory === 'barcode').length;
  const totalQrCodes = codes.filter((c) => c.codeCategory === 'qrcode').length;
  const activeCodes = codes.filter((c) => c.status === 'Active').length;
  const expiredCodes = codes.filter((c) => c.status === 'Expired').length;

  // Build last 7 days activity series
  const now = new Date();
  const dailyMap = new Map<string, { date: string; barcodes: number; qrcodes: number }>();
  for (let i = 6; i >= 0; i--) {
    const d = new Date(now);
    d.setDate(now.getDate() - i);
    const key = d.toISOString().slice(0, 10);
    const label = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    dailyMap.set(key, { date: label, barcodes: 0, qrcodes: 0 });
  }

  for (const code of codes) {
    const dayKey = code.createdAt.slice(0, 10);
    const bucket = dailyMap.get(dayKey);
    if (bucket) {
      if (code.codeCategory === 'barcode') bucket.barcodes += 1;
      else bucket.qrcodes += 1;
    }
  }

  const formatCountsMap = new Map<string, number>();
  for (const code of codes) {
    formatCountsMap.set(code.format, (formatCountsMap.get(code.format) || 0) + 1);
  }
  const formatBreakdown = Array.from(formatCountsMap.entries()).map(([format, count]) => ({
    format,
    count,
  }));

  res.json({
    stats: {
      totalCodes,
      totalBarcodes,
      totalQrCodes,
      activeCodes,
      expiredCodes,
    },
    dailyActivity: Array.from(dailyMap.values()),
    formatBreakdown,
    recentCodes: codes.slice(0, 6),
  });
}

export async function uploadImage(req: AuthRequest, res: Response): Promise<void> {
  if (!req.user) {
    res.status(401).json({ error: 'Unauthorized.' });
    return;
  }

  const file = req.file;
  if (!file || !file.buffer) {
    res.status(400).json({ error: 'Please select an image file to upload.' });
    return;
  }

  const ext = detectImageExtension(file.buffer);
  if (!ext) {
    res.status(400).json({
      error: 'Unsupported or invalid image format. Allowed formats: PNG, JPG, WEBP.',
    });
    return;
  }

  const uploaded = await uploadImageAsset(file.buffer, ext);
  res.status(201).json(uploaded);
}

export async function serveLocalMedia(req: Request, res: Response): Promise<void> {
  const filename = String(req.params.filename || '');
  const resolvedPath = resolveLocalMediaPath(filename);
  if (!resolvedPath || !fs.existsSync(resolvedPath)) {
    res.status(404).json({ error: 'Image unavailable.' });
    return;
  }

  const active = await isLocalMediaActive(filename);
  if (!active) {
    // Allow authenticated creator to preview draft uploads before saving
    const { token } = extractAuthToken(req);
    let isAuthenticatedUser = false;
    if (token) {
      try {
        jwt.verify(token, getJwtSecret());
        isAuthenticatedUser = true;
      } catch {
        isAuthenticatedUser = false;
      }
    }
    if (!isAuthenticatedUser) {
      res.status(410).json({ error: 'This code media is unavailable or expired.' });
      return;
    }
  }

  res.setHeader('Cache-Control', 'no-store');
  res.sendFile(resolvedPath);
}
