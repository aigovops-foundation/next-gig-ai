import React, { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Trash2 } from "lucide-react";
import { useNextGig, NG_LIBRARY_KEY } from "../helpers/useNextGig";
import { ngModel } from "../helpers/ngModel";
import { getNgLibrary } from "../endpoints/ng/library_GET.schema";
import { postNgLibrary, type InputType as LibInput } from "../endpoints/ng/library_POST.schema";
import { postExtractText } from "../endpoints/ng/extract_text_POST.schema";
import { postNgAi, AiError, type TailorResult } from "../endpoints/ng/ai_POST.schema";
import { Button } from "../components/Button";
import { Input } from "../components/Input";
import { Textarea } from "../components/Textarea";
import { Skeleton } from "../components/Skeleton";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../components/Select";
import { PageHead, Panel, Grid, Field, Small, Row, CheckLine, List, Tag, copyText } from "../components/NgUi";
import { toast } from "../helpers/toast";
import styles from "./prep.module.css";

const quiet = (e: unknown) => {
  if (!(e instanceof AiError && e.code === "OUT_OF_CREDITS")) toast.error((e as Error).message);
};

export default function PrepPage() {
  const { state, update, replace, flush } = useNextGig();
  const qc = useQueryClient();
  const lib = useQuery({ queryKey: NG_LIBRARY_KEY, queryFn: () => getNgLibrary() });
  const libMut = useMutation({
    mutationFn: (b: LibInput) => postNgLibrary(b),
    onSuccess: () => qc.invalidateQueries({ queryKey: NG_LIBRARY_KEY }),
    onError: (e: Error) => toast.error(e.message),
  });
  const [docName, setDocName] = useState("");
  const [docText, setDocText] = useState("");
  const [reading, setReading] = useState(false);
  const [role, setRole] = useState("__all");
  const [n, setN] = useState("12");
  const [ivBusy, setIvBusy] = useState(false);
  const [post, setPost] = useState("");
  const [tail, setTail] = useState<TailorResult | null>(null);
  const [tailBusy, setTailBusy] = useState(false);
  const act = state.jobs.filter((j) => j.stage !== "Closed");
  const docs = lib.data?.docs ?? [];
  const approved = docs.filter((d) => d.approved).length + (["profile", "pipeline", "skills", "bank"] as const).filter((k) => state.ivsrc[k]).length;

  const addFile = async (f?: File) => {
    if (!f) return;
    setReading(true);
    try {
      const r = await postExtractText(f);
      libMut.mutate({ action: "add", name: r.name, body: r.text, approved: true });
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setReading(false);
    }
  };
  const runIv = async () => {
    setIvBusy(true);
    try {
      await flush();
      const r = await postNgAi({ task: "interview", n: Number(n), roleId: role === "__all" ? undefined : role });
      if (r.task === "interview") replace({ ...state, iv: r.iv }, { save: false });
    } catch (e) {
      quiet(e);
    } finally {
      setIvBusy(false);
    }
  };
  const runTailor = async () => {
    if (post.trim().length < 80) return toast("Paste the full job posting first");
    setTailBusy(true);
    try {
      await flush();
      const r = await postNgAi({ task: "tailor", posting: post.slice(0, 15000) });
      if (r.task === "tailor") setTail(r.result);
    } catch (e) {
      quiet(e);
    } finally {
      setTailBusy(false);
    }
  };
  const keep = (q: string, a: string) => {
    update((s) => void s.bank.unshift({ id: ngModel.uid(), q, a }));
    toast.success("Added to your answer bank");
  };

  return (
    <div>
      <title>Interview prep | Next Gig</title>
      <PageHead title="Interview prep" lede="The agent drafts answers only from what you tick below, names its sources, and tells you what is missing instead of making it up." />
      <Grid cols={2}>
        <Panel title="Your library">
          <Small>Tick what the agent may use. {approved} sources in use. Documents are stored privately in your account.</Small>
          {(["profile", "pipeline", "skills", "bank"] as const).map((k) => (
            <CheckLine key={k} checked={state.ivsrc[k]} onChange={(v) => update((s) => void (s.ivsrc[k] = v))}>
              {{ profile: "My profile", pipeline: "My pipeline", skills: "My skills and certs", bank: "My answer bank" }[k]}
            </CheckLine>
          ))}
          {lib.isFetching && !docs.length ? (
            <Skeleton style={{ height: 60 }} />
          ) : (
            docs.map((d) => (
              <div key={d.id} className={styles.doc}>
                <CheckLine checked={d.approved} onChange={(v) => libMut.mutate({ action: "approve", id: d.id, approved: v })}>
                  {d.name} <small className={styles.muted}>· {Math.round(d.chars / 1000)}k characters</small>
                </CheckLine>
                <Button size="icon-sm" variant="ghost" aria-label={`Remove ${d.name}`} onClick={() => libMut.mutate({ action: "remove", id: d.id })}>
                  <Trash2 size={15} />
                </Button>
              </div>
            ))
          )}
          <details className={styles.add}>
            <summary>Add a document</summary>
            <Field label="Upload a PDF, Word or text file">
              <Input type="file" accept=".pdf,.docx,.txt,.md" disabled={reading} onChange={(e) => addFile(e.target.files?.[0])} />
            </Field>
            <Small>Or paste text: a bio, a talk abstract, a project write-up.</Small>
            <Field label="Name"><Input value={docName} maxLength={120} onChange={(e) => setDocName(e.target.value)} placeholder="Speaker bio" /></Field>
            <Textarea value={docText} maxLength={60000} onChange={(e) => setDocText(e.target.value)} />
            <Button size="sm" disabled={!docName.trim() || docText.trim().length < 20 || libMut.isPending} onClick={() => { libMut.mutate({ action: "add", name: docName.trim(), body: docText, approved: true }); setDocName(""); setDocText(""); }}>
              Add to library
            </Button>
          </details>
        </Panel>
        <Panel title="Sit-down session">
          <Grid cols={2}>
            <Field label="Prepare for">
              <Select value={role} onValueChange={setRole}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="__all">All active roles</SelectItem>
                  {act.map((j) => <SelectItem key={j.id} value={j.id}>{j.company}, {j.role}</SelectItem>)}
                </SelectContent>
              </Select>
            </Field>
            <Field label="Questions">
              <Select value={n} onValueChange={setN}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {["8", "12", "20"].map((x) => <SelectItem key={x} value={x}>{x}</SelectItem>)}
                </SelectContent>
              </Select>
            </Field>
          </Grid>
          <Button onClick={runIv} disabled={ivBusy}>{ivBusy ? "Preparing your questions…" : state.iv.length ? "Start a new session" : "Start the session"}</Button>
          <Small className={styles.mt}>Uses a fast AI model (gpt-6-luna) through Floot. Only the sources you ticked are sent.</Small>
        </Panel>
      </Grid>
      {state.iv.length > 0 && (
        <Panel title={`Your questions (${state.iv.length})`} className={styles.mb}>
          {state.iv.map((x, i) => (
            <div key={i} className={styles.q}>
              <Row between>
                <b>{x.q}</b>
                {x.category && <Tag>{x.category}</Tag>}
              </Row>
              {x.answer ? <p className={styles.a}>{x.answer}</p> : <p className={styles.gap}>No answer from your documents yet.</p>}
              {x.sources.length > 0 && <Small>Sources: {x.sources.join(", ")}</Small>}
              {x.gaps && <Small>To strengthen: {x.gaps}</Small>}
              {x.answer && (
                <Row>
                  <Button size="sm" variant="outline" onClick={() => keep(x.q, x.answer)}>Keep in answer bank</Button>
                  <Button size="sm" variant="ghost" onClick={() => copyText(`${x.q}\n\n${x.answer}`)}>Copy</Button>
                </Row>
              )}
            </div>
          ))}
        </Panel>
      )}
      <Panel title="Tailor to a posting" className={styles.mb}>
        <Small>Paste a job posting. You get a fit score, the matches with their source, the gaps, and a 120-word pitch drawn only from your approved sources.</Small>
        <Field label="Job posting"><Textarea value={post} maxLength={15000} className={styles.tall} onChange={(e) => setPost(e.target.value)} /></Field>
        <Button onClick={runTailor} disabled={tailBusy}>{tailBusy ? "Comparing…" : "Compare and draft my pitch"}</Button>
        {tail && (
          <div className={styles.tail}>
            <p className={styles.fit}>Fit {tail.fit}%</p>
            {tail.matches.length > 0 && (
              <List>
                {tail.matches.map((m, i) => <li key={i}><span>{m.point}</span><Tag>{m.source}</Tag></li>)}
              </List>
            )}
            {tail.gaps.length > 0 && <Small>Gaps: {tail.gaps.join("; ")}</Small>}
            {tail.pitch && (
              <>
                <p className={styles.a}>{tail.pitch}</p>
                <Button size="sm" onClick={() => copyText(tail.pitch)}>Copy pitch</Button>
              </>
            )}
          </div>
        )}
      </Panel>
      <Panel title={`Answer bank (${state.bank.length})`}>
        <List>
          {state.bank.map((b) => (
            <li key={b.id}>
              <span>
                <b>{b.q}</b>
                <p className={styles.a}>{b.a}</p>
              </span>
              <Button size="sm" variant="ghost" onClick={() => update((s) => void (s.bank = s.bank.filter((y) => y.id !== b.id)))}>Remove</Button>
            </li>
          ))}
          {!state.bank.length && <li><Small>Answers you keep land here, ready to rehearse.</Small></li>}
        </List>
        {state.bank.length > 0 && <Button size="sm" variant="outline" onClick={() => copyText(state.bank.map((b) => `Q: ${b.q}\nA: ${b.a}`).join("\n\n"))}>Copy all</Button>}
      </Panel>
    </div>
  );
}
