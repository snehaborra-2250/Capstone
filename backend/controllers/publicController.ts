import { Request, Response } from 'express';
import { findCodeByPublicId } from '../utils/dataStore.js';
import { isExpiredTimestamp } from '../utils/expiry.js';
import { isSafePublicDestination } from '../utils/validation.js';

export async function getPublicCode(req: Request, res: Response): Promise<void> {
  const publicId = String(req.params.publicId || '').trim();
  if (!/^[a-zA-Z0-9_-]{6,32}$/.test(publicId)) {
    res.status(404).json({
      status: 'deleted',
      message: 'This code is unavailable',
    });
    return;
  }

  const code = await findCodeByPublicId(publicId);
  if (!code || code.status === 'Deleted') {
    res.status(404).json({
      status: 'deleted',
      message: 'This code is unavailable',
    });
    return;
  }

  if (code.status === 'Expired' || isExpiredTimestamp(code.expiresAt)) {
    res.status(410).json({
      status: 'expired',
      message: 'This code has expired',
      expiresAt: code.expiresAt,
    });
    return;
  }

  const safeImageUrl =
    code.imageUrl && isSafePublicDestination(code.imageUrl) ? code.imageUrl : '';

  res.json({
    status: 'active',
    code: {
      publicId: code.publicId,
      title: code.title,
      codeCategory: code.codeCategory,
      inputType: code.inputType,
      content: code.content,
      format: code.format,
      imageUrl: safeImageUrl,
      customization: code.customization,
      createdAt: code.createdAt,
      expiresAt: code.expiresAt,
    },
  });
}
