import { MongoClient } from "mongodb";

const uri = process.env.MONGODB_URI;

declare global {
  // eslint-disable-next-line no-var -- survives Next.js dev hot reload
  var _mandiMongoClientPromise: Promise<MongoClient> | undefined;
}

export function isMongoConfigured(): boolean {
  return Boolean(uri);
}

export function getMongoClientPromise(): Promise<MongoClient> | null {
  if (!uri) return null;

  if (!globalThis._mandiMongoClientPromise) {
    const client = new MongoClient(uri);
    globalThis._mandiMongoClientPromise = client.connect();
  }
  return globalThis._mandiMongoClientPromise;
}

export function getDbName(): string {
  return process.env.MONGODB_DB ?? "mandi-smart";
}
