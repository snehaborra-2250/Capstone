import mongoose from 'mongoose';

let mongoConnected = false;

export async function connectDB(): Promise<boolean> {
  const uri = process.env.MONGODB_URI?.trim();
  if (!uri) {
    console.warn(
      '[BarCodeX] MONGODB_URI is not set. Running with local server-side JSON store (.data/barcodex-db.json). Set MONGODB_URI to connect to MongoDB Atlas.'
    );
    mongoConnected = false;
    return false;
  }

  try {
    await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 8000,
    });
    mongoConnected = true;
    console.log('[BarCodeX] Connected to MongoDB Atlas via Mongoose');
    return true;
  } catch (error) {
    console.error('[BarCodeX] MongoDB Atlas connection failed:', error);
    mongoConnected = false;
    return false;
  }
}

export function isMongoConnected(): boolean {
  return mongoConnected && mongoose.connection.readyState === 1;
}
