import type { PlacePlan } from "@/lib/schemas";

type PlanResultsProps = {
  plan: PlacePlan;
  generationMode: "ai" | "fallback";
};

export function PlanResults({ plan, generationMode }: PlanResultsProps) {
  return (
    <section className="rounded-[2rem] border border-[color:var(--border)] bg-[linear-gradient(180deg,rgba(255,255,255,0.9),rgba(255,248,240,0.65))] p-6 shadow-[0_30px_80px_rgba(31,23,18,0.06)] sm:p-8">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div>
            <p className="section-kicker">Path Plan</p>
            <h2 className="section-title">A route with concrete targets, not generic advice.</h2>
          </div>
          <div className="max-w-xl space-y-3">
            <div className="inline-flex rounded-full border border-[color:var(--border-strong)] bg-white/80 px-3 py-1 text-[11px] uppercase tracking-[0.24em] text-[var(--ink-strong)]">
              {generationMode === "ai" ? "Live AI plan" : "Fallback demo plan"}
            </div>
            <p className="text-sm leading-6 text-[var(--ink-soft)]">{plan.summary}</p>
          </div>
        </div>
        <div className="mt-8 grid gap-6 lg:grid-cols-3">
          {plan.path_plan.map((step) => (
            <article
              key={step.step}
              className="group rounded-[1.6rem] border border-[color:var(--border)] bg-white/78 p-6 transition duration-300 hover:-translate-y-1 hover:border-[color:var(--border-strong)] hover:shadow-[0_24px_50px_rgba(31,23,18,0.08)]"
            >
              <div className="flex items-center justify-between gap-4">
                <div className="text-xs uppercase tracking-[0.3em] text-[var(--ink-soft)]">
                  Step {step.step}
                </div>
                <div className="h-9 w-9 rounded-full bg-[rgba(241,184,79,0.18)] text-center text-sm font-semibold leading-9 text-[var(--ink-strong)]">
                  {step.step}
                </div>
              </div>
              <h3 className="mt-5 text-xl font-semibold text-[var(--ink-strong)]">
                {step.what}
              </h3>
              <div className="mt-5 space-y-4 border-t border-[color:var(--border)] pt-5">
                <div>
                  <p className="text-[11px] uppercase tracking-[0.28em] text-[var(--ink-soft)]">
                    What
                  </p>
                  <p className="mt-2 text-sm leading-6 text-[var(--ink)]">{step.what}</p>
                </div>
                <div>
                  <p className="text-[11px] uppercase tracking-[0.28em] text-[var(--ink-soft)]">
                    Why
                  </p>
                  <p className="mt-2 text-sm leading-6 text-[var(--ink-soft)]">{step.why}</p>
                </div>
                <div>
                  <p className="text-[11px] uppercase tracking-[0.28em] text-[var(--ink-soft)]">
                    Concrete targets
                  </p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {step.examples.map((example) => (
                      <span
                        key={example}
                        className="rounded-full border border-[color:var(--border)] bg-[rgba(241,184,79,0.16)] px-3 py-1.5 text-xs text-[var(--ink-strong)]"
                      >
                        {example}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            </article>
          ))}
        </div>
    </section>
  );
}
