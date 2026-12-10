import React, { useEffect, useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "./Dialog";
import { Button } from "./Button";
import { Input } from "./Input";
import { Textarea } from "./Textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./Select";
import { Field, Row } from "./NgUi";
import styles from "./NgEditDialog.module.css";

export type FieldSpec = { k: string; l: string; t?: "text" | "date" | "select" | "textarea" | "url" | "email"; o?: string[]; req?: boolean; wide?: boolean; ph?: string };

type Props<T extends Record<string, unknown>> = {
  open: boolean;
  title: string;
  fields: FieldSpec[];
  value: T | null;
  onClose: () => void;
  onSave: (v: T) => void;
  onDelete?: () => void;
  className?: string;
};

/** One small form for every record type (roles, contacts, skills, mentors, pod members). */
export function NgEditDialog<T extends Record<string, unknown>>({ open, title, fields, value, onClose, onSave, onDelete, className }: Props<T>) {
  const [v, setV] = useState<Record<string, string>>({});
  const [err, setErr] = useState("");
  useEffect(() => {
    if (open) {
      const init: Record<string, string> = {};
      for (const f of fields) init[f.k] = value && value[f.k] != null ? String(value[f.k]) : f.t === "select" && f.o ? f.o[0] : "";
      setV(init);
      setErr("");
    }
  }, [open, value, fields]);
  const set = (k: string, x: string) => setV((p) => ({ ...p, [k]: x }));
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const missing = fields.find((f) => f.req && !String(v[f.k] || "").trim());
    if (missing) {
      setErr(`Add ${missing.l.toLowerCase()} first.`);
      return;
    }
    const bad = fields.find((f) => f.t === "url" && v[f.k] && !/^https:\/\//i.test(v[f.k]));
    if (bad) {
      setErr(`${bad.l} must start with https://`);
      return;
    }
    onSave({ ...(value || {}), ...v } as T);
  };
  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className={`${styles.dlg} ${className || ""}`}>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
        </DialogHeader>
        <form onSubmit={submit}>
          <div className={styles.two}>
            {fields.map((f) => (
              <Field key={f.k} label={f.l} className={f.wide || f.t === "textarea" ? styles.wide : undefined}>
                {f.t === "select" ? (
                  <Select value={v[f.k] || f.o?.[0]} onValueChange={(x) => set(f.k, x)}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {(f.o || []).map((o) => (
                        <SelectItem key={o} value={o}>
                          {o}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                ) : f.t === "textarea" ? (
                  <Textarea value={v[f.k] || ""} onChange={(e) => set(f.k, e.target.value)} placeholder={f.ph} maxLength={3000} />
                ) : (
                  <Input type={f.t === "date" ? "date" : f.t === "email" ? "email" : f.t === "url" ? "url" : "text"} value={v[f.k] || ""} onChange={(e) => set(f.k, e.target.value)} placeholder={f.ph} maxLength={400} />
                )}
              </Field>
            ))}
          </div>
          {err && <p className={styles.err}>{err}</p>}
          <Row between className={styles.foot}>
            <div>
              {onDelete && value && (
                <Button variant="ghost" onClick={onDelete}>
                  Delete
                </Button>
              )}
            </div>
            <Row>
              <Button variant="outline" onClick={onClose}>
                Cancel
              </Button>
              <Button type="submit">Save</Button>
            </Row>
          </Row>
        </form>
      </DialogContent>
    </Dialog>
  );
}
