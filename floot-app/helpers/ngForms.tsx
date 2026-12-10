import type { FieldSpec } from "../components/NgEditDialog";
import { ngContent } from "./ngContent";

const JOB: FieldSpec[] = [
  { k: "company", l: "Company", req: true },
  { k: "role", l: "Role", req: true },
  { k: "stage", l: "Stage", t: "select", o: ngContent.STAGES },
  { k: "source", l: "Source: referral, agent or tool" },
  { k: "applied", l: "Applied on", t: "date" },
  { k: "next", l: "Follow-up date", t: "date" },
  { k: "nextNote", l: "Next step", wide: true },
  { k: "pay", l: "Pay range" },
  { k: "recruiter", l: "Recruiter email", t: "email" },
  { k: "link", l: "Posting link (https)", t: "url", wide: true },
  { k: "notes", l: "Notes", t: "textarea" },
];
const CONTACT: FieldSpec[] = [
  { k: "name", l: "Name", req: true },
  { k: "company", l: "Company" },
  { k: "how", l: "How you know them" },
  { k: "warmth", l: "Warmth", t: "select", o: ["New", "Warm", "Cold"] },
  { k: "last", l: "Last talked", t: "date" },
  { k: "next", l: "Next touch", t: "date" },
  { k: "notes", l: "Notes", t: "textarea" },
];
const SKILL: FieldSpec[] = [
  { k: "name", l: "Name", req: true, wide: true },
  { k: "kind", l: "Type", t: "select", o: ["Skill", "Certification"] },
  { k: "status", l: "Status", t: "select", o: ["Planned", "Learning", "Done"] },
  { k: "target", l: "Target date", t: "date" },
  { k: "link", l: "Link (https)", t: "url" },
];
const MEMBER: FieldSpec[] = [
  { k: "name", l: "Name", req: true },
  { k: "target", l: "Target role" },
  { k: "commit", l: "This week's commitment", wide: true },
];
const MENTOR: FieldSpec[] = [
  { k: "name", l: "Name", req: true },
  { k: "role", l: "Role and company" },
  { k: "where", l: "How you know them" },
  { k: "status", l: "Status", t: "select", o: ngContent.MST },
  { k: "met", l: "Met on", t: "date" },
  { k: "wisdom", l: "Their one piece of wisdom", t: "textarea" },
];
const CHECKIN: FieldSpec[] = [
  { k: "did", l: "What I did this week", t: "textarea", req: true },
  { k: "next", l: "Next week's commitment", wide: true },
  { k: "help", l: "Where I need help", wide: true },
];
const WIN: FieldSpec[] = [
  { k: "who", l: "Who", req: true },
  { k: "text", l: "The win", req: true, wide: true },
];

export const ngForms = { JOB, CONTACT, SKILL, MEMBER, MENTOR, CHECKIN, WIN };
