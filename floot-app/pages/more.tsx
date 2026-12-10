import React from "react";
import { Link } from "react-router-dom";
import { ChevronRight } from "lucide-react";
import { NG_MORE } from "../components/NgShell";
import { PageHead } from "../components/NgUi";
import styles from "./more.module.css";

export default function MorePage() {
  return (
    <div>
      <title>More | Next Gig</title>
      <PageHead title="More" lede="Everything else in your kit." />
      <nav className={styles.list} aria-label="More">
        <Link to="/start" className={styles.item}>
          <span>
            <b>Get started</b>
            <small>The 14-step walkthrough, prep to hire</small>
          </span>
          <ChevronRight size={18} />
        </Link>
        {NG_MORE.map((m) => (
          <Link key={m.to} to={m.to} className={styles.item}>
            <span>
              <b>{m.label}</b>
              <small>{m.d}</small>
            </span>
            <ChevronRight size={18} />
          </Link>
        ))}
      </nav>
    </div>
  );
}
