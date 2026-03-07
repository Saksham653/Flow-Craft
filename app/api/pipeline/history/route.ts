// app/api/pipeline/history/route.ts
// Returns the user's past pipeline runs with all stage outputs

import { auth } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";
import { getOrCreateUser } from "@/lib/credits";

export async function GET(req: Request) {
  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const user = await getOrCreateUser();

    const pipelines = await prisma.pipeline.findMany({
      where: { userId: user.id },
      include: {
        stages: {
          orderBy: { stageIndex: "asc" },
          select: {
            stageId: true,
            stageName: true,
            stageIndex: true,
            output: true,
            tokens: true,
            durationMs: true,
            createdAt: true,
          },
        },
      },
      orderBy: { createdAt: "desc" },
      take: 20, // Last 20 pipelines
    });

    return NextResponse.json({ pipelines });
  } catch (error) {
    console.error("[PIPELINE_HISTORY]", error);
    return NextResponse.json({ error: "Failed to fetch history" }, { status: 500 });
  }
}

// DELETE a pipeline
export async function DELETE(req: Request) {
  try {
    const { userId } = await auth();
    if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { searchParams } = new URL(req.url);
    const pipelineId = searchParams.get("id");
    if (!pipelineId) return NextResponse.json({ error: "Missing id" }, { status: 400 });

    const user = await getOrCreateUser();

    // Ensure user owns this pipeline
    const pipeline = await prisma.pipeline.findFirst({
      where: { id: pipelineId, userId: user.id },
    });

    if (!pipeline) {
      return NextResponse.json({ error: "Pipeline not found" }, { status: 404 });
    }

    await prisma.pipeline.delete({ where: { id: pipelineId } });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("[PIPELINE_DELETE]", error);
    return NextResponse.json({ error: "Failed to delete pipeline" }, { status: 500 });
  }
}
