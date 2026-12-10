import React from "react";
import { useNextGig } from "../helpers/useNextGig";
import { ngModel } from "../helpers/ngModel";
import { ngForms } from "../helpers/ngForms";
import { useNgEditor } from "../helpers/useNgEditor";
import { Button } from "../components/Button";
import { NgEditDialog } from "../components/NgEditDialog";
import { PageHead, Panel, Grid, List, Tag, Small, ExtLink, Row } from "../components/NgUi";

const NEXT: Record<string, string> = { Planned: "Learning", Learning: "Done", Done: "Planned" };

export default function SkillsPage() {
  const { state, update } = useNextGig();
  const ed = useNgEditor("skills", ngForms.SKILL, "skill or cert");
  const done = state.skills.filter((s) => s.status === "Done").length;
  const cycle = (id: string) =>
    update((s) => {
      const x = s.skills.find((y) => y.id === id);
      if (!x) return;
      x.status = NEXT[x.status] || "Planned";
      if (x.status === "Done") s.log.push({ d: ngModel.today(), k: "learn" });
    });
  const block = (kind: string) => {
    const xs = state.skills.filter((s) => s.kind === kind);
    return xs.length ? (
      <List>
        {xs.map((s) => (
          <li key={s.id}>
            <span>
              <b>{s.name}</b>
              {s.target && s.status !== "Done" && <Small>Target {ngModel.fmt(s.target)}</Small>}
              {s.link && <ExtLink href={s.link}> Link</ExtLink>}
            </span>
            <Row>
              <Button size="sm" variant="ghost" onClick={() => cycle(s.id)} title="Change status">
                <Tag tone={s.status === "Done" ? "ok" : s.status === "Learning" ? "hot" : undefined}>{s.status}</Tag>
              </Button>
              <Button size="sm" variant="ghost" onClick={() => ed.openEdit(s.id)}>Edit</Button>
            </Row>
          </li>
        ))}
      </List>
    ) : (
      <Small>None yet. AI roles can add some for you.</Small>
    );
  };
  return (
    <div>
      <title>Skills and certifications | Next Gig</title>
      <PageHead
        title="Skills and certifications"
        lede={`${done} of ${state.skills.length} done. Tap a status to move it along; finishing one logs a learning session.`}
        actions={<Button onClick={() => ed.openNew({ kind: "Skill", status: "Planned" })}>Add a skill or cert</Button>}
      />
      <Grid cols={2}>
        <Panel title="Skills">{block("Skill")}</Panel>
        <Panel title="Certifications">{block("Certification")}</Panel>
      </Grid>
      <NgEditDialog {...ed.dialogProps} />
    </div>
  );
}
