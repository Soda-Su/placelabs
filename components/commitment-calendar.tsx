import { addDays, endOfMonth, format, isSameDay, isSameMonth, startOfMonth, startOfWeek } from "date-fns";
import type { PublicCommitment } from "@/lib/contracts";
import { cn } from "@/lib/utils";

type CommitmentCalendarProps = {
  items: PublicCommitment[];
  activeCommitmentId?: string | null;
};

const weekdayLabels = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

function getCalendarDate(item: PublicCommitment) {
  return new Date(item.scheduledStart ?? item.deadline);
}

export function CommitmentCalendar({
  items,
  activeCommitmentId
}: CommitmentCalendarProps) {
  const today = new Date();
  const monthStart = startOfMonth(today);
  const monthEnd = endOfMonth(today);
  const gridStart = startOfWeek(monthStart, { weekStartsOn: 0 });

  const days = Array.from({ length: 42 }, (_, index) => addDays(gridStart, index));

  return (
    <section className="rounded-[2rem] border border-[color:var(--border)] bg-[linear-gradient(180deg,rgba(255,255,255,0.88),rgba(251,245,239,0.82))] p-6 shadow-[0_24px_70px_rgba(31,23,18,0.06)] sm:p-7">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="section-kicker">Calendar View</p>
          <h2 className="section-title">See your tasks on the page, not just in a list.</h2>
        </div>
        <div className="rounded-full border border-[color:var(--border)] bg-white/70 px-4 py-2 text-sm text-[var(--ink-soft)]">
          {format(monthStart, "MMMM yyyy")}
        </div>
      </div>

      <div className="mt-7 grid grid-cols-7 gap-2 text-center text-[11px] uppercase tracking-[0.22em] text-[var(--ink-soft)]">
        {weekdayLabels.map((label) => (
          <div key={label} className="py-2">
            {label}
          </div>
        ))}
      </div>

      <div className="grid grid-cols-7 gap-2">
        {days.map((day) => {
          const dayItems = items.filter((item) => isSameDay(getCalendarDate(item), day));
          const inMonth = isSameMonth(day, monthStart);
          const isToday = isSameDay(day, today);

          return (
            <div
              key={day.toISOString()}
              className={cn(
                "min-h-[116px] rounded-[1.15rem] border p-3",
                inMonth
                  ? "border-[color:var(--border)] bg-white/72"
                  : "border-transparent bg-[rgba(255,255,255,0.28)] text-[var(--ink-soft)]",
                isToday && "border-[color:var(--accent-strong)]"
              )}
            >
              <div className="flex items-center justify-between gap-2">
                <span
                  className={cn(
                    "text-sm font-medium",
                    isToday ? "text-[var(--accent-strong)]" : "text-[var(--ink-strong)]",
                    !inMonth && "text-[var(--ink-soft)]"
                  )}
                >
                  {format(day, "d")}
                </span>
                {isToday ? (
                  <span className="rounded-full bg-[rgba(242,118,73,0.14)] px-2 py-1 text-[10px] uppercase tracking-[0.24em] text-[var(--accent-strong)]">
                    Today
                  </span>
                ) : null}
              </div>

              <div className="mt-3 space-y-2">
                {dayItems.slice(0, 3).map((item) => (
                  <div
                    key={item.id}
                    className={cn(
                      "rounded-2xl px-3 py-2 text-left text-xs leading-5",
                      item.id === activeCommitmentId
                        ? "bg-[var(--accent-strong)] text-white"
                        : item.status === "scheduled"
                          ? "bg-[rgba(31,23,18,0.08)] text-[var(--ink-strong)]"
                          : "bg-[rgba(241,184,79,0.22)] text-[var(--ink-strong)]"
                    )}
                  >
                    <div className="font-medium">{item.actionTitle}</div>
                    <div className="opacity-80">
                      {item.scheduledStart ? format(getCalendarDate(item), "p") : "Deadline"}
                    </div>
                  </div>
                ))}
                {dayItems.length > 3 ? (
                  <div className="text-xs text-[var(--ink-soft)]">
                    +{dayItems.length - 3} more
                  </div>
                ) : null}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
