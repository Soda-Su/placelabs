import { getSupabaseAdmin } from "@/lib/supabase";
import type { PlacePlan, SimplifiedAction } from "@/lib/schemas";

export type CommitmentStatus = "pending" | "scheduled" | "done" | "stalled";

export type StoredPlan = {
  id: string;
  ownerKey: string;
  prompt: string;
  plan: PlacePlan;
  createdAt: string;
};

export type StoredCommitment = {
  id: string;
  ownerKey: string;
  planId: string;
  actionTitle: string;
  actionOutput: string;
  outputType: "email" | "message" | "checklist";
  estimatedMinutes: number;
  deadline: string;
  status: CommitmentStatus;
  createdAt: string;
  updatedAt: string;
  calendarEventId?: string | null;
  calendarUrl?: string | null;
  scheduledStart?: string | null;
  scheduledEnd?: string | null;
  simplifiedAction?: SimplifiedAction | null;
};

type MemoryDb = {
  plans: StoredPlan[];
  commitments: StoredCommitment[];
  googleConnections: Array<{
    ownerKey: string;
    email?: string | null;
    providerAccountId?: string | null;
    scopes?: string | null;
    connectedAt: string;
  }>;
};

declare global {
  var __placeLabsMemoryDb__: MemoryDb | undefined;
}

const memoryDb: MemoryDb =
  globalThis.__placeLabsMemoryDb__ ??
  {
    plans: [],
    commitments: [],
    googleConnections: []
  };

globalThis.__placeLabsMemoryDb__ = memoryDb;

export async function createPlanRecord(input: {
  ownerKey: string;
  prompt: string;
  plan: PlacePlan;
}) {
  const record: StoredPlan = {
    id: crypto.randomUUID(),
    ownerKey: input.ownerKey,
    prompt: input.prompt,
    plan: input.plan,
    createdAt: new Date().toISOString()
  };

  const supabase = getSupabaseAdmin();

  if (supabase) {
    await supabase.from("plans").insert({
      id: record.id,
      owner_key: record.ownerKey,
      prompt: record.prompt,
      response: record.plan,
      created_at: record.createdAt
    });
  } else {
    memoryDb.plans.unshift(record);
  }

  return record;
}

export async function createCommitmentRecord(input: {
  ownerKey: string;
  planId: string;
  actionTitle: string;
  actionOutput: string;
  outputType: "email" | "message" | "checklist";
  estimatedMinutes: number;
  deadline: string;
}) {
  const record: StoredCommitment = {
    id: crypto.randomUUID(),
    ownerKey: input.ownerKey,
    planId: input.planId,
    actionTitle: input.actionTitle,
    actionOutput: input.actionOutput,
    outputType: input.outputType,
    estimatedMinutes: input.estimatedMinutes,
    deadline: input.deadline,
    status: "pending",
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    calendarEventId: null,
    calendarUrl: null,
    scheduledStart: null,
    scheduledEnd: null,
    simplifiedAction: null
  };

  const supabase = getSupabaseAdmin();

  if (supabase) {
    await supabase.from("commitments").insert({
      id: record.id,
      owner_key: record.ownerKey,
      plan_id: record.planId,
      action_title: record.actionTitle,
      action_output: record.actionOutput,
      output_type: record.outputType,
      estimated_minutes: record.estimatedMinutes,
      deadline: record.deadline,
      status: record.status,
      created_at: record.createdAt,
      updated_at: record.updatedAt
    });
  } else {
    memoryDb.commitments.unshift(record);
  }

  return record;
}

export async function listUpcomingActions(ownerKeys: string[]) {
  const supabase = getSupabaseAdmin();

  if (supabase) {
    const { data } = await supabase
      .from("commitments")
      .select("*")
      .in("owner_key", ownerKeys)
      .order("created_at", { ascending: false })
      .limit(5);

    return (
      data?.map((row) => ({
        id: row.id as string,
        ownerKey: row.owner_key as string,
        planId: row.plan_id as string,
        actionTitle: row.action_title as string,
        actionOutput: row.action_output as string,
        outputType: row.output_type as "email" | "message" | "checklist",
        estimatedMinutes: row.estimated_minutes as number,
        deadline: row.deadline as string,
        status: row.status as CommitmentStatus,
        createdAt: row.created_at as string,
        updatedAt: row.updated_at as string,
        calendarEventId: row.calendar_event_id as string | null,
        calendarUrl: row.calendar_url as string | null,
        scheduledStart: row.scheduled_start as string | null,
        scheduledEnd: row.scheduled_end as string | null,
        simplifiedAction: (row.simplified_action as SimplifiedAction | null) ?? null
      })) ?? []
    );
  }

  return memoryDb.commitments.filter((item) => ownerKeys.includes(item.ownerKey));
}

export async function getCommitmentById(id: string, ownerKeys: string[]) {
  const supabase = getSupabaseAdmin();

  if (supabase) {
    const { data } = await supabase
      .from("commitments")
      .select("*")
      .eq("id", id)
      .in("owner_key", ownerKeys)
      .maybeSingle();

    if (!data) {
      return null;
    }

    return {
      id: data.id as string,
      ownerKey: data.owner_key as string,
      planId: data.plan_id as string,
      actionTitle: data.action_title as string,
      actionOutput: data.action_output as string,
      outputType: data.output_type as "email" | "message" | "checklist",
      estimatedMinutes: data.estimated_minutes as number,
      deadline: data.deadline as string,
      status: data.status as CommitmentStatus,
      createdAt: data.created_at as string,
      updatedAt: data.updated_at as string,
      calendarEventId: data.calendar_event_id as string | null,
      calendarUrl: data.calendar_url as string | null,
      scheduledStart: data.scheduled_start as string | null,
      scheduledEnd: data.scheduled_end as string | null,
      simplifiedAction: (data.simplified_action as SimplifiedAction | null) ?? null
    } satisfies StoredCommitment;
  }

  return (
    memoryDb.commitments.find(
      (item) => item.id === id && ownerKeys.includes(item.ownerKey)
    ) ?? null
  );
}

export async function assignCommitmentOwner(
  commitmentId: string,
  previousOwnerKey: string,
  newOwnerKey: string
) {
  const supabase = getSupabaseAdmin();

  if (supabase) {
    await supabase
      .from("commitments")
      .update({ owner_key: newOwnerKey, updated_at: new Date().toISOString() })
      .eq("id", commitmentId)
      .eq("owner_key", previousOwnerKey);
    return;
  }

  const record = memoryDb.commitments.find(
    (item) => item.id === commitmentId && item.ownerKey === previousOwnerKey
  );

  if (record) {
    record.ownerKey = newOwnerKey;
    record.updatedAt = new Date().toISOString();
  }
}

export async function updateCommitmentSchedule(input: {
  commitmentId: string;
  scheduledStart: string;
  scheduledEnd: string;
  calendarEventId: string;
  calendarUrl?: string | null;
  ownerKey: string;
}) {
  const supabase = getSupabaseAdmin();
  const updatedAt = new Date().toISOString();

  if (supabase) {
    await supabase
      .from("commitments")
      .update({
        status: "scheduled",
        scheduled_start: input.scheduledStart,
        scheduled_end: input.scheduledEnd,
        calendar_event_id: input.calendarEventId,
        calendar_url: input.calendarUrl ?? null,
        owner_key: input.ownerKey,
        updated_at: updatedAt
      })
      .eq("id", input.commitmentId);
    return;
  }

  const record = memoryDb.commitments.find((item) => item.id === input.commitmentId);

  if (record) {
    record.status = "scheduled";
    record.scheduledStart = input.scheduledStart;
    record.scheduledEnd = input.scheduledEnd;
    record.calendarEventId = input.calendarEventId;
    record.calendarUrl = input.calendarUrl ?? null;
    record.ownerKey = input.ownerKey;
    record.updatedAt = updatedAt;
  }
}

export async function saveCheckIn(input: {
  commitmentId: string;
  ownerKey: string;
  response: "done" | "not_yet";
  simplifiedAction?: SimplifiedAction | null;
}) {
  const supabase = getSupabaseAdmin();
  const updatedAt = new Date().toISOString();
  const status = input.response === "done" ? "done" : "stalled";

  if (supabase) {
    await supabase.from("checkins").insert({
      id: crypto.randomUUID(),
      commitment_id: input.commitmentId,
      owner_key: input.ownerKey,
      response: input.response,
      simplified_action: input.simplifiedAction ?? null,
      created_at: updatedAt
    });

    await supabase
      .from("commitments")
      .update({
        status,
        simplified_action: input.simplifiedAction ?? null,
        updated_at: updatedAt
      })
      .eq("id", input.commitmentId);
    return;
  }

  const record = memoryDb.commitments.find((item) => item.id === input.commitmentId);

  if (record) {
    record.status = status;
    record.simplifiedAction = input.simplifiedAction ?? null;
    record.updatedAt = updatedAt;
  }
}

export async function saveGoogleConnection(input: {
  ownerKey: string;
  email?: string | null;
  providerAccountId?: string | null;
  scopes?: string | null;
}) {
  const supabase = getSupabaseAdmin();
  const connectedAt = new Date().toISOString();

  if (supabase) {
    await supabase.from("google_connections").upsert(
      {
        owner_key: input.ownerKey,
        email: input.email ?? null,
        provider_account_id: input.providerAccountId ?? null,
        scopes: input.scopes ?? null,
        connected_at: connectedAt,
        last_synced_at: connectedAt
      },
      {
        onConflict: "owner_key"
      }
    );

    await supabase.from("users").upsert(
      {
        owner_key: input.ownerKey,
        email: input.email ?? null,
        display_name: input.email?.split("@")[0] ?? "Student",
        last_seen_at: connectedAt
      },
      {
        onConflict: "owner_key"
      }
    );
    return;
  }

  const existing = memoryDb.googleConnections.find(
    (item) => item.ownerKey === input.ownerKey
  );

  if (existing) {
    existing.email = input.email ?? null;
    existing.providerAccountId = input.providerAccountId ?? null;
    existing.scopes = input.scopes ?? null;
    existing.connectedAt = connectedAt;
  } else {
    memoryDb.googleConnections.push({
      ownerKey: input.ownerKey,
      email: input.email ?? null,
      providerAccountId: input.providerAccountId ?? null,
      scopes: input.scopes ?? null,
      connectedAt
    });
  }
}
