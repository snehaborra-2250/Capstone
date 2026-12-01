import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { isMongoConnected } from '../config/db.js';
import {
  CodeCategory,
  CodeFormat,
  CodeModel,
  CodeStatus,
  ICodeCustomization,
  InputType,
} from '../models/Code.js';
import { UserModel } from '../models/User.js';
import { isExpiredTimestamp } from './expiry.js';

export interface UserRecord {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
  createdAt: string;
}

export interface CodeRecord {
  id: string;
  userId: string;
  title: string;
  codeCategory: CodeCategory;
  inputType: InputType;
  content: string;
  format: CodeFormat;
  imageUrl: string;
  publicId: string;
  createdAt: string;
  expiresAt: string;
  expiresInDays: 1 | 7 | 30;
  status: CodeStatus;
  customization: ICodeCustomization;
}

interface LocalDbShape {
  users: UserRecord[];
  codes: CodeRecord[];
}

const LOCAL_DB_PATH = path.resolve(process.cwd(), '.data', 'barcodex-db.json');

async function readLocalDb(): Promise<LocalDbShape> {
  try {
    const raw = await fs.promises.readFile(LOCAL_DB_PATH, 'utf-8');
    const parsed = JSON.parse(raw) as LocalDbShape;
    return {
      users: Array.isArray(parsed.users) ? parsed.users : [],
      codes: Array.isArray(parsed.codes) ? parsed.codes : [],
    };
  } catch {
    return { users: [], codes: [] };
  }
}

async function writeLocalDb(data: LocalDbShape): Promise<void> {
  await fs.promises.mkdir(path.dirname(LOCAL_DB_PATH), { recursive: true });
  const tmpPath = `${LOCAL_DB_PATH}.tmp`;
  await fs.promises.writeFile(tmpPath, JSON.stringify(data, null, 2), 'utf-8');
  await fs.promises.rename(tmpPath, LOCAL_DB_PATH);
}

function mapMongoUser(doc: {
  _id: unknown;
  name: string;
  email: string;
  passwordHash: string;
  createdAt: Date;
}): UserRecord {
  return {
    id: String(doc._id),
    name: doc.name,
    email: doc.email,
    passwordHash: doc.passwordHash,
    createdAt: new Date(doc.createdAt).toISOString(),
  };
}

function mapMongoCode(doc: {
  _id: unknown;
  userId: unknown;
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
  customization?: ICodeCustomization;
}): CodeRecord {
  return {
    id: String(doc._id),
    userId: String(doc.userId),
    title: doc.title,
    codeCategory: doc.codeCategory,
    inputType: doc.inputType,
    content: doc.content,
    format: doc.format,
    imageUrl: doc.imageUrl || '',
    publicId: doc.publicId,
    createdAt: new Date(doc.createdAt).toISOString(),
    expiresAt: new Date(doc.expiresAt).toISOString(),
    expiresInDays: doc.expiresInDays,
    status: doc.status,
    customization: doc.customization || {},
  };
}

export async function findUserByEmail(email: string): Promise<UserRecord | null> {
  const normalized = email.trim().toLowerCase();
  if (isMongoConnected()) {
    const doc = await UserModel.findOne({ email: normalized }).lean();
    return doc ? mapMongoUser(doc as never) : null;
  }
  const db = await readLocalDb();
  return db.users.find((u) => u.email === normalized) || null;
}

export async function findUserById(id: string): Promise<UserRecord | null> {
  if (isMongoConnected()) {
    const doc = await UserModel.findById(id).lean();
    return doc ? mapMongoUser(doc as never) : null;
  }
  const db = await readLocalDb();
  return db.users.find((u) => u.id === id) || null;
}

export async function createUser(input: {
  name: string;
  email: string;
  passwordHash: string;
}): Promise<UserRecord> {
  const normalizedEmail = input.email.trim().toLowerCase();
  if (isMongoConnected()) {
    const doc = await UserModel.create({
      name: input.name.trim(),
      email: normalizedEmail,
      passwordHash: input.passwordHash,
    });
    return mapMongoUser(doc);
  }
  const db = await readLocalDb();
  const user: UserRecord = {
    id: crypto.randomUUID(),
    name: input.name.trim(),
    email: normalizedEmail,
    passwordHash: input.passwordHash,
    createdAt: new Date().toISOString(),
  };
  db.users.push(user);
  await writeLocalDb(db);
  return user;
}

export async function updateUserById(
  id: string,
  updates: { name?: string; passwordHash?: string }
): Promise<UserRecord | null> {
  if (isMongoConnected()) {
    const doc = await UserModel.findByIdAndUpdate(
      id,
      { $set: updates },
      { new: true }
    ).lean();
    return doc ? mapMongoUser(doc as never) : null;
  }
  const db = await readLocalDb();
  const idx = db.users.findIndex((u) => u.id === id);
  if (idx === -1) return null;
  if (updates.name !== undefined) db.users[idx].name = updates.name;
  if (updates.passwordHash !== undefined) db.users[idx].passwordHash = updates.passwordHash;
  await writeLocalDb(db);
  return db.users[idx];
}

export async function createCodeRecord(
  input: Omit<CodeRecord, 'id'>
): Promise<CodeRecord> {
  if (isMongoConnected()) {
    const doc = await CodeModel.create({
      userId: input.userId,
      title: input.title,
      codeCategory: input.codeCategory,
      inputType: input.inputType,
      content: input.content,
      format: input.format,
      imageUrl: input.imageUrl,
      publicId: input.publicId,
      createdAt: new Date(input.createdAt),
      expiresAt: new Date(input.expiresAt),
      expiresInDays: input.expiresInDays,
      status: input.status,
      customization: input.customization,
    });
    return mapMongoCode(doc);
  }
  const db = await readLocalDb();
  const record: CodeRecord = {
    id: crypto.randomUUID(),
    ...input,
  };
  db.codes.unshift(record);
  await writeLocalDb(db);
  return record;
}

export async function syncExpiredStatusForUser(userId: string): Promise<void> {
  const now = new Date();
  if (isMongoConnected()) {
    await CodeModel.updateMany(
      { userId, status: 'Active', expiresAt: { $lte: now } },
      { $set: { status: 'Expired' } }
    );
    return;
  }
  const db = await readLocalDb();
  let changed = false;
  for (const code of db.codes) {
    if (code.userId === userId && code.status === 'Active' && isExpiredTimestamp(code.expiresAt, now)) {
      code.status = 'Expired';
      changed = true;
    }
  }
  if (changed) {
    await writeLocalDb(db);
  }
}

export async function sweepAllExpiredCodes(): Promise<number> {
  const now = new Date();
  if (isMongoConnected()) {
    const res = await CodeModel.updateMany(
      { status: 'Active', expiresAt: { $lte: now } },
      { $set: { status: 'Expired' } }
    );
    return res.modifiedCount || 0;
  }
  const db = await readLocalDb();
  let count = 0;
  for (const code of db.codes) {
    if (code.status === 'Active' && isExpiredTimestamp(code.expiresAt, now)) {
      code.status = 'Expired';
      count++;
    }
  }
  if (count > 0) {
    await writeLocalDb(db);
  }
  return count;
}

export async function listUserCodes(userId: string): Promise<CodeRecord[]> {
  await syncExpiredStatusForUser(userId);
  if (isMongoConnected()) {
    const docs = await CodeModel.find({
      userId,
      status: { $ne: 'Deleted' },
    })
      .sort({ createdAt: -1 })
      .lean();
    return docs.map((d) => mapMongoCode(d as never));
  }
  const db = await readLocalDb();
  return db.codes
    .filter((c) => c.userId === userId && c.status !== 'Deleted')
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
}

export async function findUserCodeById(
  id: string,
  userId: string
): Promise<CodeRecord | null> {
  await syncExpiredStatusForUser(userId);
  if (isMongoConnected()) {
    if (!id.match(/^[0-9a-fA-F]{24}$/)) return null;
    const doc = await CodeModel.findOne({ _id: id, userId }).lean();
    return doc ? mapMongoCode(doc as never) : null;
  }
  const db = await readLocalDb();
  return db.codes.find((c) => c.id === id && c.userId === userId) || null;
}

export async function softDeleteUserCode(
  id: string,
  userId: string
): Promise<CodeRecord | null> {
  if (isMongoConnected()) {
    if (!id.match(/^[0-9a-fA-F]{24}$/)) return null;
    const doc = await CodeModel.findOneAndUpdate(
      { _id: id, userId, status: { $ne: 'Deleted' } },
      { $set: { status: 'Deleted' } },
      { new: true }
    ).lean();
    return doc ? mapMongoCode(doc as never) : null;
  }
  const db = await readLocalDb();
  const idx = db.codes.findIndex(
    (c) => c.id === id && c.userId === userId && c.status !== 'Deleted'
  );
  if (idx === -1) return null;
  db.codes[idx].status = 'Deleted';
  await writeLocalDb(db);
  return db.codes[idx];
}

export async function findCodeByPublicId(publicId: string): Promise<CodeRecord | null> {
  const now = new Date();
  if (isMongoConnected()) {
    const doc = await CodeModel.findOne({ publicId }).lean();
    if (!doc) return null;
    const mapped = mapMongoCode(doc as never);
    if (mapped.status === 'Active' && isExpiredTimestamp(mapped.expiresAt, now)) {
      await CodeModel.updateOne({ _id: doc._id }, { $set: { status: 'Expired' } });
      mapped.status = 'Expired';
    }
    return mapped;
  }
  const db = await readLocalDb();
  const idx = db.codes.findIndex((c) => c.publicId === publicId);
  if (idx === -1) return null;
  if (db.codes[idx].status === 'Active' && isExpiredTimestamp(db.codes[idx].expiresAt, now)) {
    db.codes[idx].status = 'Expired';
    await writeLocalDb(db);
  }
  return db.codes[idx];
}

export async function isLocalMediaActive(filename: string): Promise<boolean> {
  const mediaUrl = `/api/media/${filename}`;
  const now = new Date();
  if (isMongoConnected()) {
    const doc = await CodeModel.findOne({ imageUrl: mediaUrl }).lean();
    if (!doc) return false;
    if (doc.status !== 'Active') return false;
    return !isExpiredTimestamp(doc.expiresAt, now);
  }
  const db = await readLocalDb();
  const code = db.codes.find((c) => c.imageUrl === mediaUrl);
  if (!code || code.status !== 'Active') return false;
  return !isExpiredTimestamp(code.expiresAt, now);
}
