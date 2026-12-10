import React from "react";
import { Link } from "react-router-dom";
import { useNextGig } from "../helpers/useNextGig";
import { ngModel, type Profile } from "../helpers/ngModel";
import { ngContent } from "../helpers/ngContent";
import { Input } from "../components/Input";
import { Textarea } from "../components/Textarea";
import { Button } from "../components/Button";
import { PageHead, Panel, Grid, Field, CopyBox, Small, Row, Meter } from "../components/NgUi";

export default function MePage() {
  const { state, update, email } = useNextGig();
  const p = state.profile;
  const set = (k: keyof Profile, v: string) => update((s) => void (s.profile[k] = v));
  const filled = ngContent.PF.filter(([k]) => p[k as keyof Profile]).length + (p.wins ? 1 : 0);
  return (
    <div>
      <title>Me | Next Gig</title>
      <PageHead
        title="Me"
        lede="Your profile feeds every template, the Autopilot and the interview agent. It stays private to your account."
        actions={<Button asChild variant="outline"><Link to="/load">Fill it from my resume</Link></Button>}
      />
      <Grid cols={2}>
        <Panel>
          <Meter label="profile fields filled" n={filled} goal={ngContent.PF.length + 1} />
          <Grid cols={2}>
            {ngContent.PF.map(([k, l]) => (
              <Field key={k} label={l}>
                <Input
                  value={p[k as keyof Profile]}
                  maxLength={600}
                  type={k === "email" ? "email" : k === "linkedin" ? "url" : "text"}
                  placeholder={k === "email" ? email : k === "linkedin" ? "https://www.linkedin.com/in/yourname" : undefined}
                  onChange={(e) => set(k as keyof Profile, e.target.value)}
                />
              </Field>
            ))}
          </Grid>
          <Field label="Three results, one per line, with numbers">
            <Textarea value={p.wins} maxLength={3000} onChange={(e) => set("wins", e.target.value)} />
          </Field>
          {p.linkedin && !ngModel.safeUrl(p.linkedin) && <Small>Your LinkedIn link needs to start with https://</Small>}
        </Panel>
        <div>
          <Panel title="LinkedIn headline" style={{ marginBottom: "var(--spacing-4)" }}>
            <CopyBox text={ngModel.headline(state)} label="Copy headline" />
          </Panel>
          <Panel title="LinkedIn About">
            <CopyBox text={ngModel.about(state)} label="Copy About" />
            <Small>Drafted only from what you typed. Read it aloud, make it sound like you, then paste it into LinkedIn.</Small>
            <Row>
              {ngModel.safeUrl(p.linkedin) && (
                <Button asChild size="sm" variant="outline">
                  <a href={ngModel.safeUrl(p.linkedin)} target="_blank" rel="noopener noreferrer">Open my LinkedIn</a>
                </Button>
              )}
            </Row>
          </Panel>
        </div>
      </Grid>
    </div>
  );
}
