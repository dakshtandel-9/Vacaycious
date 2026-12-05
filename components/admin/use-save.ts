"use client";

import { useState, useTransition } from "react";
import type { ActionResult } from "../../app/admin/actions";

export type SaveMessage = { tone: "good" | "bad"; text: string } | null;

/** Runs a Server Action with a pending state and a short result message. */
export function useSave() {
  const [pending, startTransition] = useTransition();
  const [message, setMessage] = useState<SaveMessage>(null);
  function run(action: () => Promise<ActionResult>, success: string, after?: (result: ActionResult) => void) {
    setMessage(null);
    startTransition(async () => {
      try {
        const result = await action();
        if (result.ok) { setMessage(success ? { tone: "good", text: success } : null); after?.(result); }
        else setMessage({ tone: "bad", text: result.error });
      } catch {
        setMessage({ tone: "bad", text: "Couldn’t save. Check your connection and try again." });
      }
    });
  }
  return { pending, message, run, clear: () => setMessage(null) };
}
