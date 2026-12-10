import React, { useState } from "react";
import { Link } from "react-router-dom";
import { Check, Copy, Sparkles } from "lucide-react";
import { useNextGig } from "../helpers/useNextGig";
import { ngModel } from "../helpers/ngModel";
import { ngContent } from "../helpers/ngContent";
import { ngForms } from "../helpers/ngForms";
import { useNgEditor } from "../helpers/useNgEditor";
import { postNgAi, AiError } from "../endpoints/ng/ai_POST.schema";
import { Button } from "../components/Button";
import { NgEditDialog } from "../components/NgEditDialog";
import { PageHead, Panel, Grid, Row, Meter, List, DueTag, Small, Tag, copyText } from "../components/NgUi";
import { toast } from "../helpers/toast";
import styles from "./today.module.css";

export default function TodayPage() {
  const { state, update, replace, flush, log } = useNextGig();
  const [busy, setBusy] = useState(false);
  const t = ngModel.today();
  const soon = ngModel.addDays(t, 3);
  const jobEd = useNgEditor("jobs", ngForms.JOB, "role");
  const conEd = useNgEditor("contacts", ngForms.CONTACT, "contact");
  const p = state.profile;

  const acts = [
    ...state.jobs.filter((j) => j.next && j.next <= soon && j.stage !== "Closed").map((j) => ({ key: "j" + j.id, d: j.next, h: `${j.nextNote || "Follow up"} · ${j.role} at ${j.company}`, done: () => update((s) => { const x = s.jobs.find((y) => y.id === j.id); if (x) { x.next = ""; x.nextNote = ""; } s.log.push({ d: t, k: "conv" }); }) })),
    ...state.contacts.filter((c) => c.next && c.next <= soon).map((c) => ({ key: "c" + c.id, d: c.next, h: `Reach out to ${c.name}${c.company ? " at " + c.company : ""}`, done: () => update((s) => { const x = s.contacts.find((y) => y.id === c.id); if (x) { x.last = t; x.next = ngModel.addDays(t, 14); } s.log.push({ d: t, k: "conv" }); }) })),
  ].sort((a, b) => (a.d < b.d ? -1 : 1));

  const runAuto = async () => {
    setBusy(true);
    try {
      await flush();
      const r = await postNgAi({ task: "autopilot" });
      if (r.task === "autopilot") replace({ ...state, auto: r.auto }, { save: false });
    } catch (e) {
      if (!(e instanceof AiError && e.code === "OUT_OF_CREDITS")) toast.error((e as Error).message);
    } finally {
      setBusy(false);
    }
  };
  const A = state.auto && state.auto.d === t ? state.auto : null;
  const win = state.wins[0];

  return (
    <div>
      <title>Today | Next Gig</title>
      <PageHead
        title={p.name ? `Good to see you, ${p.name}` : "Today"}
        lede={p.target ? `Target: ${p.target}. One clear next step at a time.` : <>Set your target role in <Link to="/me">Me</Link>, or <Link to="/load">load your story</Link> to fill it in for you.</>}
      />

      <Panel className={styles.routePanel} aria-label="Your route">
        <div className={styles.route} role="list">
          {ngContent.STAGES.map((s) => {
            const js = state.jobs.filter((j) => j.stage === s);
            const hot = s !== "Closed" && js.some((j) => j.next && j.next <= soon);
            return (
              <Link role="listitem" key={s} to="/pipeline" className={`${styles.st} ${hot ? styles.hot : ""} ${s === "Closed" ? styles.end : ""}`}>
                <div className={styles.dot}>{js.length}</div>
                <b>{s}</b>
                <span>{js.slice(0, 2).map((j) => j.company).join(", ") || "Nothing yet"}{js.length > 2 ? ` +${js.length - 2}` : ""}</span>
              </Link>
            );
          })}
        </div>
      </Panel>

      <Panel accent="blue" className={styles.auto}>
        <Row between>
          <div>
            <h3 className={styles.h3}>Autopilot</h3>
            <Small>Plans today from your pipeline, contacts and coffee asks, and drafts every message. You check and send each one yourself.</Small>
          </div>
          <Button onClick={runAuto} disabled={busy}>
            <Sparkles size={16} /> {busy ? "Planning…" : A ? "Plan again" : "Plan my day"}
          </Button>
        </Row>
        {A && (
          <List>
            {A.items.map((it) => (
              <li key={it.id} className={it.done ? styles.doneItem : undefined}>
                <div className={styles.autoText}>
                  <b>{it.a}</b>
                  <div className={styles.draft}>{it.draft}</div>
                </div>
                <div className={styles.autoBtns}>
                  <Button size="sm" variant="outline" onClick={() => copyText(it.draft)} aria-label="Copy draft">
                    <Copy size={15} />
                  </Button>
                  <Button size="sm" variant={it.done ? "ghost" : "secondary"} onClick={() => update((s) => { const x = s.auto?.items.find((y) => y.id === it.id); if (x) x.done = !x.done; })} aria-label={it.done ? "Mark not done" : "Mark done"}>
                    <Check size={15} />
                  </Button>
                </div>
              </li>
            ))}
            {!A.items.length && <li><Small>Nothing to plan yet. Add a role or a contact with a follow-up date.</Small></li>}
          </List>
        )}
      </Panel>

      <Grid cols={3}>
        <Panel title="This week">
          {([["apply", "applications"], ["conv", "conversations"], ["learn", "learning sessions"]] as const).map(([k, l]) => (
            <div key={k} className={styles.meterRow}>
              <Meter label={l} n={ngModel.weekCount(state, k)} goal={state.goals[k]} />
              <Button size="sm" variant="outline" onClick={() => { log(k); toast.success("Logged"); }} aria-label={`Log one ${l.replace(/s$/, "")}`}>
                +1
              </Button>
            </div>
          ))}
        </Panel>
        <Panel title="Next up">
          {acts.length ? (
            <List>
              {acts.map((x) => (
                <li key={x.key}>
                  <span>
                    {x.h}
                    <br />
                    <DueTag d={x.d} />
                  </span>
                  <Button size="sm" variant="outline" onClick={x.done}>
                    Done
                  </Button>
                </li>
              ))}
            </List>
          ) : (
            <Small>Nothing due in the next three days. Add follow-up dates in Pipeline and Network.</Small>
          )}
          <Row className={styles.mt}>
            <Button size="sm" onClick={() => jobEd.openNew({ stage: "Saved" })}>Add a role</Button>
            <Button size="sm" variant="outline" onClick={() => conEd.openNew({ warmth: "New" })}>Add a contact</Button>
          </Row>
        </Panel>
        <Panel title="Never search alone">
          <p className={styles.p}>
            {state.pod.name ? (
              <>
                <b>{state.pod.name}</b>, {state.pod.cadence || "set a weekly time"}. {state.pod.members.length} members.
              </>
            ) : (
              "You have no pod yet. Four to six people, one weekly stand-up."
            )}
          </p>
          {win && <Small>Latest win: {win.who}, {win.text}</Small>}
          <Row>
            <Button asChild size="sm" variant="outline"><Link to="/pod">Open pod</Link></Button>
            <Button asChild size="sm" variant="ghost"><Link to="/coffee">Coffee asks</Link></Button>
          </Row>
          {state.jobs.some((j) => j.hired) && <Tag tone="ok" className={styles.mt}>Hired! Share your story in Pod</Tag>}
        </Panel>
      </Grid>
      <NgEditDialog {...jobEd.dialogProps} />
      <NgEditDialog {...conEd.dialogProps} />
    </div>
  );
}
