// Gambar kecil contoh foto yang baik dan yang kurang baik.
import { SkinSwatch } from "./SkinSwatch";

export type TipKind = "light" | "focus" | "frame" | "clean";

/** Wajah utuh yang disederhanakan, untuk contoh "kotak terlalu besar". */
function Face() {
  return (
    <svg viewBox="0 0 160 160" aria-hidden="true">
      <rect width="160" height="160" fill="#cfd8e6" />
      <path d="M30 70C30 28 58 12 80 12s50 16 50 58c0 8-4 8-6 4C118 50 100 46 80 46S42 50 36 74c-2 4-6 4-6-4Z" fill="#4a3329" />
      <ellipse cx="80" cy="88" rx="46" ry="56" fill="#efc2a4" />
      <path d="M38 62c12-18 28-22 42-22s30 4 42 22c-4-30-22-40-42-40S42 32 38 62Z" fill="#4a3329" />
      <ellipse cx="63" cy="82" rx="6" ry="4" fill="#3b2a2c" />
      <ellipse cx="97" cy="82" rx="6" ry="4" fill="#3b2a2c" />
      <path d="M66 116q14 10 28 0" fill="none" stroke="#b8564f" strokeWidth="4" strokeLinecap="round" />
      <circle cx="56" cy="102" r="3" fill="#d9645a" />
      <circle cx="104" cy="100" r="2.5" fill="#d9645a" />
    </svg>
  );
}

export function TipArt({ kind, good }: { kind: TipKind; good: boolean }) {
  return (
    <span className="tip-art" data-kind={kind} data-good={good}>
      {kind === "frame" && !good ? <Face /> : <SkinSwatch problem="acne" />}
      {kind === "frame" && <span className="tip-box" />}
      {kind === "light" && !good && <span className="tip-shadow" />}
      {kind === "clean" && !good && <span className="tip-makeup" />}
      <span className="tip-badge" aria-hidden="true">{good ? "✓" : "×"}</span>
    </span>
  );
}
