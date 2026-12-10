import React, { useState } from "react";
import { useNextGig } from "../helpers/useNextGig";
import { ngModel } from "../helpers/ngModel";
import { ngForms } from "../helpers/ngForms";
import { useNgEditor } from "../helpers/useNgEditor";
import { Button } from "../components/Button";
import { Input } from "../components/Input";
import { Textarea } from "../components/Textarea";
import { NgEditDialog } from "../components/NgEditDialog";
import { PageHead, Panel, Grid, List, Small, CopyBox, Field, Row, CheckLine, Tag } from "../components/NgUi";
import { toast } from "../helpers/toast";

export default function PodPage() {
  const { state, update } = useNextGig();
  const P = state.pod;
  const members = useNgEditor("members", ngForms.MEMBER, "pod member");
  const [dlg, setDlg] = useState<"checkin" | "win" | null>(null);
  const [invite, setInvite] = useState("");
  const appUrl = typeof window !== "undefined" ? window.location.origin : "";
  const hired = state.jobs.some((j) => j.hired);
  const st = state.story;
  return (
    <div>
      <title>Pod | Next Gig</title>
      <PageHead title="Pod" lede="Four to six people, one weekly 45-minute stand-up, a shared wins wall. Nobody searches alone." />
      {hired && (
        <Panel accent="hot" title="You're hired. Tell the story when you're ready" style={{ marginBottom: "var(--spacing-4)" }}>
          <Small>Every story helps the next person. Pick a tone, check the text, then copy and post it yourself.</Small>
          <Row style={{ marginBottom: "var(--spacing-3)" }}>
            {([["grateful", "Grateful"], ["proud", "Proud"], ["forward", "Pay it forward"]] as const).map(([k, l]) => (
              <Button key={k} size="sm" variant={st.tone === k ? "primary" : "outline"} onClick={() => update((s) => void (s.story.tone = k))}>{l}</Button>
            ))}
          </Row>
          <Grid cols={2}>
            <Field label="New role"><Input value={st.role} maxLength={160} onChange={(e) => update((s) => void (s.story.role = e.target.value))} /></Field>
            <Field label="Company"><Input value={st.company} maxLength={160} onChange={(e) => update((s) => void (s.story.company = e.target.value))} /></Field>
          </Grid>
          <CheckLine checked={st.showCo} onChange={(v) => update((s) => void (s.story.showCo = v))}>Name the employer (check they are happy with that first)</CheckLine>
          <Field label="How the community helped, in your words">
            <Textarea value={st.how} maxLength={1000} onChange={(e) => update((s) => void (s.story.how = e.target.value))} placeholder="My pod caught a typo in my portfolio, and a coffee mentor referred me." />
          </Field>
          <CopyBox text={ngModel.storyText(state, appUrl)} label="Copy my story" />
        </Panel>
      )}
      <Grid cols={2}>
        <Panel title="Your pod">
          <Grid cols={2}>
            <Field label="Pod name"><Input value={P.name} maxLength={120} placeholder="Thursday pod" onChange={(e) => update((s) => void (s.pod.name = e.target.value))} /></Field>
            <Field label="When you meet"><Input value={P.cadence} maxLength={160} placeholder="Thursdays, 8:00 AM" onChange={(e) => update((s) => void (s.pod.cadence = e.target.value))} /></Field>
          </Grid>
          <List>
            {P.members.map((m) => (
              <li key={m.id}>
                <span>
                  <b>{m.name}</b> {m.target && <Tag>{m.target}</Tag>}
                  {m.commit && <Small>This week: {m.commit}</Small>}
                </span>
                <Button size="sm" variant="ghost" onClick={() => members.openEdit(m.id)}>Edit</Button>
              </li>
            ))}
          </List>
          <Button size="sm" variant="outline" onClick={() => members.openNew()}>Add a member</Button>
        </Panel>
        <Panel title="Weekly check-in">
          <Small>Wins (5 min) · each person's numbers, 2 warm leads and 1 ask (25) · trade intros and leads that don't fit you (10) · next week's commitment (5).</Small>
          <Button size="sm" onClick={() => setDlg("checkin")}>Log this week's check-in</Button>
          <List>
            {P.checkins.slice(0, 4).map((c) => (
              <li key={c.id}>
                <span>
                  <b>{ngModel.fmt(c.d)}</b> · Did: {c.did}
                  <Small>Next: {c.next}{c.help ? " · Needs help with: " + c.help : ""}</Small>
                </span>
              </li>
            ))}
          </List>
        </Panel>
        <Panel title="Wins wall">
          <Button size="sm" variant="outline" onClick={() => setDlg("win")}>Add a win</Button>
          <List>
            {state.wins.slice(0, 8).map((w) => (
              <li key={w.id}>
                <span>
                  <b>{w.who}</b>: {w.text}
                  <Small>{ngModel.fmt(w.d)}</Small>
                </span>
              </li>
            ))}
            {!state.wins.length && <li><Small>Every interview counts. Post the first one.</Small></li>}
          </List>
        </Panel>
        <Panel title="Invite to my pod">
          <Small>One person at a time, by name. Pods are how this spreads: free and unlimited.</Small>
          <Field label="Who are you inviting?"><Input value={invite} maxLength={80} placeholder="First name" onChange={(e) => setInvite(e.target.value)} /></Field>
          <CopyBox text={ngModel.inviteText(state, invite, appUrl)} label="Copy invite" />
        </Panel>
        <Panel title="Share my week">
          <CopyBox text={ngModel.shareText(state)} label="Copy for LinkedIn or Slack" />
          <CheckLine checked={state.quiet} onChange={(v) => update((s) => void (s.quiet = v))}>Quiet version that doesn't mention a job search</CheckLine>
        </Panel>
      </Grid>
      <NgEditDialog {...members.dialogProps} />
      <NgEditDialog
        open={dlg === "checkin"}
        title="This week's check-in"
        fields={ngForms.CHECKIN}
        value={null}
        onClose={() => setDlg(null)}
        onSave={(v) => {
          update((s) => void s.pod.checkins.unshift({ id: ngModel.uid(), d: ngModel.today(), did: String(v.did || ""), next: String(v.next || ""), help: String(v.help || "") }));
          setDlg(null);
          toast.success("Check-in logged");
        }}
      />
      <NgEditDialog
        open={dlg === "win"}
        title="Add a win"
        fields={ngForms.WIN}
        value={{ who: state.profile.name || "", text: "" } as Record<string, unknown>}
        onClose={() => setDlg(null)}
        onSave={(v) => {
          update((s) => void s.wins.unshift({ id: ngModel.uid(), d: ngModel.today(), who: String(v.who || ""), text: String(v.text || "") }));
          setDlg(null);
        }}
      />
    </div>
  );
}
