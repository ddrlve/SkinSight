"use client";
import { Accuracy } from "@/components/Accuracy";
import { Analyzer } from "@/components/Analyzer";
import { useI18n } from "@/lib/i18n";
import { FlashHeading } from "@/lib/motion";

export default function Analyze() {
  const { w, u } = useI18n();
  return (
    <>
      <header className="page-head">
        <FlashHeading as="h1" text={w("analyze_title")} />
        <p>{w("analyze_body")} {u("disclaimer")}</p>
      </header>
      <Analyzer />
      <div className="below-tool">
        <Accuracy />
      </div>
    </>
  );
}
