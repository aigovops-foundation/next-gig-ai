import React from "react";
import { Link, NavLink, Navigate, useLocation } from "react-router-dom";
import { Briefcase, CalendarCheck, Compass, LogOut, MessagesSquare, MoreHorizontal, UserRound } from "lucide-react";
import { useAuth } from "../helpers/useAuth";
import { NextGigProvider, useNextGig } from "../helpers/useNextGig";
import { Spinner } from "./Spinner";
import { ThemeModeSwitch } from "./ThemeModeSwitch";
import styles from "./NgShell.module.css";

export const NG_MAIN = [
  { to: "/start", label: "Get started", icon: Compass },
  { to: "/today", label: "Today", icon: CalendarCheck },
  { to: "/pipeline", label: "Pipeline", icon: Briefcase },
  { to: "/prep", label: "Prep", icon: MessagesSquare },
  { to: "/me", label: "Me", icon: UserRound },
];
export const NG_MORE = [
  { to: "/load", label: "Load my story", d: "Fill your profile from a LinkedIn PDF, resume or ten questions" },
  { to: "/plan", label: "90-day plan", d: "Stabilize, rebuild your signal, run the pipeline, convert" },
  { to: "/roles", label: "AI roles", d: "Where hiring is, what it pays, the skills and certs" },
  { to: "/network", label: "Network", d: "Contacts, follow-ups and outreach templates" },
  { to: "/coffee", label: "Coffee asks", d: "Ten minutes of wisdom for a coffee" },
  { to: "/pod", label: "Pod", d: "Your weekly stand-up, wins wall and invites" },
  { to: "/skills", label: "Skills & certs", d: "What you are learning, and when" },
  { to: "/tools", label: "Tools", d: "AI job agents, trackers and coaches, with a sign-up checklist" },
  { to: "/data", label: "Your data", d: "Privacy, backup, restore and delete everything" },
];

function Loading({ label }: { label: string }) {
  return (
    <div className={styles.loading} role="status">
      <Spinner size="md" /> {label}
    </div>
  );
}

function SaveBadge() {
  const { status } = useNextGig();
  return (
    <span className={`${styles.save} ${status === "error" ? styles.saveErr : ""}`} aria-live="polite">
      {status === "saving" ? "Saving…" : status === "error" ? "Not saved" : "Saved"}
    </span>
  );
}

function Chrome({ children }: { children: React.ReactNode }) {
  const { logout } = useAuth();
  const { state } = useNextGig();
  const loc = useLocation();
  const inMore = NG_MORE.some((m) => loc.pathname.startsWith(m.to)) || loc.pathname === "/more";
  return (
    <div className={styles.app}>
      <link rel="manifest" href="/manifest.json" />
      <meta name="theme-color" content="#0b1f4b" />
      <link rel="apple-touch-icon" href="/_cdn/static/22205c52-8d6e-49b8-bdfb-76e4815b34b3.png" />
      <header className={styles.top}>
        <div className={styles.in}>
          <div className={styles.brand}>
            <div>
              <Link to="/today" className={styles.title}>
                Next <b>Gig</b>
              </Link>
              <p className={styles.tagline}>From the AIGovOps community. Free, and your data is yours.</p>
            </div>
            <div className={styles.tools}>
              <SaveBadge />
              <ThemeModeSwitch className={styles.theme} />
              <button className={styles.iconBtn} onClick={() => void logout()} aria-label="Sign out" title="Sign out">
                <LogOut size={18} />
              </button>
            </div>
          </div>
          <nav className={styles.tabs} aria-label="Main">
            {NG_MAIN.map((n) => (
              <NavLink key={n.to} to={n.to} className={({ isActive }) => `${styles.tab} ${isActive ? styles.tabOn : ""}`}>
                {n.label}
              </NavLink>
            ))}
            <NavLink to="/more" className={() => `${styles.tab} ${inMore ? styles.tabOn : ""}`}>
              More
            </NavLink>
          </nav>
        </div>
      </header>
      {state.sample && (
        <div className={styles.sampleBar}>
          You are looking at sample data. <Link to="/data">Clear it and start with your own</Link>
        </div>
      )}
      <main className={styles.main}>{children}</main>
      <footer className={styles.foot}>
        Your Next Gig data is stored in your account and only you can see it. AI features send only the documents you tick to an AI model, through Floot, when you press the button.{" "}
        <Link to="/data">Privacy and your data</Link>
      </footer>
      <nav className={styles.bnav} aria-label="Main">
        {NG_MAIN.slice(1).map((n) => (
          <NavLink key={n.to} to={n.to} className={({ isActive }) => `${styles.bItem} ${isActive ? styles.bOn : ""}`}>
            <n.icon size={22} />
            <span>{n.label}</span>
          </NavLink>
        ))}
        <NavLink to="/more" className={() => `${styles.bItem} ${inMore || loc.pathname === "/start" ? styles.bOn : ""}`}>
          <MoreHorizontal size={22} />
          <span>More</span>
        </NavLink>
      </nav>
    </div>
  );
}

/** Layout for every signed-in page: sign-in check, the member's own data, then the app chrome. */
export function NgShell({ children }: { children: React.ReactNode }) {
  const { authState } = useAuth();
  if (authState.type === "loading") return <Loading label="Checking your sign-in…" />;
  if (authState.type === "unauthenticated") return <Navigate to="/login" replace />;
  return (
    <NextGigProvider key={authState.user.id} fallback={<Loading label="Loading your search…" />}>
      <Chrome>{children}</Chrome>
    </NextGigProvider>
  );
}
