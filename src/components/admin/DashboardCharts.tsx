export function RevenueAreaChart({
  values,
  labels,
}: {
  values: number[];
  labels: string[];
}) {
  const width = 520;
  const height = 180;
  const padX = 12;
  const padY = 16;
  const max = Math.max(...values, 1);
  const points = values.map((value, index) => {
    const x = padX + (index / Math.max(values.length - 1, 1)) * (width - padX * 2);
    const y = height - padY - (value / max) * (height - padY * 2);
    return { x, y };
  });
  const line = points.map((p) => `${p.x},${p.y}`).join(" ");
  const area = `${padX},${height - padY} ${line} ${width - padX},${height - padY}`;

  return (
    <div>
      <svg viewBox={`0 0 ${width} ${height}`} className="h-44 w-full">
        <defs>
          <linearGradient id="revenueFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#2f6fed" stopOpacity="0.45" />
            <stop offset="100%" stopColor="#2f6fed" stopOpacity="0.02" />
          </linearGradient>
        </defs>
        <polygon points={area} fill="url(#revenueFill)" />
        <polyline
          points={line}
          fill="none"
          stroke="#2f6fed"
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {points.map((point, index) => (
          <circle key={labels[index]} cx={point.x} cy={point.y} r="3.5" fill="#8eb6ff" />
        ))}
      </svg>
      <div className="mt-2 flex justify-between px-1 text-[11px] text-white/40">
        {labels.map((label) => (
          <span key={label}>{label}</span>
        ))}
      </div>
    </div>
  );
}

export function OrdersBarChart({
  values,
  labels,
}: {
  values: number[];
  labels: string[];
}) {
  const max = Math.max(...values, 1);

  return (
    <div className="flex h-44 items-end gap-2">
      {values.map((value, index) => {
        const height = Math.max((value / max) * 100, value > 0 ? 8 : 4);
        return (
          <div key={labels[index]} className="flex flex-1 flex-col items-center gap-2">
            <div className="flex h-36 w-full items-end justify-center rounded-t-lg bg-white/[0.03]">
              <div
                className="w-[70%] rounded-t-md bg-gradient-to-t from-[#1d4ed8] to-[#60a5fa]"
                style={{ height: `${height}%` }}
                title={`${labels[index]}: ${value}`}
              />
            </div>
            <span className="text-[11px] text-white/40">{labels[index]}</span>
          </div>
        );
      })}
    </div>
  );
}

export function ProgressList({
  items,
}: {
  items: { label: string; value: number; color: string }[];
}) {
  return (
    <ul className="space-y-4">
      {items.map((item) => (
        <li key={item.label}>
          <div className="mb-1.5 flex items-center justify-between text-sm">
            <span className="text-white/70">{item.label}</span>
            <span className="font-semibold text-white">{item.value}%</span>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-white/8">
            <div
              className="h-full rounded-full"
              style={{ width: `${item.value}%`, background: item.color }}
            />
          </div>
        </li>
      ))}
    </ul>
  );
}

export function StatusDonut({
  segments,
  centerLabel,
  centerValue,
}: {
  segments: { label: string; value: number; color: string }[];
  centerLabel: string;
  centerValue: string | number;
}) {
  const total = segments.reduce((sum, item) => sum + item.value, 0) || 1;
  const radius = 54;
  const stroke = 14;
  const circumference = 2 * Math.PI * radius;
  let offset = 0;

  return (
    <div className="flex flex-col items-center gap-4 sm:flex-row sm:items-center">
      <div className="relative h-36 w-36 shrink-0">
        <svg viewBox="0 0 140 140" className="h-full w-full -rotate-90">
          <circle cx="70" cy="70" r={radius} fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth={stroke} />
          {segments.map((segment) => {
            const length = (segment.value / total) * circumference;
            const circle = (
              <circle
                key={segment.label}
                cx="70"
                cy="70"
                r={radius}
                fill="none"
                stroke={segment.color}
                strokeWidth={stroke}
                strokeDasharray={`${length} ${circumference - length}`}
                strokeDashoffset={-offset}
                strokeLinecap="butt"
              />
            );
            offset += length;
            return circle;
          })}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
          <p className="text-xs text-white/45">{centerLabel}</p>
          <p className="font-display text-xl font-bold text-white">{centerValue}</p>
        </div>
      </div>
      <ul className="space-y-2 text-sm">
        {segments.map((segment) => (
          <li key={segment.label} className="flex items-center gap-2 text-white/70">
            <span className="h-2.5 w-2.5 rounded-full" style={{ background: segment.color }} />
            {segment.label}
            <span className="ml-auto font-semibold text-white">{segment.value}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
