const METRICS = [
  { value: "3", label: "Free per day, no account" },
  { value: "30+", label: "Languages auto-detected" },
  { value: "5", label: "Reviewable message fields" },
  { value: "20", label: "Free Library items" },
  { value: "10", label: "URLs per Pro campaign audit" },
];

export function Metrics() {
  return (
    <section className="px-6 py-12">
      <div className="mx-auto max-w-[1100px]">
        <div className="grid grid-cols-2 overflow-hidden rounded-xl border border-line sm:grid-cols-3 lg:grid-cols-5">
          {METRICS.map((m, i) => (
            <div
              key={m.label}
              className={`px-4 py-[22px] text-center ${
                i < METRICS.length - 1 ? "border-b border-linesub lg:border-b-0 lg:border-r" : ""
              } ${i % 2 === 0 ? "border-r border-linesub sm:border-r" : ""}`}
            >
              <div className="text-[1.8rem] font-extrabold tracking-[-0.03em] text-ink">
                {m.value}
              </div>
              <div className="mt-1 text-xs text-muted">{m.label}</div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
