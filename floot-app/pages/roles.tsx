import React from "react";
import { useNextGig } from "../helpers/useNextGig";
import { ngContent } from "../helpers/ngContent";
import { ngModel } from "../helpers/ngModel";
import { Button } from "../components/Button";
import { PageHead, Panel, Grid, Row, Tag, Small, ExtLink } from "../components/NgUi";
import { toast } from "../helpers/toast";
import styles from "./roles.module.css";

export default function RolesPage() {
  const { state, update } = useNextGig();
  const choose = (n: string, certs: string[]) => {
    update((s) => {
      s.profile.target = n;
      for (const c of certs) if (!s.skills.some((x) => x.name === c)) s.skills.push({ id: ngModel.uid(), name: c, kind: "Certification", status: "Planned", target: "", link: "" });
    });
    toast.success(`Target set to ${n}`, { description: certs.length ? "Its certifications are in Skills & certs." : undefined });
  };
  return (
    <div>
      <title>AI roles | Next Gig</title>
      <PageHead title="AI roles" lede="Where the hiring is, what it pays, who moves into it, and the skills and certifications employers name." />
      <Grid cols="auto">
        {ngContent.ROLES.map((r) => (
          <Panel key={r.n} accent={state.profile.target === r.n ? "hot" : undefined}>
            <h3 className={styles.h3}>{r.n}</h3>
            {r.pay && <Tag>{r.pay}</Tag>}
            <p>{r.what}</p>
            {r.hot && <Small>{r.hot}</Small>}
            <dl className={styles.dl}>
              <dt>People move in from</dt>
              <dd>{r.from}</dd>
              {r.hirers && (
                <>
                  <dt>Hiring</dt>
                  <dd>{r.hirers}</dd>
                </>
              )}
              <dt>Skills</dt>
              <dd>{r.skills.join(" · ")}</dd>
              {r.certs.length > 0 && (
                <>
                  <dt>Certifications</dt>
                  <dd>{r.certs.join(" · ")}</dd>
                </>
              )}
            </dl>
            <Row>
              {state.profile.target === r.n ? <Tag tone="ok">Your target</Tag> : <Button size="sm" onClick={() => choose(r.n, r.certs)}>Make this my target</Button>}
            </Row>
          </Panel>
        ))}
      </Grid>
      <Panel title="Where cuts are landing">
        {ngContent.RISK.map(([f, by]) => (
          <p key={f} className={styles.risk}>
            <b>{f}</b>: {by}
          </p>
        ))}
        <Small>
          Sources:{" "}
          {ngContent.STATS.map(([, , src, url], i) => (
            <React.Fragment key={url}>
              {i ? ", " : ""}
              <ExtLink href={url}>{src}</ExtLink>
            </React.Fragment>
          ))}
        </Small>
      </Panel>
    </div>
  );
}
