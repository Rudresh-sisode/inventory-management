import { MongoClient } from "mongodb";

import { env } from "~/env";

const uri = env.MONGODB_URI;
const client = new MongoClient(uri);

const globalForMongo = globalThis as unknown as {
  mongoClientPromise: Promise<MongoClient> | undefined;
};

export const mongoClientPromise =
  globalForMongo.mongoClientPromise ?? client.connect();

if (env.NODE_ENV !== "production") {
  globalForMongo.mongoClientPromise = mongoClientPromise;
}

export const getMongoDb = async () => {
  const connectedClient = await mongoClientPromise;
  return connectedClient.db(env.MONGODB_DB_NAME);
};
