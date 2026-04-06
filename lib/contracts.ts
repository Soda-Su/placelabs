import type { PlacePlan, SimplifiedAction } from "@/lib/schemas";

export type AuthState = {
  signedIn: boolean;
  googleConnected: boolean;
  googleAvailable: boolean;
  userName?: string | null;
  userEmail?: string | null;
};

export type PlanApiResponse = {
  planId: string;
  plan: PlacePlan;
  generationMode: "ai" | "fallback";
  provider: "openai" | "fallback";
};

export type PublicCommitment = {
  id: string;
  planId: string;
  actionTitle: string;
  actionOutput: string;
  outputType: "email" | "message" | "checklist";
  estimatedMinutes: number;
  deadline: string;
  status: "pending" | "scheduled" | "done" | "stalled";
  createdAt: string;
  updatedAt: string;
  calendarEventId?: string | null;
  calendarUrl?: string | null;
  scheduledStart?: string | null;
  scheduledEnd?: string | null;
  simplifiedAction?: SimplifiedAction | null;
};

export type UpcomingApiResponse = {
  items: PublicCommitment[];
};

export type CalendarSlotsResponse = {
  mode: "demo" | "google";
  slots: Array<{
    start: string;
    end: string;
    label: string;
  }>;
  message?: string;
};
