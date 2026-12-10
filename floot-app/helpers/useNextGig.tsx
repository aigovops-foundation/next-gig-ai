import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { getNgState } from "../endpoints/ng/state_GET.schema";
import { postNgState } from "../endpoints/ng/state_POST.schema";
import { ngModel, type NgState } from "./ngModel";
import { toast } from "./toast";

export const NG_STATE_KEY = ["ng", "state"] as const;
export const NG_LIBRARY_KEY = ["ng", "library"] as const;

type SaveStatus = "saved" | "saving" | "error";
type Ctx = {
  state: NgState;
  isNew: boolean;
  email: string;
  displayName: string;
  status: SaveStatus;
  /** Change the state with a function that edits a draft copy. Saves to the server a moment later. */
  update: (fn: (draft: NgState) => void) => void;
  /** Replace the whole state (sample data, restore, after an AI task saved on the server). */
  replace: (next: NgState, opts?: { save?: boolean }) => void;
  /** Send any pending change now; resolves when the server has it. */
  flush: () => Promise<void>;
  log: (k: "apply" | "conv" | "learn") => void;
};

const NgContext = createContext<Ctx | undefined>(undefined);

/** Loads the signed-in member's own state and keeps it saved. Render inside a signed-in area only. */
export function NextGigProvider({ children, fallback }: { children: React.ReactNode; fallback: React.ReactNode }) {
  const qc = useQueryClient();
  const { data, error, isFetching } = useQuery({ queryKey: NG_STATE_KEY, queryFn: () => getNgState(), staleTime: Infinity, retry: 1 });
  const [state, setState] = useState<NgState | null>(null);
  const [status, setStatus] = useState<SaveStatus>("saved");
  const latest = useRef<NgState | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const inflight = useRef<Promise<void> | null>(null);
  const dirty = useRef(false);

  useEffect(() => {
    if (data && !latest.current) {
      latest.current = data.state;
      setState(data.state);
    }
  }, [data]);

  const send = useCallback(async () => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
    if (inflight.current) await inflight.current;
    if (!dirty.current || !latest.current) return;
    dirty.current = false;
    setStatus("saving");
    const p = postNgState({ state: latest.current as unknown as Record<string, unknown> })
      .then(() => setStatus(dirty.current ? "saving" : "saved"))
      .catch((e: Error) => {
        dirty.current = true;
        setStatus("error");
        toast.error("Could not save. Check your connection.", { description: e.message });
      });
    inflight.current = p;
    await p;
    inflight.current = null;
  }, []);

  const schedule = useCallback(() => {
    dirty.current = true;
    setStatus("saving");
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => void send(), 700);
  }, [send]);

  const update = useCallback(
    (fn: (draft: NgState) => void) => {
      if (!latest.current) return;
      const draft = structuredClone(latest.current);
      fn(draft);
      if (draft.log.length > 400) draft.log = draft.log.slice(-400);
      latest.current = draft;
      setState(draft);
      schedule();
    },
    [schedule],
  );

  const replace = useCallback(
    (next: NgState, opts?: { save?: boolean }) => {
      latest.current = next;
      setState(next);
      if (opts?.save !== false) schedule();
    },
    [schedule],
  );

  const log = useCallback((k: "apply" | "conv" | "learn") => update((d) => void d.log.push({ d: ngModel.today(), k })), [update]);

  // Save before the tab closes or goes to the background (phones rarely fire unload).
  useEffect(() => {
    const onHide = () => {
      if (dirty.current) void send();
    };
    document.addEventListener("visibilitychange", onHide);
    window.addEventListener("pagehide", onHide);
    return () => {
      document.removeEventListener("visibilitychange", onHide);
      window.removeEventListener("pagehide", onHide);
    };
  }, [send]);

  // Keep the cached copy in step so remounts show the latest edits.
  useEffect(() => {
    if (state && data) qc.setQueryData(NG_STATE_KEY, { ...data, state, isNew: false });
  }, [state]); // eslint-disable-line react-hooks/exhaustive-deps

  const value = useMemo<Ctx | undefined>(
    () =>
      state && data
        ? { state, isNew: data.isNew, email: data.email, displayName: data.displayName, status, update, replace, flush: send, log }
        : undefined,
    [state, data, status, update, replace, send, log],
  );

  if (error && !state) return <>{fallback}</>;
  if (!value) return <>{isFetching ? fallback : fallback}</>;
  return <NgContext.Provider value={value}>{children}</NgContext.Provider>;
}

export function useNextGig(): Ctx {
  const c = useContext(NgContext);
  if (!c) throw new Error("useNextGig must be used inside NextGigProvider");
  return c;
}
