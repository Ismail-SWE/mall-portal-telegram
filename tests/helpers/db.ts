import mongoose from "mongoose";
import { MongoMemoryReplSet } from "mongodb-memory-server";

// A temporary database on this computer (a replica set, so transactions work). Atlas is never touched.
export async function startTestDb() {
  const replSet = await MongoMemoryReplSet.create({ replSet: { count: 1 } });
  process.env.MONGODB_URI = replSet.getUri("mohirmall_dev");
  return async () => {
    await mongoose.disconnect();
    await replSet.stop();
  };
}
