import { useState, useEffect, useRef, useMemo } from "react";
import type {
  StudioDocument,
  WorkspaceTab,
  Recipe,
  FiringResult,
} from "@/shared/types";
import { loadDocument, saveDocument } from "@/shared/storage";
import { copyRecipe } from "@/shared/document";
import {
  evaluateRecipe,
  pinComparison,
  loadComparison,
  dropComparison,
} from "@/features/firing";
import { collectWork, removeWork, reuseWork } from "@/features/gallery";
export function useStudio() {
  const [document, setDocument] = useState<StudioDocument>(loadDocument);
  const [tab, setTab] = useState<WorkspaceTab>("form");
  const [progress, setProgress] = useState<number | null>(null);
  const [result, setResult] = useState<FiringResult | null>(null);
  const [runningResult, setRunningResult] = useState<FiringResult | null>(null);
  const [savingError, setSavingError] = useState<string | null>(null);
  const activeRun = useRef<{ start: number; result: FiringResult } | null>(
    null,
  );
  const prediction = useMemo(
    () => evaluateRecipe(document.recipe),
    [document.recipe],
  );
  useEffect(() => {
    setSavingError(saveDocument(document));
  }, [document]);
  useEffect(() => {
    const timer = window.setInterval(() => {
      const run = activeRun.current;
      if (!run) return;
      const next = Math.min(1, (performance.now() - run.start) / 8000);
      if (next >= 1) {
        setResult(run.result);
        setRunningResult(null);
        activeRun.current = null;
        setProgress(null);
      } else setProgress(next);
    }, 80);
    return () => window.clearInterval(timer);
  }, []);
  const changeRecipe = (recipe: Recipe) =>
    setDocument((current) => ({ ...current, recipe }));
  const confirmSlip = () =>
    setDocument((current) => ({
      ...current,
      recipe: { ...current.recipe, slipConfirmed: true },
    }));
  const start = () => {
    if (activeRun.current) return;
    const frozen = copyRecipe(document.recipe);
    const nextResult = evaluateRecipe(frozen);
    activeRun.current = { start: performance.now(), result: nextResult };
    setResult(null);
    setRunningResult(nextResult);
    setProgress(0);
    setTab("firing");
  };
  return {
    document,
    tab,
    setTab,
    progress,
    result,
    runningResult,
    prediction,
    savingError,
    changeRecipe,
    confirmSlip,
    start,
    pin: () => setDocument(pinComparison),
    load: (recipe: Recipe) =>
      setDocument((current) => loadComparison(current, recipe)),
    drop: (id: string) => setDocument((current) => dropComparison(current, id)),
    collect: () => {
      if (result) setDocument((current) => collectWork(current, result));
    },
    remove: (id: string) => setDocument((current) => removeWork(current, id)),
    reuse: (work: FiringResult) => {
      setDocument((current) => reuseWork(current, work));
      setResult(null);
      setTab("form");
    },
  };
}
