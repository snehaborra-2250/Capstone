import { v2 as cloudinary } from 'cloudinary';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';

const UPLOAD_DIR = path.resolve(process.cwd(), '.data', 'uploads');

export function isCloudinaryConfigured(): boolean {
  return Boolean(
    process.env.CLOUDINARY_CLOUD_NAME?.trim() &&
      process.env.CLOUDINARY_API_KEY?.trim() &&
      process.env.CLOUDINARY_API_SECRET?.trim()
  );
}

function configureCloudinary() {
  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME?.trim(),
    api_key: process.env.CLOUDINARY_API_KEY?.trim(),
    api_secret: process.env.CLOUDINARY_API_SECRET?.trim(),
    secure: true,
  });
}

export async function uploadImageAsset(
  buffer: Buffer,
  ext: 'png' | 'jpg' | 'webp'
): Promise<{ imageUrl: string; storage: 'cloudinary' | 'local' }> {
  if (isCloudinaryConfigured()) {
    configureCloudinary();
    const secureUrl = await new Promise<string>((resolve, reject) => {
      const stream = cloudinary.uploader.upload_stream(
        {
          folder: 'barcodex-qr',
          resource_type: 'image',
          allowed_formats: ['png', 'jpg', 'jpeg', 'webp'],
        },
        (error, result) => {
          if (error || !result?.secure_url) {
            reject(error || new Error('Cloudinary upload returned no URL'));
            return;
          }
          resolve(result.secure_url);
        }
      );
      stream.end(buffer);
    });
    return { imageUrl: secureUrl, storage: 'cloudinary' };
  }

  // Local fallback storage with strict path confinement when Cloudinary env vars are unset
  await fs.promises.mkdir(UPLOAD_DIR, { recursive: true });
  const filename = `${crypto.randomUUID()}.${ext}`;
  const resolvedPath = path.resolve(UPLOAD_DIR, filename);
  if (!resolvedPath.startsWith(UPLOAD_DIR + path.sep)) {
    throw new Error('Invalid upload destination path');
  }
  await fs.promises.writeFile(resolvedPath, buffer);
  return { imageUrl: `/api/media/${filename}`, storage: 'local' };
}

export function resolveLocalMediaPath(filename: string): string | null {
  if (!/^[0-9a-f-]{36}\.(png|jpg|webp)$/i.test(filename)) {
    return null;
  }
  const resolvedPath = path.resolve(UPLOAD_DIR, filename);
  if (!resolvedPath.startsWith(UPLOAD_DIR + path.sep)) {
    return null;
  }
  return resolvedPath;
}
