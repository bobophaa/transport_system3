import DataCard from "@/components/ui/DataCard";

interface FleetDonutCardProps {
  available: number;
  onTrip: number;
  maintenance: number;
  totalSeats: number;
}

export default function FleetDonutCard({
  available,
  onTrip,
  maintenance,
  totalSeats,
}: FleetDonutCardProps) {
  const total = available + onTrip + maintenance;
  const radius = 42;
  const circumference = 2 * Math.PI * radius;

  const segments = [
    { label: "ទំនេរ", value: available, color: "#10b981" },
    { label: "កំពុងដឹកអ្នកដំណើរ", value: onTrip, color: "#e8590c" },
    { label: "កំពុងជួសជុល", value: maintenance, color: "#f59e0b" },
  ];

  let offset = 0;

  return (
    <DataCard title="	ស្ថានភាពយានយន្ត" bodyClassName="flex h-full flex-col justify-between p-5">
      <div className="flex flex-col items-center gap-4 sm:flex-row sm:justify-around">
        {/* Donut ring */}
        <div className="relative flex h-32 w-32 shrink-0 items-center justify-center">
          <svg viewBox="0 0 110 110" className="h-full w-full -rotate-90">
            <circle
              cx="55"
              cy="55"
              r={radius}
              fill="none"
              stroke="currentColor"
              className="text-line"
              strokeWidth="12"
            />
            {total > 0 &&
              segments.map((seg) => {
                const segLen = (seg.value / total) * circumference;
                const dashArray = `${segLen} ${circumference - segLen}`;
                const dashOffset = -offset;
                offset += segLen;
                if (seg.value === 0) return null;
                return (
                  <circle
                    key={seg.label}
                    cx="55"
                    cy="55"
                    r={radius}
                    fill="none"
                    stroke={seg.color}
                    strokeWidth="12"
                    strokeDasharray={dashArray}
                    strokeDashoffset={dashOffset}
                    strokeLinecap="butt"
                  />
                );
              })}
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
            <span className="text-xl font-bold text-ink tabular-nums">{total}</span>
            <span className="text-[10px] text-muted">យានយន្តសរុប</span>
          </div>
        </div>

        {/* Legend */}
        <ul className="w-full space-y-2 sm:w-auto">
          {segments.map((seg) => (
            <li
              key={seg.label}
              className="flex items-center justify-between gap-4 text-xs"
            >
              <span className="flex items-center gap-2 text-muted">
                <span
                  className="h-2.5 w-2.5 rounded-full"
                  style={{ backgroundColor: seg.color }}
                />
                {seg.label}
              </span>
              <span className="font-bold text-ink tabular-nums">{seg.value}</span>
            </li>
          ))}
        </ul>
      </div>

      {/* Bottom 2-column strip matching screenshot */}
      <div className="mt-5 grid grid-cols-2 divide-x divide-line rounded-xl border border-line bg-surface/50 py-2.5 text-center">
        <div>
          <span className="text-[11px] text-muted">	យានយន្តដែលមាន</span>
          <p className="mt-0.5 text-sm font-bold text-ink tabular-nums">
            {available + onTrip} គ្រឿង
          </p>
        </div>
        <div>
          <span className="text-[11px] text-muted">	ចំនួនកៅអីសរុប</span>
          <p className="mt-0.5 text-sm font-bold text-accent tabular-nums">
            {totalSeats.toLocaleString("en-US")}
          </p>
        </div>
      </div>
    </DataCard>
  );
}
