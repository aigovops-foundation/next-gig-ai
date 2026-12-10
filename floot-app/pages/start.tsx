import React from "react";
import { Link } from "react-router-dom";
import { useNextGig } from "../helpers/useNextGig";
import { ngContent } from "../helpers/ngContent";
import { ngModel } from "../helpers/ngModel";
import { Button } from "../components/Button";
import { PageHead, Panel, Grid, Row, CheckLine, Small } from "../components/NgUi";
import styles from "./start.module.css";

const ROUTE_FOR: Record<string, string> = { load: "/load", roles: "/roles", tools: "/tools", pod: "/pod", prep: "/prep", pipeline: "/pipeline", network: "/network", coffee: "/coffee", me: "/me", today: "/today", plan: "/plan" };

export default function StartPage() {
  const { state, update, replace } = useNextGig();
  const steps = ngContent.JOURNEY.flatMap((p) => p.steps);
  const done = steps.filter((s) => state.journey[s.id]).length;
  const pct = Math.round((done / steps.length) * 100);
  const empty = !state.jobs.length && !state.profile.name && !state.sample;
  return (
    <div>
      <title>Get started | Next Gig</title>
      <PageHead title="Get started" lede="Fourteen steps from prep to hire. Each one opens the part of the app that does it. Ken's and Bob's real backgrounds show what each step looks like." />
      {empty && (
        <Panel accent="hot" className={styles.first} title="Welcome. How would you like to begin?">
          <Row>
            <Button asChild>
              <Link to="/load">Load my story</Link>
            </Button>
            <Button variant="outline" onClick={() => replace(ngModel.sample())}>
              Explore with sample data
            </Button>
          </Row>
          <Small className={styles.mt}>Sample data is a made-up person called Jordan. Clear it any time from Your data.</Small>
        </Panel>
      )}
      <Panel className={styles.progress}>
        <div className={styles.ring} style={{ "--p": pct } as React.CSSProperties}>
          <b>{pct}%</b>
        </div>
        <div>
          <h3 className={styles.h3}>{done} of {steps.length} steps done</h3>
          <Small>Tick a step when it is done. Most people work Prep and Process in parallel.</Small>
          <Row>
            {ngContent.JOURNEY.map((p) => (
              <a key={p.ph} href={`#j-${p.ph.toLowerCase()}`} className={styles.jump}>
                {p.ph}
              </a>
            ))}
          </Row>
        </div>
      </Panel>
      {ngContent.JOURNEY.map((p) => (
        <section key={p.ph} id={`j-${p.ph.toLowerCase()}`} className={styles.phase}>
          <h3 className={styles.ph}>{p.ph}</h3>
          <Panel>
            {p.steps.map((x) => (
              <div key={x.id} className={styles.step}>
                <CheckLine checked={!!state.journey[x.id]} onChange={(v) => update((s) => void (v ? (s.journey[x.id] = true) : delete s.journey[x.id]))}>
                  <b>{x.t}</b>
                </CheckLine>
                <p className={styles.d}>
                  {x.d} <Link to={ROUTE_FOR[x.go] || "/today"}>Open</Link>
                </p>
                {x.ex && (
                  <Grid cols={2} className={styles.ex}>
                    {(["Ken", "Bob"] as const).map((k) => (
                      <p key={k} className={styles.exP}>
                        <b>{k}:</b> {x.ex![k]}
                      </p>
                    ))}
                  </Grid>
                )}
              </div>
            ))}
          </Panel>
        </section>
      ))}
      <Panel title="Two example paths">
        {ngContent.PATHS.map(([who, path, d]) => (
          <div key={who} className={styles.path}>
            <b>{path}</b>
            <Small>{d}</Small>
          </div>
        ))}
        <Small>Illustrative paths, to be replaced with Ken's and Bob's own words.</Small>
      </Panel>
    </div>
  );
}
