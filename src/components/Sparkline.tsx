interface SparklineProps {
  data: number[];
  min?: number;
  max?: number;
  strokeColor?: string;
  gradientId: string;
}

export function Sparkline({
  data,
  min,
  max,
  strokeColor = '#F59E0B',
  gradientId,
}: SparklineProps) {
  const width = 200;
  const height = 42;
  const padTop = 5;
  const padBottom = 3;

  const safeData = data.length >= 2 ? data : [0, 0];
  const minVal = min ?? Math.min(...safeData) * 0.85;
  const maxVal = max ?? Math.max(...safeData, minVal + 1) * 1.1;
  const range = Math.max(maxVal - minVal, 1);

  const points = safeData.map((val, idx) => {
    const x = (idx / (safeData.length - 1)) * width;
    const norm = Math.max(0, Math.min(1, (val - minVal) / range));
    const y = height - padBottom - norm * (height - padTop - padBottom);
    return { x, y };
  });

  // Build smooth quadratic bezier path
  let linePath = `M ${points[0].x.toFixed(2)} ${points[0].y.toFixed(2)}`;
  for (let i = 1; i < points.length; i++) {
    const prev = points[i - 1];
    const curr = points[i];
    const midX = (prev.x + curr.x) / 2;
    linePath += ` Q ${prev.x.toFixed(2)} ${prev.y.toFixed(2)}, ${midX.toFixed(2)} ${((prev.y + curr.y) / 2).toFixed(2)}`;
  }
  const last = points[points.length - 1];
  linePath += ` L ${last.x.toFixed(2)} ${last.y.toFixed(2)}`;

  const areaPath = `${linePath} L ${width} ${height} L 0 ${height} Z`;

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      className="w-full h-10 overflow-visible"
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={strokeColor} stopOpacity="0.28" />
          <stop offset="75%" stopColor={strokeColor} stopOpacity="0.06" />
          <stop offset="100%" stopColor={strokeColor} stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={areaPath} fill={`url(#${gradientId})`} />
      <path
        d={linePath}
        fill="none"
        stroke={strokeColor}
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        style={{
          filter: `drop-shadow(0 0 4px ${strokeColor}66)`,
        }}
      />
    </svg>
  );
}
