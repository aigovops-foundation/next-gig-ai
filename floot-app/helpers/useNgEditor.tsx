import { useState } from "react";
import { useNextGig } from "./useNextGig";
import { ngModel, type NgState } from "./ngModel";
import type { FieldSpec } from "../components/NgEditDialog";

type ListKey = "jobs" | "contacts" | "skills" | "mentors";
type Target = { list: ListKey | "members"; id: string | null; defaults?: Record<string, unknown> } | null;

function arr(d: NgState, list: ListKey | "members"): { id: string }[] {
  return list === "members" ? d.pod.members : (d[list] as { id: string }[]);
}

/** Open/save/delete wiring for NgEditDialog over one of the member's lists. */
export function useNgEditor(list: ListKey | "members", fields: FieldSpec[], title: string, onSaved?: (item: Record<string, unknown>, isNew: boolean) => void) {
  const { state, update } = useNextGig();
  const [target, setTarget] = useState<Target>(null);
  const items = arr(state, list);
  const value = target ? (target.id ? (items.find((x) => x.id === target.id) as Record<string, unknown> | undefined) ?? null : (target.defaults as Record<string, unknown>) ?? null) : null;
  return {
    openNew: (defaults?: Record<string, unknown>) => setTarget({ list, id: null, defaults }),
    openEdit: (id: string) => setTarget({ list, id }),
    dialogProps: {
      open: !!target,
      title: target?.id ? `Edit ${title}` : `Add ${title}`,
      fields,
      value,
      onClose: () => setTarget(null),
      onDelete: target?.id
        ? () => {
            const id = target.id;
            update((d) => {
              const a = arr(d, list);
              const i = a.findIndex((x) => x.id === id);
              if (i >= 0) a.splice(i, 1);
            });
            setTarget(null);
          }
        : undefined,
      onSave: (v: Record<string, unknown>) => {
        const isNew = !target?.id;
        const item = { ...v, id: (v.id as string) || ngModel.uid() };
        update((d) => {
          const a = arr(d, list) as Record<string, unknown>[];
          const i = a.findIndex((x) => x.id === item.id);
          if (i >= 0) a[i] = { ...a[i], ...item };
          else a.unshift(item);
          // the server sanitizer fills any missing fields with empty values
          Object.assign(d, ngModel.fixState(d));
        });
        setTarget(null);
        onSaved?.(item, isNew);
      },
    },
  };
}
