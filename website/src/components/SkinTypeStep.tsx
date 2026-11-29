"use client";
import { useState, type ReactNode } from "react";
import { useI18n } from "@/lib/i18n";

type Answer = "shiny" | "normal" | "dry";
export interface SkinType { kind: "oily" | "dry" | "normal" | "combination"; sensitive: boolean; tzone: Answer; cheek: Answer }

/** Aturan yang sama dengan app Streamlit. */
function kindOf(tzone: Answer, cheek: Answer): SkinType["kind"] {
  if (tzone === "shiny") return cheek === "shiny" ? "oily" : "combination";
  if (cheek === "shiny") return "oily";
  return tzone === "dry" || cheek === "dry" ? "dry" : "normal";
}

interface Props { value: SkinType | null; onChange: (value: SkinType) => void; onBack: () => void; children: ReactNode }

export function SkinTypeStep({ value, onChange, onBack, children }: Props) {
  const { w, u } = useI18n();
  const [tzone, setTzone] = useState<Answer | undefined>(value?.tzone);
  const [cheek, setCheek] = useState<Answer | undefined>(value?.cheek);
  const [sensitive, setSensitive] = useState(value?.sensitive ?? false);

  function save(t: Answer | undefined, c: Answer | undefined, s: boolean) {
    setTzone(t);
    setCheek(c);
    setSensitive(s);
    if (t && c) onChange({ kind: kindOf(t, c), sensitive: s, tzone: t, cheek: c });
  }

  const question = (name: string, title: string, current: Answer | undefined, pick: (a: Answer) => void) => (
    <fieldset className="question">
      <legend>{title}</legend>
      <div className="choices">
        {(["shiny", "normal", "dry"] as const).map((answer) => (
          <label key={answer} className="choice">
            <input type="radio" name={name} checked={current === answer} onChange={() => pick(answer)} />
            <span>{u(`a_${answer}`)}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );

  return (
    <div className="step narrow">
      <h2>{w("type_title")}</h2>
      <p className="muted">{u("type_help")}</p>
      {question("tzone", u("q_tzone"), tzone, (a) => save(a, cheek, sensitive))}
      {question("cheek", u("q_cheek"), cheek, (a) => save(tzone, a, sensitive))}
      <label className="check">
        <input type="checkbox" checked={sensitive} onChange={(event) => save(tzone, cheek, event.target.checked)} />
        <span>{u("q_sensitive")}</span>
      </label>
      <div className="actions sticky">
        <button type="button" className="button" onClick={onBack}>{w("back")}</button>
        {children}
      </div>
    </div>
  );
}
