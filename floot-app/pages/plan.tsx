import React from "react";
import { useNextGig } from "../helpers/useNextGig";
import { ngContent } from "../helpers/ngContent";
import { PageHead, Panel, CheckLine, Grid } from "../components/NgUi";

export default function PlanPage() {
  const { state, update } = useNextGig();
  const all = ngContent.PLAN.flatMap((p) => p.items);
  const done = all.filter(([id]) => state.plan[id]).length;
  return (
    <div>
      <title>90-day plan | Next Gig</title>
      <PageHead title="90-day plan" lede={`${done} of ${all.length} done. Days 0 to 7 protect your money and health cover; the rest rebuilds your signal and runs the pipeline.`} />
      <Grid cols="auto">
        {ngContent.PLAN.map((ph) => (
          <Panel key={ph.id} title={ph.t}>
            {ph.items.map(([id, txt]) => (
              <CheckLine key={id} checked={!!state.plan[id]} onChange={(v) => update((s) => void (v ? (s.plan[id] = true) : delete s.plan[id]))}>
                {txt}
              </CheckLine>
            ))}
          </Panel>
        ))}
      </Grid>
    </div>
  );
}
