import React, { useState } from "react";
import { Link, Navigate } from "react-router-dom";
import { PasswordLoginForm } from "../components/PasswordLoginForm";
import { PasswordRegisterForm } from "../components/PasswordRegisterForm";
import { useAuth } from "../helpers/useAuth";
import styles from "./login.module.css";

export default function LoginPage() {
  const { authState } = useAuth();
  const [mode, setMode] = useState<"in" | "up">(() => (new URLSearchParams(window.location.search).get("new") ? "up" : "in"));
  if (authState.type === "authenticated") return <Navigate to="/" replace />;
  return (
    <div className={styles.page}>
      <title>Sign in | Next Gig</title>
      <meta name="description" content="Sign in to Next Gig, the free AIGovOps job-hunt kit." />
      <div className={styles.band}>
        <Link to="/" className={styles.title}>
          Next <b>Gig</b>
        </Link>
        <p>Never search alone.</p>
      </div>
      <div className={styles.card}>
        <div className={styles.switch} role="tablist">
          <button role="tab" aria-selected={mode === "in"} className={mode === "in" ? styles.on : ""} onClick={() => setMode("in")}>
            Sign in
          </button>
          <button role="tab" aria-selected={mode === "up"} className={mode === "up" ? styles.on : ""} onClick={() => setMode("up")}>
            Create free account
          </button>
        </div>
        {mode === "in" ? <PasswordLoginForm /> : <PasswordRegisterForm />}
        <p className={styles.note}>
          Your account keeps your search private to you. We store what you enter so it is there on every device; you can delete all of it, or the whole account, at any time from Your data.
        </p>
      </div>
    </div>
  );
}
