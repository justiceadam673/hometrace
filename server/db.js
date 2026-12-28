import { MongoClient } from "mongodb";
import { seedListings } from "../src/data/listings.js";

let ready;

const open = async () => {
  const uri = (process.env.MONGODB_URI || process.env.MONGODB_URL)?.trim();
  if (!uri) throw new Error("MONGODB_URI is not set");
  const client = new MongoClient(uri, {
    maxPoolSize: 5,
    maxIdleTimeMS: 60_000,
    serverSelectionTimeoutMS: 8000,
    ignoreUndefined: true,
  });
  await client.connect();
  const db = client.db(process.env.MONGODB_DB || "hometrace");
  const c = (name) => db.collection(name);
  await Promise.all([
    c("users").createIndex({ email: 1 }, { unique: true }),
    c("sessions").createIndex({ expires: 1 }, { expireAfterSeconds: 0 }),
    c("sessions").createIndex({ userId: 1 }),
    c("resets").createIndex({ expires: 1 }, { expireAfterSeconds: 0 }),
    c("limits").createIndex({ expires: 1 }, { expireAfterSeconds: 0 }),
    c("listings").createIndex({ ownerId: 1 }),
    c("orders").createIndex({ ownerId: 1, createdAt: -1 }),
    c("activity").createIndex({ userId: 1, ts: -1 }),
    // Uploads that never reach a saved listing keep their expiry date and are cleaned up.
    c("media").createIndex({ expires: 1 }, { expireAfterSeconds: 0 }),
    c("media").createIndex({ ownerId: 1 }),
  ]);
  // The starting listings are added once. Deleting one later does not bring it back.
  const first = await c("meta").updateOne({ _id: "seeded" }, { $setOnInsert: { at: new Date() } }, { upsert: true });
  if (first.upsertedCount)
    await c("listings").bulkWrite(
      seedListings.map(({ id, ...l }) => ({ updateOne: { filter: { _id: id }, update: { $setOnInsert: l }, upsert: true } }))
    );
  return c;
};

/** Returns a function that gives access to a collection. The connection is shared between requests. */
export const connect = () => {
  ready ??= open().catch((e) => {
    ready = undefined;
    throw e;
  });
  return ready;
};
