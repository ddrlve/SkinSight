"use client";
import { Accuracy } from "@/components/Accuracy";
import { Analyzer } from "@/components/Analyzer";
import { useI18n } from "@/lib/i18n";

export default function Analyze() {
  const { w, u } = useI18n();
  return (
    <>
      <header className="page-head sky">
        <h1>{w("analyze_title")}</h1>
        <p>{w("analyze_body")} {u("disclaimer")}</p>
      </header>
      <Analyzer />
      <div className="below-tool">
        <Accuracy />
      </div>
    </>
  );
}
