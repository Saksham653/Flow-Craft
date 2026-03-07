// app/api/db-check/route.ts
import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export async function GET() {
    try {
        // Try a simple query
        const userCount = await prisma.user.count();
        return NextResponse.json({
            status: "Database reachable",
            userCount,
            dbUrlSet: !!process.env.DATABASE_URL
        });
    } catch (error: any) {
        console.error("[DB_CHECK_FAILED]", error);
        return NextResponse.json({
            status: "Database error",
            error: error.message,
            dbUrlSet: !!process.env.DATABASE_URL,
            hint: "Check if DATABASE_URL is correct and if Vercel IPs are whitelisted in your DB provider."
        }, { status: 500 });
    }
}
