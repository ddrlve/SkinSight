"use client";
import { useId } from "react";

// Ilustrasi contoh kulit per masalah (digambar, bukan foto dataset, karena lisensi foto dataset tidak jelas).
// Posisi titik dibuat dari angka acak ber-seed, jadi gambar selalu sama di server dan browser.

// Generator dibuat baru di setiap render, jadi urutan angkanya selalu sama (aman saat hydration).
function random(seed: number) {
  let state = seed;
  return () => {
    state = (state * 16807) % 2147483647;
    return Math.round((state / 2147483647) * 1000) / 1000;
  };
}

const SKIN = ["#f3c9ae", "#e9b596", "#f6d3bd"];

function Acne({ seed }: { seed: number }) {
  const r = random(seed);
  return (
    <>
      {Array.from({ length: 9 }, (_, i) => {
        const x = 18 + r() * 124, y = 18 + r() * 124, s = 4 + r() * 6;
        return (
          <g key={i}>
            <circle cx={x} cy={y} r={s * 2.2} fill="#e88f86" opacity="0.35" />
            <circle cx={x} cy={y} r={s} fill="#d9645a" />
            {i % 3 === 0 && <circle cx={x} cy={y - s * 0.2} r={s * 0.45} fill="#fff6e8" />}
            <circle cx={x - s * 0.35} cy={y - s * 0.4} r={s * 0.25} fill="#fff" opacity="0.7" />
          </g>
        );
      })}
    </>
  );
}

function Pores({ seed }: { seed: number }) {
  const r = random(seed);
  return (
    <>
      {Array.from({ length: 70 }, (_, i) => {
        const x = 8 + r() * 144, y = 8 + r() * 144;
        return <circle key={`p${i}`} cx={x} cy={y} r={1 + r() * 1.6} fill="#c98f76" opacity="0.7" />;
      })}
      {Array.from({ length: 22 }, (_, i) => {
        const x = 12 + r() * 136, y = 12 + r() * 136;
        return <circle key={`b${i}`} cx={x} cy={y} r={1.6 + r() * 1.8} fill="#3d2a24" />;
      })}
    </>
  );
}

function DarkSpots({ seed }: { seed: number }) {
  const r = random(seed);
  return (
    <>
      {Array.from({ length: 7 }, (_, i) => {
        const x = 20 + r() * 120, y = 20 + r() * 120, w = 6 + r() * 14;
        return <ellipse key={i} cx={x} cy={y} rx={w} ry={w * (0.6 + r() * 0.4)} transform={`rotate(${r() * 180} ${x} ${y})`} fill="#a8694a" opacity={0.45 + r() * 0.35} />;
      })}
      {Array.from({ length: 12 }, (_, i) => (
        <circle key={`f${i}`} cx={10 + r() * 140} cy={10 + r() * 140} r={1.5 + r() * 2} fill="#9a5e42" opacity="0.6" />
      ))}
    </>
  );
}

function Wrinkles({ seed }: { seed: number }) {
  const r = random(seed);
  return (
    <>
      {Array.from({ length: 6 }, (_, i) => {
        const y = 24 + i * 22 + r() * 6, bend = 8 + r() * 10;
        return (
          <g key={i} fill="none" strokeLinecap="round">
            <path d={`M ${10 + r() * 20} ${y} Q 80 ${y - bend} ${140 + r() * 10} ${y + r() * 6}`} stroke="#b07a62" strokeWidth={1.6 + r() * 1.4} />
            <path d={`M ${14 + r() * 20} ${y + 2.5} Q 80 ${y - bend + 2.5} ${138 + r() * 10} ${y + 3}`} stroke="#fde3d2" strokeWidth="1" opacity="0.8" />
          </g>
        );
      })}
    </>
  );
}

const DRAW = { acne: Acne, blackheads_pores: Pores, dark_spots: DarkSpots, wrinkles: Wrinkles };
const SEED = { acne: 11, blackheads_pores: 23, dark_spots: 37, wrinkles: 41 };

export function SkinSwatch({ problem, className, title }: { problem: keyof typeof DRAW; className?: string; title?: string }) {
  const Draw = DRAW[problem];
  const id = useId();
  return (
    <svg viewBox="0 0 160 160" preserveAspectRatio="xMidYMid slice" className={className} role={title ? "img" : undefined} aria-label={title} aria-hidden={title ? undefined : true}>
      <defs>
        <radialGradient id={id} cx="35%" cy="30%" r="85%">
          <stop offset="0%" stopColor={SKIN[2]} />
          <stop offset="60%" stopColor={SKIN[0]} />
          <stop offset="100%" stopColor={SKIN[1]} />
        </radialGradient>
      </defs>
      <rect width="160" height="160" fill={`url(#${id})`} />
      <Draw seed={SEED[problem]} />
    </svg>
  );
}

export type SwatchKey = keyof typeof DRAW;
