import mongoose from "mongoose";

// Stops a script that is connected to the live database by mistake. Returns the database name.
export function guardLiveDatabase(): string {
  const database = mongoose.connection.name;
  if (!database.endsWith("_dev") && !process.argv.includes("--live")) {
    throw new Error(`"${database}" looks like the live database. Add --live if you really mean it.`);
  }
  return database;
}
