"use client";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { CLASSES, KB, useI18n, type Key } from "@/lib/i18n";
import { checkIngredients, combineRoutine, fitOf, splitList, type Inci, type Ingredient, type Placed, type Report } from "@/lib/ingredients";
import { RevealHeading, scrollToElement } from "@/lib/motion";
import { ProductSearch } from "./ProductSearch";

const MAX_PRODUCTS = 10;
const spring = { type: "spring" as const, stiffness: 300, damping: 30 };
interface Product { id: number; name: string; text: string; mode: "search" | "paste"; open: boolean }

const blank = (id: number): Product => ({ id, name: "", text: "", mode: "search", open: true });

function ProductCard({ product, index, onEdit, onRemove }: { product: Product; index: number; onEdit: (change: Partial<Product>) => void; onRemove?: () => void }) {
  const { w, u } = useI18n();
  const count = splitList(product.text).length;
  const title = product.name.trim() || u("ing_product", { n: index + 1 });
  return (
    <motion.li layout className="product" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, scale: 0.96 }} transition={spring}>
      <motion.div layout="position" className="product-head">
        <span className="product-index">{index + 1}</span>
        <div className="product-title">
          <strong>{title}</strong>
          <span>{count ? w("count_ing", { n: count }) : w("empty_product")}</span>
        </div>
        <button type="button" className="text-button" aria-expanded={product.open} onClick={() => onEdit({ open: !product.open })}>
          {product.open ? w("done_product") : w("edit_product")}
        </button>
        {onRemove && <button type="button" className="icon-button small" aria-label={`${w("remove")} ${title}`} onClick={onRemove}>×</button>}
      </motion.div>

      {product.open && (
        <motion.div layout="position" className="product-body">
          <div className="segmented" role="tablist">
            {(["search", "paste"] as const).map((mode) => (
              <button key={mode} type="button" role="tab" aria-selected={product.mode === mode} onClick={() => onEdit({ mode })}>
                {product.mode === mode && <motion.span layoutId={`seg-${product.id}`} className="pill" transition={spring} />}
                <span className="pill-label">{w(`tab_${mode}` as Key)}</span>
              </button>
            ))}
          </div>
          {product.mode === "search" ? (
            <ProductSearch onPick={(name, text) => onEdit({ name, text, mode: "paste" })} />
          ) : (
            <>
              <label className="field">
                <span>{u("ing_name")}</span>
                <input type="text" maxLength={160} value={product.name} onChange={(e) => onEdit({ name: e.target.value })} />
              </label>
              <label className="field">
                <span>{u("ing_input")}</span>
                <textarea rows={6} maxLength={5000} data-lenis-prevent value={product.text} placeholder="Aqua, Glycerin, Salicylic Acid, Parfum" onChange={(e) => onEdit({ text: e.target.value })} />
              </label>
            </>
          )}
        </motion.div>
      )}
    </motion.li>
  );
}

export function IngredientChecker() {
  const { lang, w, u } = useI18n();
  const [inci, setInci] = useState<Inci | null>(null);
  const [failed, setFailed] = useState(false);
  const [problem, setProblem] = useState(CLASSES[0]);
  const [products, setProducts] = useState<Product[]>([blank(1)]);
  const [checked, setChecked] = useState<{ title: string; text: string }[] | null>(null);
  const [empty, setEmpty] = useState(false);
  const report = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const wanted = new URLSearchParams(location.search).get("problem");
    if (wanted && CLASSES.includes(wanted)) setProblem(wanted);
    fetch("/data/inci.json")
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
      .then(setInci)
      .catch(() => setFailed(true));
  }, []);

  useEffect(() => {
    if (checked) scrollToElement(report.current);
  }, [checked]);

  const edit = (id: number, change: Partial<Product>) => setProducts((list) => list.map((p) => (p.id === id ? { ...p, ...change } : p)));

  function check() {
    const filled = products.flatMap((p, i) => (p.text.trim() ? [{ title: p.name.trim() || u("ing_product", { n: i + 1 }), text: p.text }] : []));
    // nama yang sama diberi nomor supaya tetap bisa dibedakan
    const titled = filled.map((p, i) => (filled.findIndex((q) => q.title === p.title) < i ? { ...p, title: `${p.title} (${i + 1})` } : p));
    setEmpty(titled.length === 0);
    setChecked(titled.length ? titled : null);
    if (titled.length) setProducts((list) => list.map((p) => ({ ...p, open: !p.text.trim() })));
  }

  // produk baru dibuka, yang lain diringkas
  const add = () => setProducts((list) => [...list.map((p) => ({ ...p, open: false })), blank(Math.max(...list.map((p) => p.id)) + 1)]);

  const reports: [string, Report][] = inci && checked ? checked.map((p) => [p.title, checkIngredients(p.text, KB.ingredients, inci)]) : [];

  return (
    <div className="ingredients">
      <header className="page-head">
        <RevealHeading as="h1" text={w("ing_title")} />
        <p>{w("ing_lead", { n: MAX_PRODUCTS })}</p>
      </header>

      <div className="narrow-column">
        <fieldset className="question">
          <legend>{u("ing_problem")}</legend>
          <div className="chips">
            {CLASSES.map((key) => (
              <label key={key} className="choice" data-problem={key}>
                <input type="radio" name="problem" checked={problem === key} onChange={() => setProblem(key)} />
                <span>{KB.problems[key].name[lang]}</span>
              </label>
            ))}
          </div>
        </fieldset>

        <ol className="products">
          <AnimatePresence initial={false}>
            {products.map((p, i) => (
              <ProductCard key={p.id} product={p} index={i} onEdit={(change) => edit(p.id, change)}
                onRemove={products.length > 1 ? () => setProducts((list) => list.filter((x) => x.id !== p.id)) : undefined} />
            ))}
          </AnimatePresence>
        </ol>

        <button type="button" className="add-product" disabled={products.length >= MAX_PRODUCTS} onClick={add}>+ {u("ing_add")}</button>
        {products.length >= MAX_PRODUCTS && <p className="muted center-text">{w("ing_max", { n: MAX_PRODUCTS })}</p>}
        <button type="button" className="button primary wide" disabled={!inci} onClick={check}>{u("ing_check")}</button>
        {!inci && !failed && <p className="muted center-text">{w("ing_loading")}</p>}
        {failed && <p className="notice danger" role="alert">{w("ing_failed")}</p>}
        {empty && <p className="notice">{u("ing_empty")}</p>}
      </div>

      <div ref={report}>{inci && reports.length > 0 && <RoutineReport inci={inci} reports={reports} problem={problem} />}</div>
    </div>
  );
}

/** Untuk satu produk: masalah kulit dan tipe kulit apa yang didukung bahan-bahannya. */
function FitCard({ report, problem }: { report: Report; problem: string }) {
  const { lang, w, u } = useI18n();
  const fit = fitOf(report);
  return (
    <div className="fit">
      <h4>{w("fit_problems")}</h4>
      {fit.problems.length === 0 && <p className="muted">{w("fit_none")}</p>}
      <ul className="fit-problems">
        {fit.problems.map((p) => (
          <li key={p.key} data-problem={p.key}>
            <strong>{KB.problems[p.key].name[lang]}{p.key === problem && <em>{w("fit_selected")}</em>}</strong>
            {p.names.length > 0 && <span>{p.names.join(", ")}</span>}
            {p.uv && <span>{w("reason_uv")}</span>}
          </li>
        ))}
      </ul>
      {!fit.problems.some((p) => p.key === problem) && <p className="muted">{u("ing_none")}</p>}
      <h4>{w("fit_types")}</h4>
      <ul className="fit-types">
        {fit.types.map((type) => (
          <li key={type.kind} data-status={type.status}>
            <strong>{w(`type_${type.kind}` as Key)}</strong>
            <span className="status">{w(`st_${type.status}` as Key)}</span>
            <span>{type.names.length ? type.names.join(", ") : w(type.kind === "sensitive" ? "st_nothing" : "st_no_flag")}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function RoutineReport({ inci, reports, problem }: { inci: Inci; reports: [string, Report][]; problem: string }) {
  const { lang, w, u } = useI18n();
  const routine = combineRoutine(reports, problem);
  const label = (e: Ingredient) => (e.name[lang] === e.name.en ? e.name.en : `${e.name.en} (${e.name[lang]})`);
  const used = (names: string[]) => (reports.length > 1 ? <span className="used">{names.join(", ")}</span> : null);
  const cautions = routine.cautions.flatMap(([entry, names]) =>
    [entry.pregnancy, entry.caution].flatMap((text) => (text ? [{ entry, names, text: text[lang] }] : [])),
  );
  const strongNames = routine.strong.map(([e, names]: Placed) => (reports.length > 1 ? `${e.name.en} (${names.join(", ")})` : e.name.en)).join(", ");
  const sources = [...new Set(reports.flatMap(([, r]) => r.found.flatMap((e) => e.sources)))];

  return (
    <section className="report narrow-column" aria-live="polite">
      {(cautions.length > 0 || routine.stacked) && (
        <article className="card caution">
          <h3>{u("ing_caution")}</h3>
          <ul className="list">
            {cautions.map((c) => <li key={c.entry.name.en + c.text}><strong>{label(c.entry)}</strong> {used(c.names)} {c.text}</li>)}
            {routine.stacked && <li>{u("ing_stack", { names: strongNames })}</li>}
          </ul>
        </article>
      )}

      <h2>{w("fit_title")}</h2>
      {reports.map(([title, report]) => (
        <article key={title} className="card product-report">
          <h3>{title}</h3>
          <FitCard report={report} problem={problem} />
          {report.found.some((e) => e.note) && (
            <details>
              <summary>{u("ing_match", { problem: KB.problems[problem].name[lang] })}</summary>
              <ul className="list">
                {report.found.filter((e) => e.note).map((e) => <li key={e.name.en}><strong>{label(e)}</strong> {e.note![lang]}</li>)}
              </ul>
            </details>
          )}
          {report.listed.length > 0 && (
            <details>
              <summary>{u("ing_functions")} ({report.listed.length})</summary>
              <dl className="functions">
                {report.listed.map(([part, functions], i) => (
                  <div key={`${part}-${i}`}>
                    <dt>{part}</dt>
                    <dd>{functions.map((f) => inci.functions[f][lang]).join(", ") || u("ing_no_function")}</dd>
                  </div>
                ))}
              </dl>
              {report.similar.map(([typed, name]) => <p key={`s-${typed}`} className="muted">{u("ing_similar", { typed, name })}</p>)}
            </details>
          )}
          {report.guessed.map(([typed, name]) => <p key={typed} className="muted">{u("ing_guess", { typed, name })}</p>)}
          {report.unknown.length > 0 && <p className="notice">{u("ing_unknown", { names: report.unknown.join(", ") })}</p>}
          <p className="muted">{u("ing_limit", { known: report.total - report.unknown.length, total: report.total })}</p>
        </article>
      ))}
      <p className="muted">{w("fit_note")} {u("ing_functions_note")}</p>
      <details className="card">
        <summary>{u("sources")}</summary>
        <ul className="list">
          {sources.map((s) => <li key={s}><a href={KB.sources[s].url} target="_blank" rel="noreferrer">{KB.sources[s].title}</a></li>)}
          <li><a href={inci._source.url} target="_blank" rel="noreferrer">{inci._source.title}</a></li>
        </ul>
      </details>
    </section>
  );
}
