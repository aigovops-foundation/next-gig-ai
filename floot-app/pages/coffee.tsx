import React from "react";
import { useNextGig } from "../helpers/useNextGig";
import { ngModel } from "../helpers/ngModel";
import { ngContent } from "../helpers/ngContent";
import { ngForms } from "../helpers/ngForms";
import { useNgEditor } from "../helpers/useNgEditor";
import { Button } from "../components/Button";
import { Input } from "../components/Input";
import { NgEditDialog } from "../components/NgEditDialog";
import { PageHead, Panel, Grid, List, Small, CopyBox, Field, Row, Meter, copyText } from "../components/NgUi";
import styles from "./coffee.module.css";

export default function CoffeePage() {
  const { state, update } = useNextGig();
  const ed = useNgEditor("mentors", ngForms.MENTOR, "mentor");
  const { MST } = ngContent;
  const month = ngModel.today().slice(0, 7);
  const met = state.mentors.filter((m) => (m.met || "").startsWith(month)).length;
  const wis = state.mentors.filter((m) => m.wisdom);
  const next = (id: string) =>
    update((s) => {
      const m = s.mentors.find((x) => x.id === id);
      if (!m) return;
      const i = MST.indexOf(m.status);
      m.status = MST[Math.min(MST.length - 1, i + 1)];
      if (m.status === "Asked" && !m.asked) m.asked = ngModel.today();
      if (m.status === "Met") {
        if (!m.met) m.met = ngModel.today();
        s.log.push({ d: ngModel.today(), k: "conv" });
      }
    });
  return (
    <div>
      <title>Coffee asks | Next Gig</title>
      <PageHead
        title="Coffee asks"
        lede="Ten minutes of wisdom for a coffee. One local person a week, one question, a big thank you."
        actions={<Button onClick={() => ed.openNew({ status: "Idea" })}>Add a person</Button>}
      />
      <Grid cols={2}>
        <Panel title="Your ask">
          <Grid cols={2}>
            <Field label="Your city or area"><Input value={state.profile.city} maxLength={120} placeholder="Seattle" onChange={(e) => update((s) => void (s.profile.city = e.target.value))} /></Field>
            <Field label="Favourite coffee spot"><Input value={state.coffee.spot} maxLength={160} placeholder="the café near the station" onChange={(e) => update((s) => void (s.coffee.spot = e.target.value))} /></Field>
          </Grid>
          <Field label="The one question you want wisdom on">
            <Input value={state.coffee.q} maxLength={400} placeholder="How would you break into AI governance from operations?" onChange={(e) => update((s) => void (s.coffee.q = e.target.value))} />
          </Field>
          <CopyBox text={ngModel.coffeeAsk(state, "")} label="Copy the ask" />
        </Panel>
        <Panel title="This month's coffee pod">
          <Meter label="mentors met this month" n={met} goal={4} />
          <Small>Ask widely: former managers, people two jobs ahead of you, speakers at local meetups, the AIGovOps Thursday café.</Small>
        </Panel>
      </Grid>
      <div className={styles.kan}>
        {MST.map((st) => {
          const ms = state.mentors.filter((m) => m.status === st);
          return (
            <section key={st} className={styles.col}>
              <h3 className={styles.h3}>
                {st === "Idea" ? "To ask" : st} <span>{ms.length}</span>
              </h3>
              {ms.map((m) => (
                <div key={m.id} className={styles.card}>
                  <h4>{m.name}</h4>
                  <p>{m.role || m.where}</p>
                  {m.wisdom && <p className={styles.quote}>“{m.wisdom}”</p>}
                  <Row>
                    {st === "Idea" && <Button size="sm" onClick={() => copyText(ngModel.coffeeAsk(state, m.name))}>Copy ask</Button>}
                    {st === "Met" && <Button size="sm" onClick={() => copyText(ngModel.coffeeThanks(state, m))}>Copy thank-you</Button>}
                    {st !== "Thanked" && <Button size="sm" variant="outline" onClick={() => next(m.id)}>{MST[MST.indexOf(st) + 1]} ›</Button>}
                    <Button size="sm" variant="ghost" onClick={() => ed.openEdit(m.id)}>Edit</Button>
                  </Row>
                </div>
              ))}
              {!ms.length && <Small>None yet</Small>}
            </section>
          );
        })}
      </div>
      {wis.length > 0 && (
        <Panel title="Wisdom wall">
          <List>
            {wis.slice(0, 8).map((m) => (
              <li key={m.id}>
                <span>
                  “{m.wisdom}”<Small>{m.name}</Small>
                </span>
                <Button size="sm" variant="outline" onClick={() => copyText(ngModel.wisdomPost(m))}>Share it</Button>
              </li>
            ))}
          </List>
        </Panel>
      )}
      <NgEditDialog {...ed.dialogProps} />
    </div>
  );
}
