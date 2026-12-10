import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { useNextGig, NG_LIBRARY_KEY } from "../helpers/useNextGig";
import { ngModel, type Profile } from "../helpers/ngModel";
import { ngContent } from "../helpers/ngContent";
import { postExtractText } from "../endpoints/ng/extract_text_POST.schema";
import { postNgAi, AiError, type ParseResult } from "../endpoints/ng/ai_POST.schema";
import { postNgLibrary } from "../endpoints/ng/library_POST.schema";
import { Button } from "../components/Button";
import { Input } from "../components/Input";
import { Textarea } from "../components/Textarea";
import { PageHead, Panel, Grid, Field, Small, Row, CheckLine } from "../components/NgUi";
import { toast } from "../helpers/toast";
import styles from "./load.module.css";

type Review = { from: string; text: string; r: ParseResult; pick: Record<string, boolean>; keep: boolean };
const PMAP: [keyof ParseResult, string][] = [["name", "First name"], ["email", "Email"], ["linkedin", "LinkedIn"], ["former", "Most recent title"], ["years", "Years of experience"], ["domain", "Domain"], ["wins", "Three results"], ["ai", "AI skills"], ["certs", "Certifications"]];
const show = (v: unknown) => (Array.isArray(v) ? v.join("\n") : String(v ?? ""));

export default function LoadPage() {
  const { state, update } = useNextGig();
  const qc = useQueryClient();
  const nav = useNavigate();
  const [busy, setBusy] = useState("");
  const [paste, setPaste] = useState("");
  const [rev, setRev] = useState<Review | null>(null);
  const [qi, setQi] = useState(0);
  const [ans, setAns] = useState("");

  const parse = async (text: string, from: string) => {
    setBusy(`Reading ${from}…`);
    try {
      const r = await postNgAi({ task: "parse", text: text.slice(0, 60000), from });
      if (r.task !== "parse") return;
      const pick: Record<string, boolean> = {};
      for (const [k] of PMAP) pick[k] = !!show(r.result[k]);
      setRev({ from, text, r: r.result, pick, keep: true });
      setTimeout(() => document.getElementById("review")?.scrollIntoView({ behavior: "smooth" }), 50);
    } catch (e) {
      if (!(e instanceof AiError && e.code === "OUT_OF_CREDITS")) toast.error((e as Error).message);
    } finally {
      setBusy("");
    }
  };
  const onFile = async (f: File | undefined) => {
    if (!f) return;
    setBusy(`Reading ${f.name}…`);
    try {
      const { name, text } = await postExtractText(f);
      await parse(text, name);
    } catch (e) {
      toast.error((e as Error).message);
      setBusy("");
    }
  };
  const apply = async () => {
    if (!rev) return;
    const r = rev.r;
    update((s) => {
      for (const [k] of PMAP) {
        if (!rev.pick[k]) continue;
        const v = show(r[k]).trim();
        if (v) (s.profile as Record<keyof Profile, string>)[k as keyof Profile] = k === "linkedin" ? ngModel.safeUrl(v) : v;
      }
      if (!s.profile.target && r.targets[0]) s.profile.target = r.targets[0];
      for (const sk of r.skills) if (!s.skills.some((x) => x.name.toLowerCase() === sk.toLowerCase())) s.skills.push({ id: ngModel.uid(), name: sk, kind: "Skill", status: "Done", target: "", link: "" });
      s.journey.j1 = true;
      s.sample = false;
    });
    if (rev.keep) {
      try {
        await postNgLibrary({ action: "add", name: rev.from.slice(0, 120), body: rev.text.slice(0, 60000), approved: true });
        qc.invalidateQueries({ queryKey: NG_LIBRARY_KEY });
      } catch (e) {
        toast.error("Profile saved, but the document could not be added to your library", { description: (e as Error).message });
      }
    }
    toast.success("Profile updated");
    setRev(null);
    nav("/me");
  };
  const Q = ngContent.VQ_PROFILE;
  const saveAnswer = () => {
    const [k] = Q[qi];
    const v = ans.trim();
    if (v && !/^(none|skip)$/i.test(v)) update((s) => void ((s.profile as Record<string, string>)[k] = k === "years" ? v.replace(/[^0-9]/g, "").slice(0, 2) : v.slice(0, 1000)));
    setAns("");
    if (qi + 1 >= Q.length) {
      toast.success("All ten answered. Check your profile.");
      update((s) => void (s.journey.j1 = true));
      setQi(0);
      nav("/me");
    } else setQi(qi + 1);
  };

  return (
    <div>
      <title>Load my story | Next Gig</title>
      <PageHead title="Load my story" lede="Give Next Gig your background once. It fills your profile and you check every field before anything changes." />
      <Panel className={styles.privacy}>
        <Small>
          What happens to your file: it is sent to Next Gig to read the text, then the text goes to an AI model through Floot to pick out your profile. The file itself is not kept. If you leave "Keep the text in my interview library" ticked, the text is saved privately to your account so the interview agent can use it; you can remove it any time.
        </Small>
      </Panel>
      {busy && <Panel accent="blue" className={styles.busy} role="status">{busy}</Panel>}
      <Grid cols="auto">
        <Panel title="1 · LinkedIn">
          <Small>LinkedIn does not let other apps read profiles. Open your profile, choose More (or Resources), then Save to PDF, and drop the PDF here.</Small>
          <Field label="LinkedIn PDF">
            <Input type="file" accept=".pdf,application/pdf" disabled={!!busy} onChange={(e) => onFile(e.target.files?.[0])} />
          </Field>
        </Panel>
        <Panel title="2 · Resume">
          <Small>PDF, Word (.docx) or text. On a phone, the picker also opens iCloud Drive or Google Drive.</Small>
          <Field label="Resume file">
            <Input type="file" accept=".pdf,.docx,.txt,.md,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain" disabled={!!busy} onChange={(e) => onFile(e.target.files?.[0])} />
          </Field>
        </Panel>
        <Panel title="3 · Paste it">
          <Textarea value={paste} maxLength={60000} onChange={(e) => setPaste(e.target.value)} placeholder="Paste your resume or LinkedIn About and Experience" />
          <Button size="sm" disabled={!!busy || paste.trim().length < 40} onClick={() => parse(paste, "Pasted text")}>Read it</Button>
        </Panel>
        <Panel title="4 · Ten questions">
          <Small>Question {qi + 1} of {Q.length}. Type, or use your phone keyboard's microphone to dictate.</Small>
          <p className={styles.q}>{Q[qi][1]}</p>
          <Textarea value={ans} maxLength={1000} onChange={(e) => setAns(e.target.value)} />
          <Row>
            <Button size="sm" onClick={saveAnswer}>{qi + 1 >= Q.length ? "Finish" : "Next"}</Button>
            {qi > 0 && <Button size="sm" variant="ghost" onClick={() => setQi(qi - 1)}>Back</Button>}
          </Row>
        </Panel>
      </Grid>
      {rev && (
        <Panel id="review" accent="hot" title={`Here is what I found in ${rev.from}`}>
          <Small>Untick anything wrong. Nothing changes until you apply.</Small>
          {PMAP.map(([k, l]) => {
            const v = show(rev.r[k]);
            if (!v) return null;
            const cur = String(state.profile[k as keyof Profile] || "");
            return (
              <CheckLine key={k} checked={!!rev.pick[k]} onChange={(on) => setRev({ ...rev, pick: { ...rev.pick, [k]: on } })}>
                <b>{l}:</b> <span className={styles.v}>{v}</span>
                {cur && cur !== v && <small className={styles.cur}> (now: {cur.slice(0, 80)})</small>}
              </CheckLine>
            );
          })}
          {rev.r.skills.length > 0 && <Small>Skills to add: {rev.r.skills.join(", ")}</Small>}
          {rev.r.targets.length > 0 && <Small>Roles that fit this background: {rev.r.targets.join("; ")}</Small>}
          <CheckLine checked={rev.keep} onChange={(v) => setRev({ ...rev, keep: v })}>Keep the text in my interview library</CheckLine>
          <Row>
            <Button onClick={apply}>Apply to my profile</Button>
            <Button variant="ghost" onClick={() => setRev(null)}>Discard</Button>
          </Row>
        </Panel>
      )}
    </div>
  );
}
