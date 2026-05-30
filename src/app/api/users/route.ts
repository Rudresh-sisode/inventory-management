import { NextResponse } from "next/server";

import { db } from "~/server/db";
import { getMongoDb } from "~/server/mongodb";

export async function GET() {
  try {
    const [postgresUsers, mongoDb] = await Promise.all([
      db.user.findMany({
        orderBy: {
          id: "asc",
        },
      }),
      getMongoDb(),
    ]);

    const mongodbUsers = await mongoDb
      .collection("user")
      .find({})
      .sort({ _id: 1 })
      .toArray();

    return NextResponse.json({
      postgres: postgresUsers,
      mongodb: mongodbUsers,
    });
  } catch (error) {
    return NextResponse.json(
      {
        message: "Failed to read users from databases.",
        error: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 },
    );
  }
}
