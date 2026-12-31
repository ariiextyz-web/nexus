import { useEffect, useRef } from 'react';
import type { BlackHoleOpacity } from '../types/nexus.ts';

interface BlackHoleBackgroundProps {
  opacity: BlackHoleOpacity;
}

const OPACITY_MAP: Record<BlackHoleOpacity, number> = {
  low: 0.36,
  medium: 0.68,
  high: 1,
};

interface DustParticle {
  angle: number;
  radiusX: number;
  radiusY: number;
  speed: number;
  size: number;
  alpha: number;
  color: string;
}

export function BlackHoleBackground({ opacity }: BlackHoleBackgroundProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReduced =
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let animId = 0;
    let width = 0;
    let height = 0;

    const particles: DustParticle[] = Array.from({ length: 120 }, (_, i) => {
      const band = i % 3;
      const baseRx =
        band === 0 ? 150 + Math.random() * 140 : band === 1 ? 260 + Math.random() * 200 : 115 + Math.random() * 60;
      const baseRy = baseRx * (band === 2 ? 0.88 : 0.21 + Math.random() * 0.08);
      const colors = ['#FDE68A', '#F59E0B', '#FB923C', '#FEF3C7'];
      return {
        angle: Math.random() * Math.PI * 2,
        radiusX: baseRx,
        radiusY: baseRy,
        speed: (0.0005 + Math.random() * 0.0011) * (band === 2 ? 0.7 : 1),
        size: 0.6 + Math.random() * 1.4,
        alpha: 0.14 + Math.random() * 0.46,
        color: colors[i % colors.length],
      };
    });

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const drawFrame = () => {
      ctx.clearRect(0, 0, width, height);
      const cx = width * 0.52;
      const cy = height * 0.5;
      const scale = Math.min(Math.max(width / 1380, 0.72), 1.32);

      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate((-11 * Math.PI) / 180);

      for (const p of particles) {
        if (!prefersReduced) {
          p.angle += p.speed;
        }
        const x = Math.cos(p.angle) * p.radiusX * scale;
        const y = Math.sin(p.angle) * p.radiusY * scale;

        // Subtle fade when passing directly behind event horizon
        const dist = Math.hypot(x / scale, y / scale);
        const depthFade = Math.sin(p.angle) < 0 && dist < 110 ? 0.12 : 1;

        ctx.beginPath();
        ctx.arc(x, y, p.size * scale, 0, Math.PI * 2);
        ctx.fillStyle = p.color;
        ctx.globalAlpha = p.alpha * depthFade;
        ctx.fill();
      }
      ctx.restore();
      ctx.globalAlpha = 1;

      if (!prefersReduced) {
        animId = window.requestAnimationFrame(drawFrame);
      }
    };

    resize();
    drawFrame();
    window.addEventListener('resize', resize);

    return () => {
      window.removeEventListener('resize', resize);
      if (animId) window.cancelAnimationFrame(animId);
    };
  }, []);

  const opacityValue = OPACITY_MAP[opacity];

  return (
    <div
      className="fixed inset-0 pointer-events-none select-none overflow-hidden z-0 bg-[#050608]"
      aria-hidden="true"
    >
      {/* Opacity wrapper controlled by user Settings */}
      <div
        className="absolute inset-0 transition-opacity duration-500"
        style={{ opacity: opacityValue }}
      >
        {/* Deep ambient golden-amber atmospheric nebula */}
        <div
          className="absolute left-[52%] top-[50%] -translate-x-1/2 -translate-y-1/2 w-[1120px] h-[720px] rounded-full blur-[90px]"
          style={{
            background:
              'radial-gradient(ellipse at center, rgba(245, 158, 11, 0.24) 0%, rgba(194, 65, 12, 0.14) 34%, rgba(120, 53, 15, 0.06) 58%, rgba(5, 6, 8, 0) 76%)',
          }}
        />

        {/* Diagonal outer dust plume */}
        <div
          className="absolute left-[52%] top-[50%] -translate-x-1/2 -translate-y-1/2 w-[1280px] h-[290px] blur-[58px] bh-disk-animate"
          style={{
            background:
              'radial-gradient(ellipse at center, rgba(253, 230, 138, 0.30) 0%, rgba(245, 158, 11, 0.24) 26%, rgba(234, 88, 12, 0.13) 52%, rgba(5, 6, 8, 0) 78%)',
          }}
        />

        {/* Subtle SVG gravitational lensing halos + plasma streams */}
        <svg
          className="absolute left-[52%] top-[50%] -translate-x-1/2 -translate-y-1/2 w-[980px] h-[640px] max-w-[130vw] bh-lensing-animate"
          viewBox="0 0 980 640"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <defs>
            <linearGradient id="diskGoldLeft" x1="120" y1="360" x2="860" y2="260" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#92400E" stopOpacity="0" />
              <stop offset="20%" stopColor="#EA580C" stopOpacity="0.48" />
              <stop offset="40%" stopColor="#F59E0B" stopOpacity="0.88" />
              <stop offset="50%" stopColor="#FEF3C7" stopOpacity="0.96" />
              <stop offset="62%" stopColor="#FB923C" stopOpacity="0.82" />
              <stop offset="82%" stopColor="#B45309" stopOpacity="0.34" />
              <stop offset="100%" stopColor="#451A03" stopOpacity="0" />
            </linearGradient>

            <linearGradient id="lensTopGrad" x1="310" y1="220" x2="670" y2="220" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#B45309" stopOpacity="0.05" />
              <stop offset="22%" stopColor="#F59E0B" stopOpacity="0.55" />
              <stop offset="50%" stopColor="#FDE68A" stopOpacity="0.92" />
              <stop offset="78%" stopColor="#FB923C" stopOpacity="0.52" />
              <stop offset="100%" stopColor="#92400E" stopOpacity="0.05" />
            </linearGradient>

            <linearGradient id="lensBottomGrad" x1="320" y1="420" x2="660" y2="420" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#92400E" stopOpacity="0.05" />
              <stop offset="28%" stopColor="#D97706" stopOpacity="0.42" />
              <stop offset="50%" stopColor="#FDE68A" stopOpacity="0.72" />
              <stop offset="72%" stopColor="#EA580C" stopOpacity="0.42" />
              <stop offset="100%" stopColor="#7C2D12" stopOpacity="0.05" />
            </linearGradient>

            <filter id="softGlow" x="-30%" y="-30%" width="160%" height="160%">
              <feGaussianBlur stdDeviation="10" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>

            <filter id="heavyGlow" x="-40%" y="-40%" width="180%" height="180%">
              <feGaussianBlur stdDeviation="20" />
            </filter>
          </defs>

          <g transform="rotate(-11 490 320)">
            {/* Broad blurred gravitational halo */}
            <ellipse
              cx="490"
              cy="320"
              rx="168"
              ry="154"
              stroke="url(#lensTopGrad)"
              strokeWidth="26"
              opacity="0.32"
              filter="url(#heavyGlow)"
            />

            {/* Upper gravitational lensing arch */}
            <path
              d="M 332 318 C 330 205, 405 148, 490 148 C 575 148, 650 205, 648 318"
              stroke="url(#lensTopGrad)"
              strokeWidth="12"
              strokeLinecap="round"
              filter="url(#softGlow)"
              opacity="0.88"
            />
            <path
              d="M 352 316 C 354 220, 415 170, 490 170 C 565 170, 626 220, 628 316"
              stroke="#FEF3C7"
              strokeWidth="2.5"
              strokeLinecap="round"
              opacity="0.65"
            />

            {/* Lower gravitational lensing arch */}
            <path
              d="M 336 324 C 340 422, 408 476, 490 476 C 572 476, 640 422, 644 324"
              stroke="url(#lensBottomGrad)"
              strokeWidth="10"
              strokeLinecap="round"
              filter="url(#softGlow)"
              opacity="0.72"
            />
            <path
              d="M 356 326 C 362 408, 418 456, 490 456 C 562 456, 618 408, 624 326"
              stroke="#FDE68A"
              strokeWidth="2"
              strokeLinecap="round"
              opacity="0.52"
            />

            {/* Outer horizontal accretion plasma ribbons */}
            <ellipse
              cx="490"
              cy="322"
              rx="420"
              ry="72"
              stroke="url(#diskGoldLeft)"
              strokeWidth="22"
              opacity="0.45"
              filter="url(#heavyGlow)"
            />
            <ellipse
              cx="490"
              cy="322"
              rx="355"
              ry="52"
              stroke="url(#diskGoldLeft)"
              strokeWidth="9"
              opacity="0.68"
              filter="url(#softGlow)"
            />
          </g>
        </svg>

        {/* Event Horizon pure black core + razor photon ring */}
        <div
          className="absolute left-[52%] top-[50%] -translate-x-1/2 -translate-y-1/2 w-[264px] h-[264px] sm:w-[292px] sm:h-[292px] rounded-full"
          style={{
            background: '#020203',
            boxShadow:
              '0 0 0 1.5px rgba(254, 243, 199, 0.72), 0 0 18px 2px rgba(245, 158, 11, 0.65), 0 0 60px 10px rgba(234, 88, 12, 0.32), inset 0 0 28px rgba(0, 0, 0, 0.98)',
          }}
        >
          {/* Subtle rotating inner photon shimmer */}
          <div
            className="absolute -inset-[2px] rounded-full bh-spin-slow opacity-55"
            style={{
              background:
                'conic-gradient(from 0deg, transparent 0deg, rgba(254, 243, 199, 0.85) 36deg, rgba(245, 158, 11, 0.35) 95deg, transparent 150deg, rgba(251, 146, 60, 0.65) 225deg, rgba(253, 230, 138, 0.85) 275deg, transparent 360deg)',
              WebkitMask:
                'radial-gradient(farthest-side, transparent calc(100% - 3px), #000 calc(100% - 1px))',
              mask: 'radial-gradient(farthest-side, transparent calc(100% - 3px), #000 calc(100% - 1px))',
            }}
          />
        </div>

        {/* Front sweeping accretion disk slicing across event horizon */}
        <svg
          className="absolute left-[52%] top-[50%] -translate-x-1/2 -translate-y-1/2 w-[1040px] h-[340px] max-w-[138vw] bh-disk-animate"
          viewBox="0 0 1040 340"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <defs>
            <linearGradient id="frontBeamMain" x1="40" y1="170" x2="1000" y2="170" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#7C2D12" stopOpacity="0" />
              <stop offset="16%" stopColor="#D97706" stopOpacity="0.42" />
              <stop offset="34%" stopColor="#F59E0B" stopOpacity="0.86" />
              <stop offset="50%" stopColor="#FFFBEB" stopOpacity="0.98" />
              <stop offset="68%" stopColor="#FB923C" stopOpacity="0.82" />
              <stop offset="86%" stopColor="#B45309" stopOpacity="0.32" />
              <stop offset="100%" stopColor="#451A03" stopOpacity="0" />
            </linearGradient>

            <linearGradient id="frontBeamHot" x1="160" y1="170" x2="880" y2="170" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#F59E0B" stopOpacity="0" />
              <stop offset="28%" stopColor="#FDE68A" stopOpacity="0.72" />
              <stop offset="50%" stopColor="#FFFFFF" stopOpacity="0.95" />
              <stop offset="72%" stopColor="#FDE68A" stopOpacity="0.65" />
              <stop offset="100%" stopColor="#F59E0B" stopOpacity="0" />
            </linearGradient>

            <filter id="beamBlur" x="-15%" y="-80%" width="130%" height="260%">
              <feGaussianBlur stdDeviation="8" />
            </filter>
            <filter id="beamSoft" x="-10%" y="-60%" width="120%" height="220%">
              <feGaussianBlur stdDeviation="3" result="b" />
              <feMerge>
                <feMergeNode in="b" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          <path
            d="M 28 168 Q 520 242 1012 162"
            stroke="url(#frontBeamMain)"
            strokeWidth="28"
            strokeLinecap="round"
            opacity="0.58"
            filter="url(#beamBlur)"
          />
          <path
            d="M 90 170 Q 520 228 950 165"
            stroke="url(#frontBeamMain)"
            strokeWidth="10"
            strokeLinecap="round"
            opacity="0.92"
            filter="url(#beamSoft)"
          />
          <path
            d="M 205 178 Q 520 218 835 174"
            stroke="url(#frontBeamHot)"
            strokeWidth="3.2"
            strokeLinecap="round"
            opacity="0.95"
          />
          <path
            d="M 135 186 Q 520 246 905 180"
            stroke="url(#frontBeamMain)"
            strokeWidth="4"
            strokeLinecap="round"
            opacity="0.45"
          />
        </svg>

        {/* Orbiting golden dust embers */}
        <canvas
          ref={canvasRef}
          className="absolute inset-0 w-full h-full opacity-90"
        />
      </div>

      {/* Measured edge vignette for clean frosted contrast near frame edges */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse at 52% 50%, rgba(5, 6, 8, 0.02) 0%, rgba(5, 6, 8, 0.34) 55%, rgba(5, 6, 8, 0.84) 100%)',
        }}
      />
    </div>
  );
}
