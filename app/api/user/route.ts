// app/api/user/route.ts
// Returns current user status: credits, plan, usage stats

import { auth } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import { getCreditBalance, getOrCreateUser } from "@/lib/credits";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const { userId } = await auth();
    if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const [balance, user] = await Promise.all([
      getCreditBalance(),
      getOrCreateUser(),
    ]);

    const pipelineCount = await prisma.pipeline.count({
      where: { userId: user.id },
    });

    const stageCount = await prisma.pipelineStage.count({
      where: { pipeline: { userId: user.id } },
    });

    return NextResponse.json({
      credits: balance.credits,
      isPro: balance.isPro,
      canRun: balance.canRun,
      pipelineCount,
      stageCount,
    });
  } catch (error) {
    console.error("[USER_STATUS]", error);
    return NextResponse.json({ error: "Failed to fetch user status" }, { status: 500 });
  }
}
