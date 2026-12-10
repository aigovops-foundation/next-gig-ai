import React, { useState } from "react";
import { useNextGig } from "../helpers/useNextGig";
import { ngModel } from "../helpers/ngModel";
import { ngContent } from "../helpers/ngContent";
import { ngForms } from "../helpers/ngForms";
import { useNgEditor } from "../helpers/useNgEditor";
import { Button } from "../components/Button";
import { NgEditDialog } from "../components/NgEditDialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../components/Select";
import { PageHead, Panel, Grid, List, Tag, Small, DueTag, CopyBox, Field, Row } from "../components/NgUi";

export default function NetworkPage() {
  const { state, update } = useNextGig();
  const ed = useNgEditor("contacts", ngForms.CONTACT, "contact");
  const [tpl, setTpl] = useState("0");
  const [cid, setCid] = useState("__any");
  const cs = [...state.contacts].sort((a, b) => ((a.next || "9") < (b.next || "9") ? -1 : 1));
  const touch = (id: string) =>
    update((s) => {
      const c = s.contacts.find((x) => x.id === id);
      if (c) {
        c.last = ngModel.today();
        c.next = ngModel.addDays(ngModel.today(), 14);
      }
      s.log.push({ d: ngModel.today(), k: "conv" });
    });
  return (
    <div>
      <title>Network | Next Gig</title>
      <PageHead
        title="Network"
        lede="Most roles are filled through people. Keep a follow-up date on everyone; mark them touched when you talk."
        actions={<Button onClick={() => ed.openNew({ warmth: "New" })}>Add a contact</Button>}
      />
      <Grid cols={2}>
        <Panel>
          {cs.length ? (
            <List>
              {cs.map((c) => (
                <li key={c.id}>
                  <span>
                    <b>{c.name}</b> <Tag tone={c.warmth === "Warm" ? "ok" : undefined}>{c.warmth}</Tag>
                    <Small>
                      {[c.company, c.how].filter(Boolean).join(" · ")}
                    </Small>
                    {c.next ? <DueTag d={c.next} /> : <Small>No next touch</Small>}
                  </span>
                  <Row>
                    <Button size="sm" variant="outline" onClick={() => touch(c.id)}>Touched</Button>
                    <Button size="sm" variant="ghost" onClick={() => ed.openEdit(c.id)}>Edit</Button>
                  </Row>
                </li>
              ))}
            </List>
          ) : (
            <Small>No contacts yet. Start with ten people who know your work.</Small>
          )}
        </Panel>
        <Panel title="Outreach templates">
          <Field label="Message">
            <Select value={tpl} onValueChange={setTpl}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                {ngContent.TPL.map((t, i) => (
                  <SelectItem key={t[0]} value={String(i)}>{t[0]}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
          <Field label="To">
            <Select value={cid} onValueChange={setCid}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="__any">Anyone</SelectItem>
                {state.contacts.map((c) => (
                  <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
          <CopyBox text={ngModel.fillTpl(state, Number(tpl), cid)} label="Copy message" />
          <Small>Filled in from your profile. Personalize every message before you send it: the same text sent to many people gets accounts restricted.</Small>
        </Panel>
      </Grid>
      <NgEditDialog {...ed.dialogProps} />
    </div>
  );
}
