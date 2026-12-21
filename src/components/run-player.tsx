import { useCallback, useEffect, useRef, useState } from "react";
import type { RunStep } from "@/domain/automation";

const STEP_MS = 800;
export interface RunState { steps: RunStep[]; done: number; phase: "idle" | "playing" | "finished"; staffDone: boolean }
const IDLE: RunState = { steps: [], done: 0, phase: "idle", staffDone: false };

export const prefersReducedMotion = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
/** Automatic steps play up to the first staff step that follows them. A first step done by a person is done by the start button. */
const stopIndex = (steps: RunStep[]) => { const i = steps.findIndex((s, n) => n > 0 && s.kind !== "auto"); return i === -1 ? steps.length : i; };

/** Plays a list of steps, one after another. Starting again, resetting or leaving the page cancels anything still playing. */
export function useRunPlayer() {
  const [run, setRun] = useState<RunState>(IDLE);
  const timer = useRef<number | null>(null);
  const whenFinished = useRef<(() => void) | null>(null);
  const cancel = useCallback(() => { if (timer.current !== null) window.clearTimeout(timer.current); timer.current = null; }, []);
  useEffect(() => cancel, [cancel]);

  const finish = useCallback((steps: RunStep[]) => {
    cancel();
    setRun({ steps, done: stopIndex(steps), phase: "finished", staffDone: false });
    const then = whenFinished.current;
    whenFinished.current = null;
    then?.();
  }, [cancel]);

  const start = useCallback((steps: RunStep[], options: { onFinish?: () => void; instant?: boolean } = {}) => {
    cancel();
    whenFinished.current = options.onFinish ?? null;
    const end = stopIndex(steps), first = steps[0] && steps[0].kind !== "auto" ? 1 : 0;
    if (options.instant || prefersReducedMotion() || first >= end) { finish(steps); return; }
    setRun({ steps, done: first, phase: "playing", staffDone: false });
    const tick = (done: number) => {
      timer.current = window.setTimeout(() => {
        if (done + 1 >= end) { finish(steps); return; }
        setRun((current) => ({ ...current, done: done + 1 }));
        tick(done + 1);
      }, STEP_MS);
    };
    tick(first);
  }, [cancel, finish]);

  const skip = useCallback(() => { if (timer.current !== null) finish(run.steps); }, [finish, run.steps]);
  const reset = useCallback(() => { cancel(); whenFinished.current = null; setRun(IDLE); }, [cancel]);
  const completeStaff = useCallback(() => setRun((current) => ({ ...current, staffDone: true })), []);
  return { run, start, skip, reset, completeStaff };
}
export type RunPlayer = ReturnType<typeof useRunPlayer>;

function stateOf(run: RunState, index: number): { word: string; key: "waiting" | "running" | "done" | "problem" | "staff" } {
  const step = run.steps[index];
  if (index < run.done) return step?.problem ? { word: "Found something", key: "problem" } : { word: "Done", key: "done" };
  if (index === run.done && run.phase === "playing") return { word: "Running", key: "running" };
  if (index === run.done && run.phase === "finished") return run.staffDone ? { word: "Done", key: "done" } : { word: "Over to staff", key: "staff" };
  return { word: "Waiting", key: "waiting" };
}

/** Puts the outcome heading just under the amber bar and moves focus to it. */
export function showOutcome(heading: HTMLElement | null) {
  if (!heading) return;
  heading.focus({ preventScroll: true });
  heading.scrollIntoView({ block: "start" });
}

/** What a step says before it has finished: only the part before ": ", so the result isn't given away. */
const beforeResult = (text: string) => { const at = text.indexOf(": "); return at === -1 ? text : text.slice(0, at); };

/** The steps, shown one by one as they begin, each with the app it happens in and its state in words. Steps that haven't started keep their space but stay hidden. `outcome` is announced when the run finishes. */
export function RunSteps({ run, outcome, label = "Steps" }: { run: RunState; outcome: string; label?: string }) {
  const total = run.steps.length, playing = run.phase === "playing";
  const started = playing ? Math.min(run.done + 1, total) : total;
  return (
    <div className="run-box">
      <div className={total ? "run-top has-steps" : "run-top"}>
        {playing ? <p className="run-progress">Step {started} of {total}</p> : null}
        <p role="status" className="run-outcome">{run.phase === "finished" ? outcome : ""}</p>
      </div>
      {total ? (
        <ol className="run-steps" aria-label={label}>
          {run.steps.map((step, i) => {
            if (i >= started) return <li key={`${i}-${step.text}`} className="is-unstarted" aria-hidden="true"><span className="app-tag">{step.app}</span><span className="run-text">{step.text}</span><span className="run-state">Waiting</span></li>;
            const state = stateOf(run, i);
            const text = state.key === "running" ? beforeResult(step.text) : step.text;
            return (
              <li key={`${i}-${step.text}`} data-state={state.key}>
                <span className="app-tag">{step.app}</span>
                <span className="run-text">
                  {text === step.text ? null : <span className="run-text-size" aria-hidden="true">{step.text}</span>}
                  <span className="run-text-shown">{text}</span>
                </span>
                <span className="run-state">{state.word}</span>
              </li>
            );
          })}
        </ol>
      ) : null}
    </div>
  );
}

export function RunControls({ run, startLabel, onStart, onSkip, disabled = false }: { run: RunState; startLabel: string; onStart: () => void; onSkip: () => void; disabled?: boolean }) {
  return (
    <div className="button-row">
      {run.phase === "idle" ? <button type="button" className="btn btn-main" disabled={disabled} onClick={onStart}>{startLabel}</button> : null}
      {run.phase === "playing" ? <button type="button" className="btn btn-secondary" onClick={onSkip}>Skip to the end</button> : null}
      {run.phase === "finished" ? <button type="button" className="btn btn-secondary" disabled={disabled} onClick={onStart}>Run again</button> : null}
    </div>
  );
}
