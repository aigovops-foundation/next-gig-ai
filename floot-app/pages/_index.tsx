import React from "react";
import { Link, Navigate } from "react-router-dom";
import { Button } from "../components/Button";
import { useAuth } from "../helpers/useAuth";
import { ngContent } from "../helpers/ngContent";
import styles from "./_index.module.css";

const FEATURES = [
  ["A route, not a list", "Every role travels Saved to Offer. Today shows what is due and drafts the messages."],
  ["Interview prep that won't make things up", "Answers come only from documents you approve, with the source named and the gaps called out."],
  ["Never search alone", "A weekly pod, a wins wall, and ten-minute coffee asks with people you respect."],
  ["Your data is yours", "Private to your account. Back it up, restore it, or delete every row in one step."],
];

export default function HomePage() {
  const { authState } = useAuth();
  if (authState.type === "authenticated") return <Navigate to="/today" replace />;
  return (
    <div className={styles.page}>
      <title>Next Gig | Free AI-era job hunt kit from AIGovOps</title>
      <meta name="description" content="A free job-hunt app for people laid off or reskilling into AI roles: pipeline, daily plan, interview prep from your own documents, and a pod so you never search alone." />
      <link rel="manifest" href="/manifest.json" />
      <meta name="theme-color" content="#0b1f4b" />
      <header className={styles.hero}>
        <div className={styles.in}>
          <p className={styles.kicker}>From the AIGovOps Foundation community</p>
          <h1 className={styles.h1}>
            Next <b>Gig</b>
          </h1>
          <p className={styles.sub}>AI took the job. Let's use it, and each other, to find the next one. A free kit for people laid off or reskilling into AI roles.</p>
          <div className={styles.ctas}>
            <Button asChild size="lg">
              <Link to="/login?new=1">Create your free account</Link>
            </Button>
            <Button asChild size="lg" variant="outline" className={styles.ghost}>
              <Link to="/login">Sign in</Link>
            </Button>
          </div>
        </div>
      </header>
      <main className={styles.main}>
        <section className={styles.stats}>
          {ngContent.STATS.slice(0, 4).map(([big, text, src, url]) => (
            <a key={big} className={styles.stat} href={url} target="_blank" rel="noopener noreferrer">
              <b>{big}</b>
              <span>{text}</span>
              <small>{src}</small>
            </a>
          ))}
        </section>
        <section className={styles.features}>
          {FEATURES.map(([t, d]) => (
            <div key={t} className={styles.feature}>
              <h2>{t}</h2>
              <p>{d}</p>
            </div>
          ))}
        </section>
        <p className={styles.install}>
          On a phone? After you sign in, use your browser's Share or menu button and choose Add to Home Screen. Next Gig opens like an app.
        </p>
      </main>
    </div>
  );
}
