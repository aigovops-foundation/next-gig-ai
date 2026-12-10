import React, { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { useNextGig, NG_LIBRARY_KEY } from "../helpers/useNextGig";
import { useAuth } from "../helpers/useAuth";
import { ngModel } from "../helpers/ngModel";
import { postDeleteData } from "../endpoints/ng/delete_data_POST.schema";
import { Button } from "../components/Button";
import { Input } from "../components/Input";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "../components/Dialog";
import { PageHead, Panel, Grid, Small, Row, Field } from "../components/NgUi";
import { toast } from "../helpers/toast";
import styles from "./data.module.css";

const csvCell = (v: string) => {
  const s = String(v ?? "");
  // stop spreadsheet formula injection, then quote
  const safe = /^[=+\-@\t\r]/.test(s) ? "'" + s : s;
  return `"${safe.replace(/"/g, '""')}"`;
};

function download(name: string, text: string, type: string) {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

export default function DataPage() {
  const { state, replace, email } = useNextGig();
  const { logout } = useAuth();
  const qc = useQueryClient();
  const nav = useNavigate();
  const [confirm, setConfirm] = useState<"data" | "account" | "sample" | null>(null);
  const [typed, setTyped] = useState("");
  const [busy, setBusy] = useState(false);

  const restore = async (f?: File) => {
    if (!f) return;
    if (f.size > 1_500_000) return toast.error("That file is too large to be a Next Gig backup.");
    try {
      const parsed = JSON.parse(await f.text());
      // Every field is re-checked and re-typed; text is only ever shown as text.
      replace(ngModel.fixState(parsed));
      toast.success("Backup restored");
    } catch {
      toast.error("That file is not a Next Gig backup.");
    }
  };
  const wipe = async () => {
    setBusy(true);
    try {
      const r = await postDeleteData({ deleteAccount: confirm === "account" });
      qc.removeQueries({ queryKey: NG_LIBRARY_KEY });
      if (r.removed.account) {
        toast.success("Your account and all its data are deleted.");
        qc.clear();
        await logout().catch(() => undefined);
        nav("/");
      } else {
        if (confirm === "sample") replace(ngModel.sample());
        else replace(ngModel.blank(), { save: false });
        toast.success(`Deleted your saved data and ${r.removed.documents} library documents.`);
      }
      setConfirm(null);
      setTyped("");
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setBusy(false);
    }
  };
  const word = confirm === "account" ? "DELETE ACCOUNT" : "DELETE";
  return (
    <div>
      <title>Your data | Next Gig</title>
      <PageHead title="Your data" lede={`Signed in as ${email}.`} />
      <Panel title="Where your data goes" className={styles.mb}>
        <ul className={styles.ul}>
          <li>Everything you enter (profile, pipeline, contacts, pod, mentors, answers) is saved to your Next Gig account in a database run by Floot, which hosts this app. Only you can read it: every request is checked against your sign-in.</li>
          <li>Files you upload are read for their text and not kept. The text is kept only if you add it to your interview library.</li>
          <li>When you press an AI button (Autopilot, interview session, tailor, load my story), the sources you ticked are sent to an AI model (OpenAI's gpt-6-luna) through Floot's AI service to write the answer. Nothing is sent when you are not pressing one.</li>
          <li>Links to other tools open those sites. Next Gig does not create accounts or send messages for you; you copy and send each one yourself.</li>
          <li>No ads, no selling of data, no sharing with employers or recruiters.</li>
        </ul>
      </Panel>
      <Grid cols={2}>
        <Panel title="Back up">
          <Small>Backups include your profile, pipeline, contacts, pod, mentors and answers. Library documents stay in your account.</Small>
          <Row>
            <Button onClick={() => download(`next-gig-backup-${ngModel.today()}.json`, JSON.stringify(state, null, 1), "application/json")}>Download backup</Button>
            <Button
              variant="outline"
              onClick={() => {
                const cols = ["company", "role", "stage", "applied", "next", "nextNote", "source", "pay", "link", "notes"] as const;
                download(`next-gig-pipeline-${ngModel.today()}.csv`, [cols.join(","), ...state.jobs.map((j) => cols.map((c) => csvCell(j[c])).join(","))].join("\n"), "text/csv");
              }}
            >
              Pipeline as CSV
            </Button>
          </Row>
        </Panel>
        <Panel title="Restore">
          <Small>Restoring replaces what is in your account now with the backup.</Small>
          <Field label="Backup file (.json)">
            <Input type="file" accept=".json,application/json" onChange={(e) => restore(e.target.files?.[0])} />
          </Field>
        </Panel>
        <Panel title="Sample data">
          <Small>{state.sample ? "You are on sample data (Jordan, a made-up person)." : "Your own data is loaded."}</Small>
          <Row>
            {state.sample ? (
              <Button onClick={() => replace(ngModel.blank())}>Clear sample and start fresh</Button>
            ) : (
              <Button variant="outline" onClick={() => setConfirm("sample")}>Load sample data (deletes yours first)</Button>
            )}
          </Row>
        </Panel>
        <Panel title="Delete" accent="hot">
          <Small>Delete all my data removes every row Next Gig holds for you: your saved data, every library document and your AI usage count. Delete my account also removes your sign-in. Neither can be undone, so download a backup first.</Small>
          <Row>
            <Button variant="destructive" onClick={() => setConfirm("data")}>Delete all my data</Button>
            <Button variant="outline" onClick={() => setConfirm("account")}>Delete my account</Button>
          </Row>
        </Panel>
      </Grid>
      <Dialog open={!!confirm} onOpenChange={(o) => !o && (setConfirm(null), setTyped(""))}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{confirm === "account" ? "Delete your account?" : "Delete all your data?"}</DialogTitle>
            <DialogDescription>
              {confirm === "account" ? "Your data, documents and sign-in will be removed for good." : "Your profile, pipeline, contacts, pod, mentors, answers and library documents will be removed for good."} Type {word} to confirm.
            </DialogDescription>
          </DialogHeader>
          <Input value={typed} onChange={(e) => setTyped(e.target.value)} aria-label={`Type ${word} to confirm`} />
          <Row className={styles.mt}>
            <Button variant="destructive" disabled={typed.trim() !== word || busy} onClick={wipe}>
              {busy ? "Deleting…" : confirm === "account" ? "Delete my account" : "Delete everything"}
            </Button>
            <Button variant="ghost" onClick={() => setConfirm(null)}>Cancel</Button>
          </Row>
        </DialogContent>
      </Dialog>
    </div>
  );
}
