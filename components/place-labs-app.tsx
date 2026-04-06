"use client";

import { useEffect, useMemo, useState } from "react";
import type {
  AuthState,
  CalendarSlotsResponse,
  PlanApiResponse,
  PublicCommitment,
  UpcomingApiResponse
} from "@/lib/contracts";
import type { PlacePlan } from "@/lib/schemas";
import { Button } from "@/components/ui/button";
import { PlanResults } from "@/components/plan-results";
import { UpcomingActions } from "@/components/upcoming-actions";
import { CommitmentCalendar } from "@/components/commitment-calendar";
import { trackClientEvent } from "@/lib/analytics";
import { formatDateTime } from "@/lib/utils";

type PlaceLabsAppProps = {
  initialAuthState: AuthState;
};

function formatForInput(date: Date) {
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60_000);
  return local.toISOString().slice(0, 16);
}

function getDefaultDeadline() {
  const date = new Date();
  date.setDate(date.getDate() + 3);
  date.setHours(17, 0, 0, 0);
  return formatForInput(date);
}

export function PlaceLabsApp({ initialAuthState }: PlaceLabsAppProps) {
  const [authState, setAuthState] = useState(initialAuthState);
  const [goal, setGoal] = useState("I want to start AI research but I do not know how.");
  const [deadline, setDeadline] = useState(getDefaultDeadline);
  const [plan, setPlan] = useState<PlacePlan | null>(null);
  const [planId, setPlanId] = useState<string | null>(null);
  const [upcoming, setUpcoming] = useState<PublicCommitment[]>([]);
  const [slots, setSlots] = useState<CalendarSlotsResponse["slots"]>([]);
  const [activeCommitmentId, setActiveCommitmentId] = useState<string | null>(null);
  const [isCommitOpen, setIsCommitOpen] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isBusyAction, setIsBusyAction] = useState(false);
  const [slotMode, setSlotMode] = useState<CalendarSlotsResponse["mode"] | null>(null);
  const [generationMode, setGenerationMode] = useState<"ai" | "fallback" | null>(null);

  const activeCommitment = useMemo(
    () => upcoming.find((item) => item.id === activeCommitmentId) ?? null,
    [activeCommitmentId, upcoming]
  );

  async function refreshUpcoming() {
    const response = await fetch("/api/upcoming", {
      cache: "no-store"
    });
    const data = (await response.json()) as UpcomingApiResponse;
    setUpcoming(data.items);
    if (!activeCommitmentId && data.items[0]) {
      setActiveCommitmentId(data.items[0].id);
    }
  }

  useEffect(() => {
    void refreshUpcoming();
  }, []);

  async function handleGeneratePlan() {
    setIsGenerating(true);
    setNotice(null);

    try {
      const response = await fetch("/api/plan", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({ goal })
      });

      if (!response.ok) {
        throw new Error("Unable to generate plan.");
      }

      const data = (await response.json()) as PlanApiResponse;
      setPlan(data.plan);
      setPlanId(data.planId);
      setGenerationMode(data.generationMode);
      setNotice(
        data.generationMode === "ai"
          ? "Plan generated with OpenAI. The next move is ready."
          : "Fallback demo mode is active. Add API keys to switch to live AI planning."
      );
      setIsCommitOpen(false);
      setSlots([]);
      setSlotMode(null);
      await trackClientEvent("plan_generated", {
        generationMode: data.generationMode,
        provider: data.provider
      });
    } catch {
      setNotice("Something went wrong while generating the plan.");
    } finally {
      setIsGenerating(false);
    }
  }

  async function handleCommit() {
    if (!plan || !planId) {
      return;
    }

    setIsSaving(true);
    setNotice(null);

    try {
      const response = await fetch("/api/commitments", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          planId,
          deadline: new Date(deadline).toISOString(),
          action: {
            action: plan.next_action.action,
            output: plan.next_action.output,
            output_type: plan.next_action.output_type,
            estimated_minutes: plan.next_action.estimated_minutes
          }
        })
      });

      if (!response.ok) {
        throw new Error("Unable to save commitment.");
      }

      const data = (await response.json()) as { commitment: PublicCommitment };
      setActiveCommitmentId(data.commitment.id);
      setIsCommitOpen(false);
      setNotice("Committed. Now choose a time so this action actually happens.");
      await trackClientEvent("commit_clicked", {});
      await refreshUpcoming();
    } catch {
      setNotice("Unable to create commitment.");
    } finally {
      setIsSaving(false);
    }
  }

  async function handleLoadSlots(commitmentId?: string) {
    const targetId = commitmentId ?? activeCommitmentId;

    if (!targetId) {
      setIsCommitOpen(true);
      setNotice("Commit to the action first, then schedule it.");
      return;
    }

    setIsBusyAction(true);
    setNotice(null);

    try {
      const response = await fetch(`/api/calendar/slots?commitmentId=${targetId}`, {
        cache: "no-store"
      });
      const data = (await response.json()) as CalendarSlotsResponse & {
        error?: string;
      };

      if (response.status === 401 && data.error === "auth_required") {
        setNotice(data.message ?? "Connect Google Calendar to see availability.");
        return;
      }

      if (!response.ok) {
        throw new Error("Unable to load slots.");
      }

      setSlots(data.slots);
      setSlotMode(data.mode);
      setActiveCommitmentId(targetId);
      setNotice(
        data.mode === "demo"
          ? "Showing demo slots because Google Calendar is not configured yet."
          : "Choose one of these times to lock the action in."
      );
    } catch {
      setNotice("Unable to find recommended time slots.");
    } finally {
      setIsBusyAction(false);
    }
  }

  async function handleSchedule(start: string, end: string) {
    if (!activeCommitmentId) {
      return;
    }

    setIsBusyAction(true);
    setNotice(null);

    try {
      const response = await fetch("/api/calendar/events", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          commitmentId: activeCommitmentId,
          slotStart: start,
          slotEnd: end
        })
      });

      if (!response.ok) {
        throw new Error("Unable to create calendar event.");
      }

      await trackClientEvent("event_created", { commitmentId: activeCommitmentId });
      setNotice("Scheduled. Your next action now has a place on the calendar.");
      setSlots([]);
      await refreshUpcoming();
    } catch {
      setNotice("Unable to create calendar event.");
    } finally {
      setIsBusyAction(false);
    }
  }

  async function handleCheckIn(commitmentId: string, responseType: "done" | "not_yet") {
    setIsBusyAction(true);
    setNotice(null);

    try {
      const response = await fetch("/api/check-in", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          commitmentId,
          response: responseType
        })
      });

      if (!response.ok) {
        throw new Error("Unable to save check-in.");
      }

      await trackClientEvent(
        responseType === "done" ? "checkin_done" : "checkin_not_yet",
        { commitmentId }
      );
      setNotice(
        responseType === "done"
          ? "Momentum confirmed. Nice work."
          : "A smaller restart is ready below."
      );
      await refreshUpcoming();
    } catch {
      setNotice("Unable to save check-in.");
    } finally {
      setIsBusyAction(false);
    }
  }

  async function handleCopy() {
    if (!plan) {
      return;
    }

    await navigator.clipboard.writeText(plan.next_action.output);
    setNotice("Next action copied.");
  }

  function connectGoogle() {
    window.location.href = "/api/auth/signin/google?callbackUrl=/";
  }

  useEffect(() => {
    setAuthState(initialAuthState);
  }, [initialAuthState]);

  return (
    <main className="min-h-screen bg-[var(--paper)] text-[var(--ink)]">
      <section className="hero-shell">
        <div className="hero-noise" />
        <header className="mx-auto flex w-full max-w-[1400px] items-center justify-between px-6 py-6 lg:px-10">
          <div>
            <p className="text-xs uppercase tracking-[0.35em] text-[var(--ink-soft)]">
              Place Labs
            </p>
            <p className="mt-2 text-sm text-[var(--ink-soft)]">
              Direction. Decision. Action. Time.
            </p>
          </div>
          <div className="flex items-center gap-3 text-sm text-[var(--ink-soft)]">
            {authState.googleConnected ? (
              <span className="rounded-full border border-[color:var(--border-strong)] px-3 py-2 text-[var(--ink-strong)]">
                Google Calendar connected
              </span>
            ) : !authState.googleAvailable ? (
              <span className="rounded-full border border-[color:var(--border)] px-3 py-2">
                Demo scheduling mode
              </span>
            ) : (
              <Button variant="secondary" onClick={connectGoogle}>
                Connect Google Calendar
              </Button>
            )}
          </div>
        </header>

        <div className="mx-auto grid w-full max-w-[1400px] gap-14 px-6 pb-20 pt-6 lg:grid-cols-[1.2fr_0.8fr] lg:px-10 lg:pb-24">
          <div className="space-y-8">
            <div className="space-y-6">
              <p className="hero-brand">Navigate your academic path like an insider</p>
              <h1 className="max-w-4xl text-5xl font-semibold tracking-[-0.04em] text-[var(--ink-strong)] sm:text-6xl lg:text-8xl">
                Turn confusion into one next move you can actually schedule.
              </h1>
              <p className="max-w-2xl text-base leading-7 text-[var(--ink-soft)] sm:text-lg">
                Place Labs is an AI copilot for students who need momentum, not another
                chat tab. It gives you a path, teaches only what matters, and pushes the
                next action onto your calendar.
              </p>
            </div>

            <div className="border border-[color:var(--border)] bg-white/55 p-4 backdrop-blur-sm sm:p-6">
              <label className="text-xs uppercase tracking-[0.32em] text-[var(--ink-soft)]">
                Start with a goal
              </label>
              <textarea
                value={goal}
                onChange={(event) => setGoal(event.target.value)}
                className="mt-4 min-h-[150px] w-full resize-none border-0 bg-transparent px-0 text-lg leading-8 text-[var(--ink-strong)] outline-none placeholder:text-[var(--ink-soft)]"
                placeholder="I want to find a research opportunity but I do not know where to start."
              />
              <div className="mt-4 flex flex-wrap items-center justify-between gap-4 border-t border-[color:var(--border)] pt-4">
                <p className="text-sm text-[var(--ink-soft)]">
                  Output = path plan + learning + resources + one next action.
                </p>
                <Button onClick={handleGeneratePlan} disabled={isGenerating || !goal.trim()}>
                  {isGenerating ? "Building your plan..." : "Generate plan"}
                </Button>
              </div>
            </div>

            <div className="flex flex-wrap gap-8 text-sm text-[var(--ink-soft)]">
              <div>
                <p className="text-xs uppercase tracking-[0.28em]">Decision</p>
                <p className="mt-2 max-w-xs">A three-step route instead of generic advice.</p>
              </div>
              <div>
                <p className="text-xs uppercase tracking-[0.28em]">Action</p>
                <p className="mt-2 max-w-xs">One draft, message, or checklist you can ship.</p>
              </div>
              <div>
                <p className="text-xs uppercase tracking-[0.28em]">Execution</p>
                <p className="mt-2 max-w-xs">Commit it, schedule it, and check back in.</p>
              </div>
            </div>
          </div>

          <aside className="flex flex-col justify-between gap-8 border-t border-[color:var(--border)] pt-6 lg:border-l lg:border-t-0 lg:pl-8">
            <div>
              <p className="section-kicker">Momentum System</p>
              <div className="mt-5 space-y-6">
                {["Decision", "Action", "Time", "Feedback"].map((item, index) => (
                  <div
                    key={item}
                    className="flex items-start gap-4 border-b border-[color:var(--border)] pb-5"
                  >
                    <span className="text-xs uppercase tracking-[0.3em] text-[var(--ink-soft)]">
                      0{index + 1}
                    </span>
                    <div>
                      <h2 className="text-xl font-semibold text-[var(--ink-strong)]">
                        {item}
                      </h2>
                      <p className="mt-2 text-sm leading-6 text-[var(--ink-soft)]">
                        {item === "Decision" &&
                          "See the path before you spend energy guessing."}
                        {item === "Action" &&
                          "Shrink the next move until it becomes easy to start."}
                        {item === "Time" &&
                          "If it is not scheduled, Place Labs treats it as unfinished."}
                        {item === "Feedback" &&
                          "Check in with support, not pressure, so the loop can continue."}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

                  <div className="border border-[color:var(--border)] bg-[rgba(242,118,73,0.08)] p-5">
              <p className="text-xs uppercase tracking-[0.3em] text-[var(--ink-soft)]">
                Runtime
              </p>
              <h2 className="mt-3 text-2xl font-semibold text-[var(--ink-strong)]">
                {generationMode === "ai"
                  ? "OpenAI plan generation is active"
                  : generationMode === "fallback"
                    ? "Fallback planning is active"
                    : authState.signedIn
                      ? `Connected as ${authState.userName ?? authState.userEmail ?? "student"}`
                      : "Anonymous until you need the calendar"}
              </h2>
              <p className="mt-3 text-sm leading-6 text-[var(--ink-soft)]">
                {generationMode === "ai"
                  ? "This session used the backend OpenAI call in /api/plan to produce the current structured plan."
                  : generationMode === "fallback"
                    ? "This session is using the local fallback generator because OpenAI is not configured or the upstream request failed."
                    : authState.googleAvailable
                      ? "You can explore plans without signing in. When it is time to schedule, connect Google and place the action on your calendar."
                      : "You can explore the full product loop in demo mode now, then add Google credentials later for real calendar scheduling."}
              </p>
            </div>
          </aside>
        </div>
      </section>

      <section className="mx-auto max-w-[1400px] px-6 py-14 lg:px-10 lg:py-20">
        {notice ? (
          <div className="mb-8 border-l border-[color:var(--accent-strong)] pl-4 text-sm text-[var(--ink)]">
            {notice}
          </div>
        ) : null}

        {plan ? (
          <div className="space-y-12">
            <PlanResults
              plan={plan}
              generationMode={generationMode === "ai" ? "ai" : "fallback"}
            />

            <section className="grid gap-8 border-t border-[color:var(--border)] pt-8 lg:grid-cols-[1.1fr_0.9fr]">
              <div>
                <p className="section-kicker">Next Action</p>
                <h2 className="section-title">Reduce thinking. Then support the move immediately.</h2>
                <div className="mt-6 border border-[color:var(--border-strong)] bg-white/80 p-6">
                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <div>
                      <p className="text-xs uppercase tracking-[0.3em] text-[var(--ink-soft)]">
                        {plan.next_action.output_type}
                      </p>
                      <h3 className="mt-3 text-2xl font-semibold text-[var(--ink-strong)]">
                        {plan.next_action.action}
                      </h3>
                    </div>
                    <div className="rounded-full border border-[color:var(--border-strong)] px-3 py-2 text-xs uppercase tracking-[0.22em] text-[var(--ink-strong)]">
                      {plan.next_action.estimated_minutes} min start
                    </div>
                  </div>
                  <p className="mt-4 text-sm leading-6 text-[var(--ink-soft)]">
                    {plan.next_action.rationale}
                  </p>
                  <pre className="mt-6 overflow-x-auto whitespace-pre-wrap border-t border-[color:var(--border)] pt-6 font-sans text-sm leading-7 text-[var(--ink-strong)]">
                    {plan.next_action.output}
                  </pre>
                </div>

                <div className="mt-6 grid gap-5 xl:grid-cols-[0.9fr_1.1fr]">
                  <div className="rounded-[1.5rem] border border-[color:var(--border)] bg-white/72 p-5">
                    <p className="text-[11px] uppercase tracking-[0.28em] text-[var(--ink-soft)]">
                      Learn before you do
                    </p>
                    <div className="mt-4 space-y-4">
                      {plan.learning.map((item) => (
                        <article
                          key={item.topic}
                          className="border-b border-[color:var(--border)] pb-4 last:border-b-0 last:pb-0"
                        >
                          <h3 className="text-base font-semibold text-[var(--ink-strong)]">
                            {item.topic}
                          </h3>
                          <p className="mt-2 text-sm leading-6 text-[var(--ink-soft)]">
                            {item.explanation}
                          </p>
                        </article>
                      ))}
                    </div>
                  </div>

                  <div className="rounded-[1.5rem] border border-[color:var(--border)] bg-[rgba(255,255,255,0.74)] p-5">
                    <p className="text-[11px] uppercase tracking-[0.28em] text-[var(--ink-soft)]">
                      Where to look this week
                    </p>
                    <div className="mt-4 space-y-4">
                      {plan.resources.map((resource) => (
                        <article
                          key={`${resource.type}-${resource.how_to_find}`}
                          className="rounded-[1.1rem] bg-[rgba(244,239,231,0.75)] p-4"
                        >
                          <h3 className="text-base font-semibold text-[var(--ink-strong)]">
                            {resource.type}
                          </h3>
                          <p className="mt-2 text-sm leading-6 text-[var(--ink-soft)]">
                            {resource.how_to_find}
                          </p>
                          <p className="mt-2 text-sm leading-6 text-[var(--ink)]">
                            {resource.why_it_matters}
                          </p>
                        </article>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              <div>
                <p className="section-kicker">Execution Controls</p>
                <h2 className="section-title">Lock the next move before it fades.</h2>
                <div className="mt-6 space-y-4 border border-[color:var(--border)] p-6">
                  <Button onClick={() => setIsCommitOpen((value) => !value)} className="w-full">
                    Commit to this action
                  </Button>
                  <Button
                    variant="secondary"
                    onClick={() => void handleLoadSlots()}
                    className="w-full"
                    disabled={isBusyAction}
                  >
                    Schedule
                  </Button>
                  <Button variant="ghost" onClick={() => void handleCopy()} className="w-full">
                    Copy
                  </Button>

                  {isCommitOpen ? (
                    <div className="space-y-4 border-t border-[color:var(--border)] pt-5">
                      <label className="block text-xs uppercase tracking-[0.28em] text-[var(--ink-soft)]">
                        Deadline
                      </label>
                      <input
                        type="datetime-local"
                        value={deadline}
                        onChange={(event) => setDeadline(event.target.value)}
                        className="w-full border border-[color:var(--border)] bg-transparent px-4 py-3 text-sm text-[var(--ink-strong)] outline-none"
                      />
                      <p className="text-sm text-[var(--ink-soft)]">
                        Default is three days. The goal is a real deadline, not a fantasy
                        someday.
                      </p>
                      <Button onClick={() => void handleCommit()} disabled={isSaving}>
                        {isSaving ? "Saving commitment..." : "Save commitment"}
                      </Button>
                    </div>
                  ) : null}

                  {activeCommitment ? (
                    <div className="border-t border-[color:var(--border)] pt-5 text-sm text-[var(--ink-soft)]">
                      Active action:{" "}
                      <span className="text-[var(--ink-strong)]">
                        {activeCommitment.actionTitle}
                      </span>
                      <br />
                      Deadline: {formatDateTime(activeCommitment.deadline)}
                    </div>
                  ) : null}
                </div>
              </div>
            </section>

            {slots.length ? (
              <section className="border-t border-[color:var(--border)] pt-8">
                <div className="flex items-end justify-between gap-4">
                  <div>
                    <p className="section-kicker">Suggested Time Slots</p>
                    <h2 className="section-title">
                      {slotMode === "demo"
                        ? "Demo scheduling suggestions"
                        : "Choose a time and make it real"}
                    </h2>
                  </div>
                  {!authState.googleConnected &&
                  authState.googleAvailable &&
                  slotMode !== "demo" ? (
                    <Button variant="secondary" onClick={connectGoogle}>
                      Connect Google
                    </Button>
                  ) : null}
                </div>
                <div className="mt-6 grid gap-4 md:grid-cols-3">
                  {slots.map((slot) => (
                    <button
                      key={slot.start}
                      onClick={() => void handleSchedule(slot.start, slot.end)}
                      className="border border-[color:var(--border)] bg-white/70 p-5 text-left transition duration-200 hover:-translate-y-1 hover:border-[color:var(--border-strong)]"
                      disabled={isBusyAction}
                    >
                      <p className="text-xs uppercase tracking-[0.3em] text-[var(--ink-soft)]">
                        30-minute block
                      </p>
                      <p className="mt-4 text-xl font-semibold text-[var(--ink-strong)]">
                        {slot.label}
                      </p>
                    </button>
                  ))}
                </div>
              </section>
            ) : null}
          </div>
        ) : (
          <section className="border-t border-[color:var(--border)] py-12">
            <p className="section-kicker">System Output</p>
            <h2 className="section-title">Your structured response will appear here.</h2>
            <p className="mt-4 max-w-2xl text-sm leading-7 text-[var(--ink-soft)]">
              Generate a plan to see the three-step path, learning layer, resource paths,
              and one concrete next action.
            </p>
          </section>
        )}

        <div className="mt-12">
          <CommitmentCalendar
            items={upcoming}
            activeCommitmentId={activeCommitmentId}
          />
        </div>

        <UpcomingActions
          items={upcoming}
          onDone={(commitmentId) => void handleCheckIn(commitmentId, "done")}
          onNotYet={(commitmentId) => void handleCheckIn(commitmentId, "not_yet")}
          onSchedule={(commitmentId) => void handleLoadSlots(commitmentId)}
          activeCommitmentId={activeCommitmentId}
          busy={isBusyAction}
        />
      </section>
    </main>
  );
}
