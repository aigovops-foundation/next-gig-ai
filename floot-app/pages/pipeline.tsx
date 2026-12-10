import React from "react";
import { Link } from "react-router-dom";
import { ChevronLeft, ChevronRight, ExternalLink } from "lucide-react";
import { useNextGig } from "../helpers/useNextGig";
import { ngModel } from "../helpers/ngModel";
import { ngContent } from "../helpers/ngContent";
import { ngForms } from "../helpers/ngForms";
import { useNgEditor } from "../helpers/useNgEditor";
import { Button } from "../components/Button";
import { NgEditDialog } from "../components/NgEditDialog";
import { PageHead, Panel, Row, Tag, DueTag, Small } from "../components/NgUi";
import { toast } from "../helpers/toast";
import styles from "./pipeline.module.css";

const FREE_MAIL = /@(gmail|googlemail|yahoo|ymail|outlook|hotmail|live|icloud|me|aol|proton|protonmail|gmx|mail|zoho)\./i;

export default function PipelinePage() {
  const { state, update } = useNextGig();
  const { STAGES } = ngContent;
  const ed = useNgEditor("jobs", ngForms.JOB, "role", (item, isNew) => {
    if (isNew && item.stage !== "Saved") update((s) => void s.log.push({ d: ngModel.today(), k: "apply" }));
  });
  const move = (id: string, dir: number) =>
    update((s) => {
      const j = s.jobs.find((x) => x.id === id);
      if (!j) return;
      const i = STAGES.indexOf(j.stage) + dir;
      if (i < 0 || i >= STAGES.length) return;
      j.stage = STAGES[i];
      j.moved = ngModel.today();
      if (j.stage === "Applied") {
        if (!j.applied) j.applied = ngModel.today();
        s.log.push({ d: ngModel.today(), k: "apply" });
      }
    });
  const hired = (id: string) => {
    update((s) => {
      const j = s.jobs.find((x) => x.id === id);
      if (!j) return;
      j.hired = ngModel.today();
      s.story.role = s.story.role || j.role;
      s.story.company = s.story.company || j.company;
      s.wins.unshift({ id: ngModel.uid(), d: ngModel.today(), who: s.profile.name || "Me", text: `Hired: ${j.role} at ${j.company}` });
    });
    toast.success("Congratulations! Your hired story is ready in Pod.");
  };

  return (
    <div>
      <title>Pipeline | Next Gig</title>
      <PageHead
        title="Pipeline"
        lede="Every role travels Saved to Offer. Give each one a follow-up date; the tools that help at each stage are tagged at the top."
        actions={<Button onClick={() => ed.openNew({ stage: "Saved" })}>Add a role</Button>}
      />
      <div className={styles.kan}>
        {STAGES.map((s, si) => {
          const js = state.jobs.filter((j) => j.stage === s);
          const tl = ngContent.TOOLS.filter((t) => t.st.includes(s));
          return (
            <section key={s} className={styles.col} aria-label={s}>
              <h3 className={styles.colHead}>
                {s} <span>{js.length}</span>
              </h3>
              {tl.length > 0 && (
                <Row className={styles.toolRow}>
                  {tl.map((t) => (
                    <a key={t.n} href={t.u} target="_blank" rel="noopener noreferrer" title={t.d}>
                      <Tag tone={(state.signups[t.n] || "Not yet") !== "Not yet" ? "ok" : undefined}>{t.n}</Tag>
                    </a>
                  ))}
                </Row>
              )}
              {js.map((j) => {
                const u = ngModel.safeUrl(j.link);
                return (
                  <div key={j.id} className={styles.card}>
                    <h4>{j.company}</h4>
                    <p>
                      {j.role}
                      {j.pay ? " · " + j.pay : ""}
                    </p>
                    {j.next && (
                      <p>
                        <DueTag d={j.next} /> {j.nextNote}
                      </p>
                    )}
                    <Row className={styles.tags}>
                      {j.source && <Tag>{j.source}</Tag>}
                      {FREE_MAIL.test(j.recruiter) && <Tag tone="hot" title="Real recruiters usually write from a company address">Check: free-mail recruiter</Tag>}
                      {j.hired && <Tag tone="ok">Hired</Tag>}
                    </Row>
                    <Row className={styles.actions}>
                      {si > 0 && (
                        <Button size="icon-sm" variant="outline" onClick={() => move(j.id, -1)} aria-label={`Move back to ${STAGES[si - 1]}`}>
                          <ChevronLeft size={16} />
                        </Button>
                      )}
                      {si < STAGES.length - 1 && (
                        <Button size="sm" variant="outline" onClick={() => move(j.id, 1)} aria-label={`Move to ${STAGES[si + 1]}`}>
                          {STAGES[si + 1]} <ChevronRight size={14} />
                        </Button>
                      )}
                      <Button size="sm" variant="ghost" onClick={() => ed.openEdit(j.id)}>
                        Edit
                      </Button>
                      {j.stage === "Offer" && !j.hired && (
                        <Button size="sm" onClick={() => hired(j.id)}>
                          Mark hired
                        </Button>
                      )}
                      {u && (
                        <Button asChild size="icon-sm" variant="ghost">
                          <a href={u} target="_blank" rel="noopener noreferrer" aria-label="Open posting">
                            <ExternalLink size={15} />
                          </a>
                        </Button>
                      )}
                    </Row>
                  </div>
                );
              })}
              {!js.length && <Small>Empty</Small>}
            </section>
          );
        })}
      </div>
      <Panel title="Job scam checklist" className={styles.scam}>
        <ul>
          {ngContent.SCAM_CHECKS.map((c) => (
            <li key={c}>{c}</li>
          ))}
        </ul>
      </Panel>
      <Small>
        Referred candidates reach interview about 40% of the time, cold applicants about 3% (Ashby). Count conversations, not just applications. <Link to="/network">Open Network</Link>
      </Small>
      <NgEditDialog {...ed.dialogProps} />
    </div>
  );
}
