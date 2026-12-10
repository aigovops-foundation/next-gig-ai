import React from "react";
import { Copy } from "lucide-react";
import { Button } from "./Button";
import { toast } from "../helpers/toast";
import { ngModel } from "../helpers/ngModel";
import styles from "./NgUi.module.css";

type Div = React.HTMLAttributes<HTMLDivElement>;
const cx = (...c: (string | false | undefined | null)[]) => c.filter(Boolean).join(" ");

export function PageHead({ title, lede, actions, className }: { title: string; lede?: React.ReactNode; actions?: React.ReactNode; className?: string }) {
  return (
    <div className={cx(styles.pageHead, className)}>
      <div>
        <h2 className={styles.h2}>{title}</h2>
        {lede && <p className={styles.lede}>{lede}</p>}
      </div>
      {actions && <div className={styles.row}>{actions}</div>}
    </div>
  );
}

export function Panel({ title, className, children, accent, ...rest }: Div & { title?: React.ReactNode; accent?: "hot" | "blue" }) {
  return (
    <section className={cx(styles.panel, accent === "hot" && styles.panelHot, accent === "blue" && styles.panelBlue, className)} {...rest}>
      {title && <h3 className={styles.h3}>{title}</h3>}
      {children}
    </section>
  );
}

export function Grid({ cols = 2, className, ...rest }: Div & { cols?: 1 | 2 | 3 | "auto" }) {
  return <div className={cx(styles.grid, styles[`g${cols}`], className)} {...rest} />;
}

export function Row({ between, className, ...rest }: Div & { between?: boolean }) {
  return <div className={cx(styles.row, between && styles.between, className)} {...rest} />;
}

export function Tag({ tone, className, ...rest }: React.HTMLAttributes<HTMLSpanElement> & { tone?: "hot" | "ok" }) {
  return <span className={cx(styles.tag, tone === "hot" && styles.tagHot, tone === "ok" && styles.tagOk, className)} {...rest} />;
}

export function Small({ className, ...rest }: React.HTMLAttributes<HTMLParagraphElement>) {
  return <p className={cx(styles.small, className)} {...rest} />;
}

export function DueTag({ d }: { d: string }) {
  if (!d) return null;
  const t = ngModel.today();
  const late = d <= t;
  return <span className={cx(styles.due, late && styles.late)}>{d < t ? "Overdue · " + ngModel.fmt(d) : d === t ? "Today" : ngModel.fmt(d)}</span>;
}

export async function copyText(text: string) {
  try {
    await navigator.clipboard.writeText(text);
    toast.success("Copied");
  } catch {
    toast("Select the text and copy it");
  }
}

export function CopyBox({ text, label = "Copy", className, extra }: { text: string; label?: string; className?: string; extra?: React.ReactNode }) {
  return (
    <div className={className}>
      <div className={styles.out}>{text}</div>
      <Row>
        <Button size="sm" onClick={() => copyText(text)}>
          <Copy size={15} /> {label}
        </Button>
        {extra}
      </Row>
    </div>
  );
}

export function Field({ label, children, className }: { label: string; children: React.ReactNode; className?: string }) {
  return (
    <label className={cx(styles.field, className)}>
      <span className={styles.fieldLabel}>{label}</span>
      {children}
    </label>
  );
}

export function Meter({ label, n, goal }: { label: string; n: number; goal: number }) {
  const done = n >= goal;
  return (
    <div className={styles.meter}>
      <Row between>
        <span>
          <b>{n}</b> of {goal} {label}
        </span>
        {done && <Tag tone="ok">Done</Tag>}
      </Row>
      <div className={styles.bar} role="progressbar" aria-valuenow={n} aria-valuemax={goal} aria-label={label}>
        <i className={done ? styles.barDone : undefined} style={{ width: `${Math.min(100, (n / Math.max(1, goal)) * 100)}%` }} />
      </div>
    </div>
  );
}

export function CheckLine({ checked, onChange, children }: { checked: boolean; onChange: (v: boolean) => void; children: React.ReactNode }) {
  return (
    <label className={cx(styles.chk, checked && styles.chkOn)}>
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <span>{children}</span>
    </label>
  );
}

export function List({ className, ...rest }: React.HTMLAttributes<HTMLUListElement>) {
  return <ul className={cx(styles.list, className)} {...rest} />;
}

export function ExtLink({ href, children, className }: { href: string; children: React.ReactNode; className?: string }) {
  const u = ngModel.safeUrl(href);
  if (!u) return <>{children}</>;
  return (
    <a href={u} target="_blank" rel="noopener noreferrer" className={className}>
      {children}
    </a>
  );
}

export const ngUiStyles = styles;
