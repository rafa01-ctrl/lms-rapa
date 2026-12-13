import mongoose from "mongoose";

const uri = process.env.MONGODB_URI;

type GlobalWithMongoose = typeof globalThis & {
  mongooseCache?: { conn: typeof mongoose | null; promise: Promise<typeof mongoose> | null };
};

const g = globalThis as GlobalWithMongoose;
const getCache = () => (g.mongooseCache ??= { conn: null, promise: null });

export async function connectDB() {
  // Dicek di sini (bukan saat modul dimuat) supaya skrip yang memuat .env
  // belakangan — mis. scripts/seed.ts — tetap bisa connect.
  const uriNow = uri ?? process.env.MONGODB_URI;
  if (!uriNow) throw new Error("MONGODB_URI belum diisi di .env");
  const cache = getCache();
  if (cache.conn) return cache.conn;
  if (!cache.promise) {
    cache.promise = mongoose.connect(uriNow);
  }
  cache.conn = await cache.promise;
  return cache.conn;
}

/** Backwards-compatible alias untuk pemanggilan lama. */
export const dbConnect = connectDB;