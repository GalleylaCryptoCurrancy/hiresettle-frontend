"use client";

import { useQuery } from "@tanstack/react-query";
import { engagementsApi } from "@/lib/api/services";
import { useAuthStore } from "@/lib/hooks/use-auth-store";
import { engagementKeys } from "@/lib/query-keys";
import type { Engagement, Milestone, UserRole } from "@/types";

export interface MilestoneAction {
  milestone: Milestone;
  engagement: Engagement;
  label: "Confirm proof" | "Submit proof" | "Unlock" | "Resolve dispute";
  kind: "proof" | "unlock" | "dispute";
}

export function actionForMilestone(
  milestone: Milestone,
  role: UserRole | undefined,
  now: number = Date.now(),
): Omit<MilestoneAction, "milestone" | "engagement"> | null {
  switch (role) {
    case "COMPANY":
      if (milestone.status === "ProofSubmitted") {
        return { label: "Confirm proof", kind: "proof" };
      }
      break;
    case "RECRUITER":
      if (milestone.status === "Pending") {
        return { label: "Submit proof", kind: "proof" };
      }
      if (
        milestone.kind === "Retention" &&
        milestone.status === "Locked" &&
        milestone.unlockEstimatedAt
      ) {
        const unlockAt = new Date(milestone.unlockEstimatedAt).getTime();
        if (Number.isFinite(unlockAt) && unlockAt <= now) {
          return { label: "Unlock", kind: "unlock" };
        }
      }
      break;
    case "ARBITER":
      if (milestone.status === "Disputed") {
        return { label: "Resolve dispute", kind: "dispute" };
      }
      break;
    case "ADMIN":
      if (milestone.status === "Disputed") {
        return { label: "Resolve dispute", kind: "dispute" };
      }
      if (milestone.status === "ProofSubmitted") {
        return { label: "Confirm proof", kind: "proof" };
      }
      if (milestone.status === "Pending") {
        return { label: "Submit proof", kind: "proof" };
      }
      break;
  }
  return null;
}

export function getMilestoneActions(
  engagements: Engagement[],
  role: UserRole | undefined,
  now: number = Date.now(),
): MilestoneAction[] {
  const items: MilestoneAction[] = [];

  for (const engagement of engagements) {
    if (engagement.status !== "Active") continue;
    for (const milestone of engagement.milestones ?? []) {
      const action = actionForMilestone(milestone, role, now);
      if (action) {
        items.push({ engagement, milestone, ...action });
      }
    }
  }

  const priority: Record<MilestoneAction["kind"], number> = {
    dispute: 0,
    proof: 1,
    unlock: 2,
  };
  return items.sort((a, b) => priority[a.kind] - priority[b.kind]);
}

/**
 * Fetch all engagements where the user is a participant. For roles that
 * appear as multiple parties we fire parallel requests and deduplicate.
 */
export async function fetchParticipantEngagements(
  address: string,
  role: UserRole | undefined,
): Promise<Engagement[]> {
  const queries: Promise<Engagement[]>[] = [];

  if (!role || role === "COMPANY") {
    queries.push(
      engagementsApi
        .listAll({ companyAddress: address }),
    );
  }
  if (!role || role === "RECRUITER") {
    queries.push(
      engagementsApi
        .listAll({ recruiterAddress: address }),
    );
  }
  if (role === "ARBITER" || role === "ADMIN") {
    // Arbiter address isn't a filter the API exposes, so fetch all
    // engagements and filter client-side.
    queries.push(
      engagementsApi
        .list({ limit: 200 })
        .then((r) =>
          r.data.filter((engagement) =>
            role === "ADMIN"
              ? engagement.companyAddress === address ||
                engagement.recruiterAddress === address ||
                engagement.arbiterAddress === address
              : engagement.arbiterAddress === address,
          ),
        ),
    );
  }
  if (queries.length === 0) {
    // Fallback: fetch all
    queries.push(engagementsApi.listAll());
  }

  const results = await Promise.all(queries);
  const map = new Map<string, Engagement>();
  results.flat().forEach((engagement) => map.set(engagement.id, engagement));
  return [...map.values()];
}

/**
 * Shared, cached list of the signed-in user's engagements. Used by the
 * overview, the unlock calendar and the command palette so they all share
 * one React Query cache entry.
 */
export function useParticipantEngagements(options?: { enabled?: boolean }) {
  const { address, user, isHydrated } = useAuthStore();
  const extraEnabled = options?.enabled ?? true;

  return useQuery({
    queryKey: [...engagementKeys.all, "overview", address, user?.role],
    enabled: extraEnabled && isHydrated && !!address,
    queryFn: async () => {
      if (!address) {
        throw new Error(
          "A wallet address is required to load dashboard engagements.",
        );
      }
      return fetchParticipantEngagements(address, user?.role);
    },
  });
}
