"use client";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useState } from "react";
import { CLASSES, KB, useI18n } from "@/lib/i18n";
import { checkIngredients, combineRoutine, type Inci, type Ingredient, type Placed, type Report } from "@/lib/ingredients";

const MAX_PRODUCTS = 5;
const rise = { hidden: { opacity: 0, y: 18 }, show: { opacity: 1, y: 0, transition: { type: "spring" as const, stiffness: 260, damping: 26 } } };
interface Product { id: number; name: string; text: string }

export function IngredientChecker() {
  const { lang, w, u } = useI18n();
  const [inci, setInci] = useState<Inci | null>(null);
  const [failed, setFailed] = useState(false);
  const [problem, setProblem] = useState(CLASSES[0]);
  const [products, setProducts] = useState<Product[]>([{ id: 1, name: "", text: "" }]);
  const [checked, setChecked] = useState<{ title: string; text: string }[] | null>(null);
  const [empty, setEmpty] = useState(false);

  useEffect(() => {
    const wanted = new URLSearchParams(location.search).get("problem");
    if (wanted && CLASSES.includes(wanted)) setProblem(wanted);
    fetch("/data/inci.json")
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
      .then(setInci)
      .catch(() => setFailed(true));
  }, []);

  const edit = (id: number, change: Partial<Product>) => setProducts((list) => list.map((p) => (p.id === id ? { ...p, ...change } : p)));

  function check() {
    const filled = products.flatMap((p, i) => {
      const name = p.name.trim() || u("ing_product", { n: i + 1 });
      return p.text.trim() ? [{ title: name, text: p.text }] : [];
    });
    // nama yang sama diberi nomor supaya tetap bisa dibedakan
    const titled = filled.map((p, i) => (filled.findIndex((q) => q.title === p.title) < i ? { ...p, title: `${p.title} (${i + 1})` } : p));
    setEmpty(titled.length === 0);
    setChecked(titled.length ? titled : null);
  }

  const reports: [string, Report][] = inci && checked ? checked.map((p) => [p.title, checkIngredients(p.text, KB.ingredients, inci)]) : [];

  return (
    <div className="ingredients">
      <header className="page-head blush">
        <h1>{w("ing_title")}</h1>
        <p>{u("ing_help")}</p>
      </header>

      <div className="tool glass-card">
        <fieldset className="question">
          <legend>{u("ing_problem")}</legend>
          <div className="choices">
            {CLASSES.map((key) => (
              <label key={key} className="choice">
                <input type="radio" name="problem" checked={problem === key} onChange={() => setProblem(key)} />
                <span>{KB.problems[key].name[lang]}</span>
              </label>
            ))}
          </div>
        </fieldset>

        <ol className="products">
          <AnimatePresence initial={false}>
          {products.map((p, i) => (
            <motion.li key={p.id} className="product" layout initial={{ opacity: 0, scale: 0.94 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.94 }} transition={{ type: "spring", stiffness: 320, damping: 28 }}>
              <div className="product-head">
                <strong>{u("ing_product", { n: i + 1 })}</strong>
                {products.length > 1 && (
                  <button type="button" className="text-button" onClick={() => setProducts((list) => list.filter((x) => x.id !== p.id))}>{w("remove")}</button>
                )}
              </div>
              <label>
                <span>{u("ing_name")}</span>
                <input type="text" value={p.name} onChange={(e) => edit(p.id, { name: e.target.value })} />
              </label>
              <label>
                <span>{u("ing_input")}</span>
                <textarea rows={4} value={p.text} placeholder="Aqua, Glycerin, Salicylic Acid, Parfum" onChange={(e) => edit(p.id, { text: e.target.value })} />
              </label>
            </motion.li>
          ))}
          </AnimatePresence>
        </ol>

        <div className="actions">
          <button type="button" className="button" disabled={products.length >= MAX_PRODUCTS}
            onClick={() => setProducts((list) => [...list, { id: Math.max(...list.map((x) => x.id)) + 1, name: "", text: "" }])}>
            {u("ing_add")}
          </button>
          <button type="button" className="button primary" disabled={!inci} onClick={check}>{u("ing_check")}</button>
        </div>
        {!inci && !failed && <p className="muted">{w("ing_loading")}</p>}
        {failed && <p className="notice danger" role="alert">{w("ing_failed")}</p>}
        {empty && <p className="notice">{u("ing_empty")}</p>}
      </div>

      {inci && reports.length > 0 && <RoutineReport inci={inci} reports={reports} problem={problem} />}
    </div>
  );
}

function RoutineReport({ inci, reports, problem }: { inci: Inci; reports: [string, Report][]; problem: string }) {
  const { lang, u } = useI18n();
  const routine = combineRoutine(reports, problem);
  const label = (e: Ingredient) => (e.name[lang] === e.name.en ? e.name.en : `${e.name.en} (${e.name[lang]})`);
  const used = (names: string[]) => (reports.length > 1 ? <span className="used">{names.join(", ")}</span> : null);
  const cautions = routine.cautions.flatMap(([entry, names]) =>
    [entry.pregnancy, entry.caution].flatMap((text) => (text ? [{ entry, names, text: text[lang] }] : [])),
  );
  const strongNames = routine.strong.map(([e, names]: Placed) => (reports.length > 1 ? `${e.name.en} (${names.join(", ")})` : e.name.en)).join(", ");
  const sources = [...new Set(reports.flatMap(([, r]) => r.found.flatMap((e) => e.sources)))];

  return (
    <motion.section className="report" aria-live="polite" initial="hidden" animate="show" variants={{ show: { transition: { staggerChildren: 0.08 } } }}>
      <motion.article variants={rise} className="card verdict" data-problem={problem}>
        <h2>{u("ing_match", { problem: KB.problems[problem].name[lang] })}</h2>
        {routine.relevant.length === 0 && <p>{u("ing_none")}</p>}
        <ul className="list">
          {routine.relevant.map(([e, names]) => <li key={e.name.en}><strong>{label(e)}</strong> {used(names)} {e.note?.[lang]}</li>)}
        </ul>
      </motion.article>

      {(cautions.length > 0 || routine.stacked) && (
        <motion.article variants={rise} className="card caution">
          <h3>{u("ing_caution")}</h3>
          <ul className="list">
            {cautions.map((c) => <li key={c.entry.name.en + c.text}><strong>{label(c.entry)}</strong> {used(c.names)} {c.text}</li>)}
            {routine.stacked && <li>{u("ing_stack", { names: strongNames })}</li>}
          </ul>
        </motion.article>
      )}

      <h2>{u("ing_per_product")}</h2>
      {reports.map(([title, report]) => (
        <details key={title} className="card product-report" open={reports.length === 1}>
          <summary>{title}</summary>
          <ul className="list">
            {report.found.filter((e) => e.note).map((e) => <li key={e.name.en}><strong>{label(e)}</strong> {e.note![lang]}</li>)}
          </ul>
          {report.listed.length > 0 && (
            <>
              <h3>{u("ing_functions")}</h3>
              <dl className="functions">
                {report.listed.map(([part, functions], i) => (
                  <div key={`${part}-${i}`}>
                    <dt>{part}</dt>
                    <dd>{functions.map((f) => inci.functions[f][lang]).join(", ") || u("ing_no_function")}</dd>
                  </div>
                ))}
              </dl>
            </>
          )}
          {report.guessed.map(([typed, name]) => <p key={typed} className="muted">{u("ing_guess", { typed, name })}</p>)}
          {report.unknown.length > 0 && <p className="notice">{u("ing_unknown", { names: report.unknown.join(", ") })}</p>}
          <p className="muted">{u("ing_limit", { known: report.total - report.unknown.length, total: report.total })}</p>
        </details>
      ))}
      <p className="muted">{u("ing_functions_note")}</p>
      <details className="card">
        <summary>{u("sources")}</summary>
        <ul className="list">
          {sources.map((s) => <li key={s}><a href={KB.sources[s].url} target="_blank" rel="noreferrer">{KB.sources[s].title}</a></li>)}
          <li><a href={inci._source.url} target="_blank" rel="noreferrer">{inci._source.title}</a></li>
        </ul>
      </details>
    </motion.section>
  );
}
