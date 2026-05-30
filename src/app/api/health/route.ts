import { NextResponse } from "next/server";

import { db } from "~/server/db";
import { getMongoDb } from "~/server/mongodb";

export async function GET() {
  let postgres = "down";
  let mongodb = "down";

  try {
    await db.$queryRaw`SELECT 1`;
    postgres = "up";
  } catch {
    postgres = "down";
  }

  try {
    const mongoDb = await getMongoDb();
    await mongoDb.command({ ping: 1 });
    mongodb = "up";
  } catch {
    mongodb = "down";
  }

  const status = postgres === "up" && mongodb === "up" ? "ok" : "degraded";

  return NextResponse.json({
    status,
    services: {
      postgres,
      mongodb,
    },
  });
}
