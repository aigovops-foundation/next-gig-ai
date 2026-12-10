import React from "react";
import { useNextGig } from "../helpers/useNextGig";
import { ngContent } from "../helpers/ngContent";
import { Button } from "../components/Button";
import { PageHead, Panel, Grid, Row, Tag, Small, copyText } from "../components/NgUi";
import styles from "./tools.module.css";

export default function ToolsPage() {
  const { state, update } = useNextGig();
  const cats = [...new Set(ngContent.TOOLS.map((t) => t.c))];
  const signed = ngContent.TOOLS.filter((t) => (state.signups[t.n] || "Not yet") !== "Not yet").length;
  const cycle = (n: string) =>
    update((s) => {
      const i = ngContent.SU.indexOf(s.signups[n] || "Not yet");
      s.signups[n] = ngContent.SU[(i + 1) % ngContent.SU.length];
    });
  return (
    <div>
      <title>Tools | Next Gig</title>
      <PageHead
        title="Tools"
        lede={`${signed} of ${ngContent.TOOLS.length} set up. Next Gig does not create accounts for you: open each site, sign up yourself, then tap the status to track it. Prices are as published by each vendor.`}
        actions={state.profile.email ? <Button variant="outline" onClick={() => copyText(state.profile.email)}>Copy my email for sign-ups</Button> : undefined}
      />
      {cats.map((c) => (
        <section key={c} className={styles.cat}>
          <h3 className={styles.h3}>{c}</h3>
          <Grid cols="auto">
            {ngContent.TOOLS.filter((t) => t.c === c).map((t) => {
              const st = state.signups[t.n] || "Not yet";
              return (
                <Panel key={t.n}>
                  <Row between>
                    <b className={styles.name}>{t.n}</b>
                    <button className={styles.status} onClick={() => cycle(t.n)} title="Change status">
                      <Tag tone={st === "Using" ? "ok" : st === "Signed up" ? undefined : "hot"}>{st}</Tag>
                    </button>
                  </Row>
                  <p className={styles.d}>{t.d}</p>
                  {t.p && <Small>{t.p}</Small>}
                  <Button asChild size="sm" variant="outline">
                    <a href={t.u} target="_blank" rel="noopener noreferrer">Open {t.n}</a>
                  </Button>
                </Panel>
              );
            })}
          </Grid>
        </section>
      ))}
    </div>
  );
}
