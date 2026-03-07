// lib/credits.ts
// Credit management for the free tier + pro subscription model

import { auth } from "@clerk/nextjs/server";
import { prisma } from "./prisma";

export const FREE_CREDITS = 5;  // New users start with 5 free pipelines
export const PRO_CREDITS = 999; // Effectively unlimited for Pro users

// ─── Get or create user ────────────────────────────────────────────────────

export async function getOrCreateUser() {
  const { userId } = await auth();
  if (!userId) throw new Error("Unauthorized");

  // Try to find existing user
  let user = await prisma.user.findUnique({ where: { clerkId: userId } });

  if (!user) {
    // Get Clerk user details
    const { clerkClient } = await import("@clerk/nextjs/server");
    const clerkUser = await clerkClient.users.getUser(userId);

    user = await prisma.user.create({
      data: {
        clerkId: userId,
        email: clerkUser.emailAddresses[0]?.emailAddress ?? "",
        name: `${clerkUser.firstName ?? ""} ${clerkUser.lastName ?? ""}`.trim(),
        credits: FREE_CREDITS,
      },
    });
  }

  return user;
}

// ─── Check if user has credits ────────────────────────────────────────────

export async function checkCredits(): Promise<boolean> {
  const user = await getOrCreateUser();
  return user.isPro || user.credits > 0;
}

// ─── Consume one credit ───────────────────────────────────────────────────

export async function consumeCredit(): Promise<void> {
  const user = await getOrCreateUser();

  // Pro users don't consume credits
  if (user.isPro) return;

  if (user.credits <= 0) {
    throw new Error("No credits remaining. Upgrade to Pro for unlimited pipelines.");
  }

  await prisma.user.update({
    where: { id: user.id },
    data: { credits: { decrement: 1 } },
  });
}

// ─── Get credit balance ───────────────────────────────────────────────────

export async function getCreditBalance(): Promise<{
  credits: number;
  isPro: boolean;
  canRun: boolean;
}> {
  const user = await getOrCreateUser();
  return {
    credits: user.credits,
    isPro: user.isPro,
    canRun: user.isPro || user.credits > 0,
  };
}
