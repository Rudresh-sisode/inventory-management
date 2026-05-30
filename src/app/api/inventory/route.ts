import { NextRequest, NextResponse } from "next/server";
import { PrismaClient } from "@prisma/client";
import { db } from "~/server/db";
import { getMongoDb } from "~/server/mongodb";
import { success } from "zod/v4";

export async function GET(request: NextRequest) {

    try {
        const searchParam = request.nextUrl.searchParams;
        const q = searchParam.get("q") ?? "";
        const page = Number(searchParam.get("page") ?? "1");
        const limit = Number(searchParam.get("limit") ?? "50");
        const skip = (page - 1) * limit;

        const where = q ? {
            title: {
                contains: q,
                mode: "insensitive" as const
            }
        } : {};

        const [inventory, total] = await
            Promise.all([
                db.inventory.findMany({
                    where,
                    skip,
                    take: limit,
                    orderBy: {
                        title: "asc"
                    }
                }),
                db.inventory.count({ where })
            ]);

        return NextResponse.json({
            data: inventory,
            pagination: {
                page,
                limit,
                totalPages:
                    Math.ceil(total / limit)
            }
        })


    }
    catch (error: any) {
        return NextResponse.json({
            message: "failed to fetch Inventory",
            error: error instanceof Error ?
                error.message : "unknown Message"
        })

    }
}


export async function POST(request: NextRequest) {
    try {
        const body = await request.json();

        const { userId, itemId } = body;

        if (!userId || !itemId) {
            return NextResponse.json(
                {
                    message: "userId and itemId are required",
                },
                {
                    status: 400,
                },
            );
        }

        const result = await db.$transaction(
            async (tx) => {
                // Lock Inventory Row

                const inventoryRows = await tx.$queryRaw<
                    Array<{
                        item_id: string;
                        stock_count: number;
                        price: string;
                        title: string;
                    }>
                >`
          SELECT *
          FROM inventory
          WHERE item_id::text = ${itemId}
          FOR UPDATE
        `;

                const inventory = inventoryRows[0];

                if (!inventory) {
                    throw new Error("Inventory item not found");
                }

                if (inventory.stock_count <= 0) {
                    throw new Error("Out of stock");
                }

                // Lock Wallet Row

                const walletRows = await tx.$queryRaw<
                    Array<{
                        user_id: string;
                        balance: string;
                    }>
                >`
          SELECT *
          FROM wallets
          WHERE user_id::text = ${userId}
          FOR UPDATE
        `;

                const wallet = walletRows[0];

                if (!wallet) {
                    throw new Error("Wallet not found");
                }

                if (
                    Number(wallet.balance) <
                    Number(inventory.price)
                ) {
                    throw new Error(
                        "Insufficient balance",
                    );
                }

                // Deduct Stock

                await tx.inventory.update({
                    where: {
                        itemId,
                    },
                    data: {
                        stockCount: {
                            decrement: 1,
                        },
                    },
                });

                // Deduct Balance

                await tx.wallet.update({
                    where: {
                        userId,
                    },
                    data: {
                        balance: {
                            decrement: Number(
                                inventory.price,
                            ),
                        },
                    },
                });

                // Mongo Log
                // If this throws, entire transaction rolls back

                const mongoDb =
                    await getMongoDb();

                await mongoDb
                    .collection("activityLogs")
                    .insertOne({
                        userId,
                        itemId,
                        action: "PURCHASE_ATTEMPT",
                        status: "SUCCESS",
                        timestamp: new Date(),
                        metadata: {
                            inventoryTitle:
                                inventory.title,
                            amount:
                                Number(
                                    inventory.price,
                                ),
                        },
                    });

                return {
                    success: true,
                    itemId,
                    userId,
                };
            },
            {
                isolationLevel:
                    "Serializable",
            },
        );

        return NextResponse.json(result);
    } catch (error) {
        const message =
            error instanceof Error
                ? error.message
                : "Purchase failed";

        const status =
            message === "Out of stock" ||
                message ===
                "Insufficient balance"
                ? 409
                : 500;

        return NextResponse.json(
            {
                success: false,
                message,
            },
            {
                status,
            },
        );
    }
}