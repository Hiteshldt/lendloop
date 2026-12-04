import { cn } from "@/lib/cn";

/*
 * Decorative background for navy sections: layered hills and fine flowing
 * lines. Paths are computed once at module load, so the markup is static.
 */
const WIDTH = 1440;
const HEIGHT = 640;

function wave(base: number, amp: number, phase: number, step = 24) {
  const points: string[] = [];
  for (let x = 0; x <= WIDTH; x += step) {
    const y = base + Math.sin(x / 230 + phase) * amp + Math.sin(x / 97 + phase * 1.9) * amp * 0.22;
    points.push(`${x} ${y.toFixed(1)}`);
  }
  return points;
}

const lines = Array.from({ length: 15 }, (_, i) => `M${wave(150 + i * 28, 46 + (i % 4) * 10, i * 0.48).join(" L")}`);

const hill = (base: number, amp: number, phase: number) =>
  `M0 ${HEIGHT} L${wave(base, amp, phase, 40).join(" L")} L${WIDTH} ${HEIGHT} Z`;

export function WaveLines({ className }: { className?: string }) {
  return (
    <svg
      aria-hidden
      viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
      preserveAspectRatio="xMidYMid slice"
      className={cn("pointer-events-none absolute inset-0 size-full", className)}
    >
      <path d={hill(360, 70, 1.2)} fill="#1d1d45" />
      <path d={hill(470, 55, 3.1)} fill="#22224d" />
      <g fill="none" stroke="#b5c5ff" strokeWidth="1" strokeLinejoin="round">
        {lines.map((d, i) => (
          <path key={i} d={d} strokeOpacity={0.08 + (i % 3) * 0.05} />
        ))}
      </g>
    </svg>
  );
}
