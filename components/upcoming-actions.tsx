import type { PublicCommitment } from "@/lib/contracts";
import { formatDateTime } from "@/lib/utils";
import { Button } from "@/components/ui/button";

type UpcomingActionsProps = {
  items: PublicCommitment[];
  onDone: (commitmentId: string) => void;
  onNotYet: (commitmentId: string) => void;
  onSchedule: (commitmentId: string) => void;
  activeCommitmentId?: string | null;
  busy?: boolean;
};

const statusCopy: Record<PublicCommitment["status"], string> = {
  pending: "Waiting to be scheduled",
  scheduled: "Scheduled and ready",
  done: "Completed",
  stalled: "Needs a smaller restart"
};

export function UpcomingActions({
  items,
  onDone,
  onNotYet,
  onSchedule,
  activeCommitmentId,
  busy
}: UpcomingActionsProps) {
  return (
    <section className="border-t border-[color:var(--border)] pt-8">
      <div className="flex items-end justify-between gap-4">
        <div>
          <p className="section-kicker">Upcoming Actions</p>
          <h2 className="section-title">Keep the momentum visible.</h2>
        </div>
        <p className="max-w-md text-sm text-[var(--ink-soft)]">
          Place Labs only shows the actions it created, so the list stays focused on the
          next move.
        </p>
      </div>

      <div className="mt-7 space-y-6">
        {items.length ? (
          items.map((item) => (
            <article
              key={item.id}
              className="grid gap-4 border-b border-[color:var(--border)] pb-6 lg:grid-cols-[1.3fr_0.9fr]"
            >
              <div>
                <div className="flex flex-wrap items-center gap-3 text-xs uppercase tracking-[0.22em] text-[var(--ink-soft)]">
                  <span>{statusCopy[item.status]}</span>
                  <span>Deadline {formatDateTime(item.deadline)}</span>
                  {item.scheduledStart ? (
                    <span>Scheduled {formatDateTime(item.scheduledStart)}</span>
                  ) : null}
                </div>
                <h3 className="mt-3 text-lg font-semibold text-[var(--ink-strong)]">
                  {item.actionTitle}
                </h3>
                <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-[var(--ink-soft)]">
                  {item.actionOutput}
                </p>
                {item.simplifiedAction ? (
                  <div className="mt-4 border-l border-[color:var(--accent-strong)] pl-4">
                    <p className="text-sm font-medium text-[var(--ink-strong)]">
                      {item.simplifiedAction.encouragement}
                    </p>
                    <p className="mt-2 text-sm text-[var(--ink-soft)]">
                      {item.simplifiedAction.simplified_action}
                    </p>
                    <ul className="mt-3 space-y-1 text-sm text-[var(--ink)]">
                      {item.simplifiedAction.checklist.map((step) => (
                        <li key={step}>• {step}</li>
                      ))}
                    </ul>
                  </div>
                ) : null}
              </div>

              <div className="flex flex-col items-start gap-3 lg:items-end">
                <div className="rounded-full border border-[color:var(--border-strong)] px-3 py-1 text-xs uppercase tracking-[0.18em] text-[var(--ink-strong)]">
                  {activeCommitmentId === item.id ? "Active focus" : "Pending loop"}
                </div>
                <div className="flex flex-wrap gap-3 lg:justify-end">
                  {item.status !== "scheduled" && item.status !== "done" ? (
                    <Button
                      variant="secondary"
                      onClick={() => onSchedule(item.id)}
                      disabled={busy}
                    >
                      Schedule
                    </Button>
                  ) : null}
                  {item.status !== "done" ? (
                    <Button onClick={() => onDone(item.id)} disabled={busy}>
                      Done
                    </Button>
                  ) : null}
                  {item.status !== "done" ? (
                    <Button
                      variant="ghost"
                      onClick={() => onNotYet(item.id)}
                      disabled={busy}
                    >
                      Not yet
                    </Button>
                  ) : null}
                </div>
              </div>
            </article>
          ))
        ) : (
          <div className="border-b border-[color:var(--border)] pb-8 text-sm text-[var(--ink-soft)]">
            No active commitments yet. Generate a plan and commit to one next action to
            start the loop.
          </div>
        )}
      </div>
    </section>
  );
}
