"use client";
// Cari produk di Open Beauty Facts (database terbuka, ODbL) supaya ingredients tidak perlu diketik.
// Hanya teks pencarian yang dikirim. Banyak produk lokal belum ada atau belum punya daftar ingredients.
import { useState, type FormEvent } from "react";
import { useI18n } from "@/lib/i18n";

interface Found { name: string; brand: string; ingredients: string }

const API = "https://world.openbeautyfacts.org/cgi/search.pl";

async function search(query: string): Promise<Found[]> {
  const url = `${API}?search_terms=${encodeURIComponent(query)}&search_simple=1&json=1&page_size=30&fields=product_name,brands,ingredients_text,ingredients_text_en`;
  const response = await fetch(url, { referrerPolicy: "no-referrer" });
  if (!response.ok) throw new Error(String(response.status));
  const data: { products?: Record<string, string>[] } = await response.json();
  return (data.products ?? [])
    .map((p) => ({
      name: String(p.product_name ?? "").slice(0, 160),
      brand: String(p.brands ?? "").slice(0, 80),
      ingredients: String(p.ingredients_text_en || p.ingredients_text || "").trim().slice(0, 5000),
    }))
    .filter((p) => p.name && p.ingredients)
    .slice(0, 8);
}

export function ProductSearch({ onPick }: { onPick: (name: string, ingredients: string) => void }) {
  const { w } = useI18n();
  const [query, setQuery] = useState("");
  const [state, setState] = useState<"idle" | "busy" | "done" | "error">("idle");
  const [results, setResults] = useState<Found[]>([]);

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (query.trim().length < 2) return;
    setState("busy");
    try {
      setResults(await search(query.trim()));
      setState("done");
    } catch {
      setState("error");
    }
  }

  return (
    <div className="product-search">
      <form onSubmit={submit} className="search-field">
        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
          <circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" />
        </svg>
        <input type="search" enterKeyHint="search" maxLength={80} value={query} placeholder={w("search_placeholder")} aria-label={w("search_label")}
          onChange={(e) => { setQuery(e.target.value); setState("idle"); }}
          onKeyDown={(e) => e.key === "Escape" && setState("idle")} />
        <button type="submit" className="button primary" disabled={state === "busy" || query.trim().length < 2}>
          {state === "busy" ? <span className="spinner" aria-label="..." /> : w("search_button")}
        </button>
      </form>
      {state === "done" && (
        <ul className="search-results" data-lenis-prevent>
          {results.length === 0 && <li className="search-empty">{w("search_none")}</li>}
          {results.map((r, i) => (
            <li key={`${r.name}-${i}`}>
              <button type="button" onClick={() => { onPick([r.brand, r.name].filter(Boolean).join(" "), r.ingredients); setState("idle"); setQuery(""); }}>
                <strong>{r.name}</strong>
                {r.brand && <span>{r.brand}</span>}
              </button>
            </li>
          ))}
        </ul>
      )}
      {state === "error" && <p className="notice">{w("search_error")}</p>}
      <p className="search-note">{w("search_note")}</p>
    </div>
  );
}
