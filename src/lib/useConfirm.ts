"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { announce } from "./announce";
import { sfx } from "./sfx";
import { copyText } from "./utils";

export type Outcome = "idle" | "done" | "failed";

const DONE_MS = 1800;
const FAILED_MS = 4000;

/** The state a control shows for a moment after it did its job, right where it was pressed. */
export function useConfirm(): { readonly outcome: Outcome; readonly confirm: (outcome: "done" | "failed", spoken: string) => void } {
  const [outcome, setOutcome] = useState<Outcome>("idle");
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  useEffect(() => () => clearTimeout(timer.current), []);

  const confirm = useCallback((next: "done" | "failed", spoken: string) => {
    announce(spoken);
    setOutcome(next);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setOutcome("idle"), next === "done" ? DONE_MS : FAILED_MS);
  }, []);

  return { outcome, confirm };
}

/** Copy text and confirm it in place. `what` is read out instead of the text when the text is long. */
export function useCopy(): { readonly outcome: Outcome; readonly copy: (text: string, what?: string) => Promise<void> } {
  const { outcome, confirm } = useConfirm();
  const copy = useCallback(
    async (text: string, what = text) => {
      const ok = await copyText(text);
      sfx.play(ok ? "copy" : "error");
      confirm(ok ? "done" : "failed", ok ? `Copied ${what}` : "Copy failed. Select the text and copy it by hand.");
    },
    [confirm],
  );
  return { outcome, copy };
}
