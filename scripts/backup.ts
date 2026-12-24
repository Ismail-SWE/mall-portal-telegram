// Backs up the database from MONGODB_URI with mongodump, then proves the copy can be restored:
// it restores into a throwaway local server and compares every document and index.
// The source database is only read. Usage: npx tsx --env-file=.env.live scripts/backup.ts
import { execFile } from "node:child_process";
import { chmodSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { promisify } from "node:util";
import { MongoMemoryServer } from "mongodb-memory-server";
import mongoose from "mongoose";

const uri = process.env.MONGODB_URI;
if (!uri) {
  console.error("MONGODB_URI is required.");
  process.exit(1);
}

// Tool output may repeat the connection string, which holds the password.
const redact = (text: string) => text.replace(/mongodb(\+srv)?:\/\/\S+/g, "<uri>");

// Not the "Sync" version: it stops this process from reading the output of the temporary server,
// and the server then hangs when that output is full.
async function run(tool: string, args: string[]) {
  try {
    await promisify(execFile)(tool, args, { timeout: 60_000, maxBuffer: 16 * 1024 * 1024 });
  } catch (error) {
    const { stderr, message } = error as Error & { stderr?: string };
    throw new Error(`${tool} failed: ${redact(stderr || message)}`);
  }
}

// One line per document and index, so two databases can be compared exactly.
async function snapshot(connection: mongoose.Connection) {
  const result = new Map<string, { documents: string[]; indexes: string[] }>();
  const db = connection.db!;
  const names = (await db.listCollections().toArray()).map((c) => c.name).filter((n) => !n.startsWith("system."));
  for (const name of names.sort()) {
    const documents = await db.collection(name).find({}, { sort: { _id: 1 } }).toArray();
    const indexes = await db.collection(name).indexes();
    result.set(name, {
      documents: documents.map((d) => mongoose.mongo.BSON.EJSON.stringify(d, { relaxed: false })),
      indexes: indexes
        .map((i) => JSON.stringify([i.name, i.key, !!i.unique, i.partialFilterExpression ?? null, i.expireAfterSeconds ?? null]))
        .sort(),
    });
  }
  return result;
}

const stamp = new Date().toISOString().replace(/[:.]/g, "-");
const folder = join("backups", stamp);
const secretDir = mkdtempSync(join(tmpdir(), "backup-"));
const temporary = await MongoMemoryServer.create();
let source: mongoose.Connection | undefined;
let restored: mongoose.Connection | undefined;

try {
  source = await mongoose.createConnection(uri, { serverSelectionTimeoutMS: 10000 }).asPromise();
  const database = source.name;

  // The connection string goes into a private file, not onto the command line.
  const config = join(secretDir, "config.yaml");
  writeFileSync(config, `uri: ${JSON.stringify(uri)}\n`);
  chmodSync(config, 0o600);
  await run("mongodump", [`--config=${config}`, `--out=${folder}`]);

  const target = `${database}_restore_test`;
  await run("mongorestore", [`--uri=${temporary.getUri()}`, `--nsFrom=${database}.*`, `--nsTo=${target}.*`, folder]);
  restored = await mongoose.createConnection(temporary.getUri(target)).asPromise();

  const [before, after] = [await snapshot(source), await snapshot(restored)];
  let same = before.size === after.size && before.size > 0;
  for (const [name, expected] of before) {
    const actual = after.get(name);
    const equal = JSON.stringify(actual) === JSON.stringify(expected);
    same &&= equal;
    console.log(`${name}: ${expected.documents.length} documents, ${expected.indexes.length} indexes, ${equal ? "identical" : "DIFFERENT"}`);
  }
  console.log(`Source (read only): ${database}. Backup: ${folder}`);
  console.log(same ? "Restore test: OK" : "Restore test: FAILED");
  if (!same) process.exitCode = 1;
} catch (error) {
  console.error(redact((error as Error).message));
  process.exitCode = 1;
} finally {
  await source?.close();
  await restored?.close();
  await temporary.stop();
  rmSync(secretDir, { recursive: true, force: true });
}
