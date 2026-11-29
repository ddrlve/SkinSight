// Cek daftar ingredients. Aturan pencocokan nama, bukan model.
// Port dari app/streamlit_app.py, diuji kesetaraannya di tests/.

export type Lang = "id" | "en";
export type Text = Record<Lang, string>;

export interface Ingredient {
  name: Text;
  match: string[];
  alias?: string[];
  prefix?: boolean;
  helps: string[];
  strong?: boolean;
  note?: Text;
  caution?: Text;
  dry_skin?: boolean;
  pregnancy?: Text;
  sources: string[];
}

export interface Inci {
  _source: { title: string; url: string };
  functions: Record<string, Text>;
  entries: [string, string[]][];
  index: Record<string, number>;
}

export interface Report {
  found: Ingredient[];
  guessed: [string, string][];
  similar: [string, string][];
  listed: [string, string[]][];
  unknown: string[];
  total: number;
}

const TYPO_CUTOFF = 0.85;
const squash = (text: string) => text.split(/\s+/).filter(Boolean).join(" ");
const trimChars = (text: string, chars: RegExp) => text.replace(new RegExp(`^(?:${chars.source})+|(?:${chars.source})+$`, "g"), "");
const clean = (text: string) => trimChars(squash(text), /[ .*:-]/);
const dropPercent = (text: string) => text.toLowerCase().replace(/\d+([.,]\d+)?\s*%/g, " ");

/** Pecah teks label menjadi daftar bahan. Koma di antara angka (1,2-Hexanediol) tidak dipecah. */
export function splitList(text: string): string[] {
  return text
    .replace(/^\s*(ingredients|komposisi|composition)\s*:/i, "")
    .split(/(?<!\d),|,(?!\d)|[;\n•]/)
    .map((part) => trimChars(part, /[ .]/))
    .filter(Boolean);
}

/** "Parfum (Fragrance) 1%" menjadi {"parfum", "fragrance"}. */
export function namesIn(part: string): string[] {
  return [...new Set(dropPercent(part).split(/[()[\]/]/).map(clean).filter(Boolean))];
}

const knownNames = (entry: Ingredient) => [...entry.match, ...(entry.alias ?? [])];

function matches(names: string[], entry: Ingredient): boolean {
  return knownNames(entry).some(
    (known) => names.includes(known) || (entry.prefix === true && names.some((n) => n.startsWith(`${known} `))),
  );
}

/** Jumlah karakter yang cocok menurut algoritma difflib (Ratcliff/Obershelp). */
function matched(a: string, b: string): number {
  let best = 0;
  let endA = 0;
  let endB = 0;
  let previous = new Array<number>(b.length + 1).fill(0);
  for (let i = 1; i <= a.length; i++) {
    const row = new Array<number>(b.length + 1).fill(0);
    for (let j = 1; j <= b.length; j++) {
      if (a[i - 1] !== b[j - 1]) continue;
      row[j] = previous[j - 1] + 1;
      if (row[j] > best) [best, endA, endB] = [row[j], i, j];
    }
    previous = row;
  }
  if (best === 0) return 0;
  return best + matched(a.slice(0, endA - best), b.slice(0, endB - best)) + matched(a.slice(endA), b.slice(endB));
}

export const similarity = (a: string, b: string) => (a.length + b.length ? (2 * matched(a, b)) / (a.length + b.length) : 1);

/** Untuk salah ketik: bahan tabel dengan nama paling mirip (minimal 85%, nama minimal 5 huruf). */
function closest(names: string[], table: Ingredient[]): Ingredient | null {
  for (const name of [...names].sort((a, b) => b.length - a.length)) {
    if (name.length < 5) continue;
    let best: Ingredient | null = null;
    let score = TYPO_CUTOFF;
    for (const entry of table) {
      for (const known of knownNames(entry)) {
        const value = similarity(known, name);
        if (value >= score) [best, score] = [entry, value];
      }
    }
    if (best) return best;
  }
  return null;
}

/** Cari satu bahan di kamus INCI: nama utuh dulu, lalu nama di dalam atau di luar kurung. */
function lookup(part: string, inci: Inci): [string, string[]] | null {
  const candidates = [clean(dropPercent(part)), ...namesIn(part).sort((a, b) => b.length - a.length)];
  for (const name of candidates) {
    if (Object.hasOwn(inci.index, name)) return inci.entries[inci.index[name]];
  }
  return null;
}

/** Nama persis tidak ada: cari nama dengan dua kata awal dan kata akhir yang sama.
 *  Contoh "Centella Asiatica Extract" menjadi "CENTELLA ASIATICA LEAF EXTRACT". */
function family(part: string, inci: Inci): [string, string[]] | null {
  const words = clean(dropPercent(part)).split(" ");
  if (words.length < 3) return null;
  const head = `${words[0]} ${words[1]} `;
  const tail = ` ${words[words.length - 1]}`;
  let best: string | null = null;
  for (const key of Object.keys(inci.index)) {
    if (!key.startsWith(head) || !key.endsWith(tail) || key.includes("/")) continue;
    if (best === null || key.length < best.length || (key.length === best.length && key < best)) best = key;
  }
  return best === null ? null : inci.entries[inci.index[best]];
}

export function checkIngredients(text: string, table: Ingredient[], inci: Inci): Report {
  const report: Report = { found: [], guessed: [], similar: [], listed: [], unknown: [], total: 0 };
  const parts = splitList(text);
  report.total = parts.length;
  for (const part of parts) {
    const names = namesIn(part);
    let hits = table.filter((entry) => matches(names, entry));
    let record = lookup(part, inci);
    if (!hits.length && !record) {
      record = family(part, inci);
      if (record) report.similar.push([part, record[0]]);
    }
    // salah ketik hanya ditebak kalau nama itu memang tidak ada ("retinal" bukan salah ketik "retinol")
    if (!hits.length && !record) {
      const guess = closest(names, table);
      if (guess) {
        report.guessed.push([part, guess.name.en]);
        hits = [guess];
      }
    }
    if (record || hits.length) report.listed.push([part, record ? record[1] : []]);
    else report.unknown.push(part);
    for (const entry of hits) if (!report.found.includes(entry)) report.found.push(entry);
  }
  return report;
}

export type Placed = [Ingredient, string[]]; // bahan dan nama produk yang memakainya

export function combineRoutine(reports: [string, Report][], problem: string) {
  const where = new Map<string, Placed>();
  for (const [product, report] of reports) {
    for (const entry of report.found) {
      if (!where.has(entry.name.en)) where.set(entry.name.en, [entry, []]);
      where.get(entry.name.en)![1].push(product);
    }
  }
  const items = [...where.values()];
  const strong = items.filter(([e]) => e.strong);
  return {
    relevant: items.filter(([e]) => e.helps.includes(problem)),
    cautions: items.filter(([e]) => e.caution || e.pregnancy),
    strong,
    stacked: strong.length >= 2 || strong.some(([, products]) => products.length > 1),
  };
}

// ---------------- kecocokan (hanya dari nama bahan) ----------------
export type SkinKind = "dry" | "oily" | "sensitive" | "pregnant";
export interface Fit {
  problems: { key: string; names: string[]; uv: boolean }[];
  types: { kind: SkinKind; status: "good" | "care" | "unknown"; names: string[] }[];
}

const SUN_PROBLEMS = ["acne", "blackheads_pores", "dark_spots", "wrinkles"]; // sunscreen ada di tips keempatnya
const OILY_HELPERS = ["Salicylic acid"]; // AAD: pori besar sering pada kulit berminyak, salicylic acid dianjurkan

/** Masalah dan tipe kulit yang didukung sebuah daftar bahan. Tidak ada klaim di luar tabel bersumber dan filter UV. */
export function fitOf(report: Report): Fit {
  const uv = report.listed.some(([, functions]) => functions.includes("uv-filter"));
  const problems = SUN_PROBLEMS.map((key) => ({
    key,
    names: report.found.filter((e) => e.helps.includes(key)).map((e) => e.name.en),
    uv: uv && (key === "dark_spots" || key === "wrinkles"),
  })).filter((p) => p.names.length > 0 || p.uv);
  const names = (test: (e: Ingredient) => boolean) => report.found.filter(test).map((e) => e.name.en);
  const dry = names((e) => e.dry_skin === true);
  const oily = names((e) => OILY_HELPERS.includes(e.name.en));
  const irritants = names((e) => e.name.en === "Fragrance" || e.name.en === "Alcohol" || e.strong === true);
  const pregnancy = names((e) => e.pregnancy !== undefined);
  return {
    problems,
    types: [
      { kind: "dry", status: dry.length ? "good" : "unknown", names: dry },
      { kind: "oily", status: oily.length ? "good" : "unknown", names: oily },
      { kind: "sensitive", status: irritants.length ? "care" : "unknown", names: irritants },
      { kind: "pregnant", status: pregnancy.length ? "care" : "unknown", names: pregnancy },
    ],
  };
}
