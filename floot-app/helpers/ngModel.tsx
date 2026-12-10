// Next Gig data model: the per-member state document, its sanitizer, sample data and
// the text builders. Pure TypeScript, used by both the browser and the endpoints.
import { ngContent } from "./ngContent";

export type Job = { id: string; company: string; role: string; stage: string; applied: string; next: string; nextNote: string; source: string; pay: string; link: string; recruiter: string; notes: string; moved?: string; hired?: string };
export type Contact = { id: string; name: string; company: string; how: string; warmth: string; last: string; next: string; notes: string };
export type Skill = { id: string; name: string; kind: string; status: string; target: string; link: string };
export type PodMember = { id: string; name: string; target: string; commit: string };
export type Checkin = { id: string; d: string; did: string; next: string; help: string };
export type Win = { id: string; d: string; who: string; text: string };
export type Mentor = { id: string; name: string; role: string; where: string; status: string; asked: string; met: string; wisdom: string };
export type BankItem = { id: string; q: string; a: string };
export type IvItem = { q: string; category: string; answer: string; sources: string[]; gaps: string };
export type AutoItem = { id: string; k: string; ref: string; a: string; draft: string; done: boolean };
export type Profile = { name: string; email: string; linkedin: string; city: string; former: string; target: string; years: string; domain: string; wins: string; ai: string; certs: string; want: string; community: string; communityUrl: string };

export type NgState = {
  v: number;
  sample: boolean;
  profile: Profile;
  goals: { apply: number; conv: number; learn: number };
  jobs: Job[];
  contacts: Contact[];
  skills: Skill[];
  plan: Record<string, boolean>;
  journey: Record<string, boolean>;
  signups: Record<string, string>;
  pod: { name: string; cadence: string; members: PodMember[]; checkins: Checkin[] };
  wins: Win[];
  log: { d: string; k: string }[];
  bank: BankItem[];
  iv: IvItem[];
  ivsrc: { profile: boolean; pipeline: boolean; skills: boolean; bank: boolean };
  mentors: Mentor[];
  coffee: { q: string; spot: string };
  story: { tone: string; role: string; company: string; how: string; showCo: boolean; showName: boolean };
  auto: { d: string; items: AutoItem[] } | null;
  quiet: boolean;
};

export type LibraryDoc = { id: string; name: string; body: string; approved: boolean };

const { STAGES } = ngContent;
const pad = (n: number) => String(n).padStart(2, "0");
const ymd = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const today = () => ymd(new Date());
const addDays = (s: string, n: number) => {
  const p = s.split("-").map(Number);
  return ymd(new Date(p[0], p[1] - 1, p[2] + n));
};
const weekStart = () => {
  const d = new Date();
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  return ymd(d);
};
const fmt = (s: string) => {
  if (!s || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return "";
  const p = s.split("-").map(Number);
  return new Date(p[0], p[1] - 1, p[2]).toLocaleDateString(undefined, { month: "short", day: "numeric" });
};
const uid = () => Math.random().toString(36).slice(2, 10) + Math.random().toString(36).slice(2, 6);
/** Only https links are ever rendered as links. Anything else (javascript:, data:, http:) is dropped. */
const safeUrl = (u: unknown): string => {
  const s = typeof u === "string" ? u.trim() : "";
  if (!/^https:\/\//i.test(s)) return "";
  try {
    const url = new URL(s);
    return url.protocol === "https:" ? url.toString() : "";
  } catch {
    return "";
  }
};

function blank(): NgState {
  return {
    v: 2,
    sample: false,
    profile: { name: "", email: "", linkedin: "", city: "", former: "", target: "", years: "", domain: "", wins: "", ai: "", certs: "", want: "", community: "AIGovOps Foundation", communityUrl: "" },
    goals: { apply: 5, conv: 5, learn: 4 },
    jobs: [],
    contacts: [],
    skills: [],
    plan: {},
    journey: {},
    signups: {},
    pod: { name: "", cadence: "", members: [], checkins: [] },
    wins: [],
    log: [],
    bank: [],
    iv: [],
    ivsrc: { profile: true, pipeline: true, skills: true, bank: false },
    mentors: [],
    coffee: { q: "", spot: "" },
    story: { tone: "grateful", role: "", company: "", how: "", showCo: false, showName: false },
    auto: null,
    quiet: false,
  };
}

// ---------- sanitizer: every value becomes a bounded plain string, number or boolean ----------
const ID_RE = /^[a-z0-9]{1,24}$/;
const str = (v: unknown, max = 2000) => (v == null ? "" : String(v)).slice(0, max);
const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === "object" && !Array.isArray(v);
const date = (v: unknown) => (typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : "");
function list<T>(a: unknown, max: number, map: (x: Record<string, unknown>) => T): T[] {
  return (Array.isArray(a) ? a : []).filter(isObj).slice(0, max).map(map);
}
const id = (v: unknown) => (typeof v === "string" && ID_RE.test(v) ? v : uid());
const boolMap = (v: unknown, max = 200) => {
  const out: Record<string, boolean> = {};
  if (isObj(v)) for (const k of Object.keys(v).slice(0, max)) if (/^[a-z0-9]{1,12}$/i.test(k) && v[k]) out[k] = true;
  return out;
};
const num = (v: unknown, d: number) => {
  const n = Number(v);
  return Number.isFinite(n) && n >= 0 && n <= 99 ? Math.round(n) : d;
};

function fixState(input: unknown): NgState {
  const b = blank();
  if (!isObj(input)) return b;
  const s = input;
  const p = isObj(s.profile) ? s.profile : {};
  const profile = { ...b.profile };
  for (const k of Object.keys(profile) as (keyof Profile)[]) if (p[k] != null) profile[k] = str(p[k], k === "wins" ? 3000 : 600);
  // Stored links are https-only; anything else (javascript:, data:) is dropped.
  profile.linkedin = safeUrl(profile.linkedin);
  profile.communityUrl = safeUrl(profile.communityUrl);
  const g = isObj(s.goals) ? s.goals : {};
  const pod = isObj(s.pod) ? s.pod : {};
  const ivs = isObj(s.ivsrc) ? s.ivsrc : {};
  const cf = isObj(s.coffee) ? s.coffee : {};
  const st = isObj(s.story) ? s.story : {};
  const signups: Record<string, string> = {};
  if (isObj(s.signups)) for (const t of ngContent.TOOLS) { const v = s.signups[t.n]; if (typeof v === "string" && ngContent.SU.includes(v)) signups[t.n] = v; }
  const auto = isObj(s.auto) && Array.isArray(s.auto.items)
    ? { d: date(s.auto.d), items: list(s.auto.items, 10, (x) => ({ id: id(x.id), k: str(x.k, 20), ref: str(x.ref, 24), a: str(x.a, 300), draft: str(x.draft, 1500), done: !!x.done })) }
    : null;
  return {
    v: 2,
    sample: !!s.sample,
    profile,
    goals: { apply: num(g.apply, 5), conv: num(g.conv, 5), learn: num(g.learn, 4) },
    jobs: list(s.jobs, 300, (x) => ({ id: id(x.id), company: str(x.company, 120), role: str(x.role, 160), stage: STAGES.includes(String(x.stage)) ? String(x.stage) : "Saved", applied: date(x.applied), next: date(x.next), nextNote: str(x.nextNote, 300), source: str(x.source, 120), pay: str(x.pay, 80), link: safeUrl(x.link), recruiter: str(x.recruiter, 200), notes: str(x.notes, 3000), moved: date(x.moved), hired: date(x.hired) })),
    contacts: list(s.contacts, 1000, (x) => ({ id: id(x.id), name: str(x.name, 120), company: str(x.company, 120), how: str(x.how, 200), warmth: ["New", "Warm", "Cold"].includes(String(x.warmth)) ? String(x.warmth) : "New", last: date(x.last), next: date(x.next), notes: str(x.notes, 2000) })),
    skills: list(s.skills, 200, (x) => ({ id: id(x.id), name: str(x.name, 160), kind: x.kind === "Certification" ? "Certification" : "Skill", status: ["Planned", "Learning", "Done"].includes(String(x.status)) ? String(x.status) : "Planned", target: date(x.target), link: safeUrl(x.link) })),
    plan: boolMap(s.plan),
    journey: boolMap(s.journey),
    signups,
    pod: {
      name: str(pod.name, 120),
      cadence: str(pod.cadence, 160),
      members: list(pod.members, 20, (x) => ({ id: id(x.id), name: str(x.name, 120), target: str(x.target, 160), commit: str(x.commit, 400) })),
      checkins: list(pod.checkins, 100, (x) => ({ id: id(x.id), d: date(x.d), did: str(x.did, 600), next: str(x.next, 600), help: str(x.help, 600) })),
    },
    wins: list(s.wins, 200, (x) => ({ id: id(x.id), d: date(x.d), who: str(x.who, 80), text: str(x.text, 400) })),
    log: list(s.log, 400, (x) => ({ d: date(x.d), k: ["apply", "conv", "learn"].includes(String(x.k)) ? String(x.k) : "conv" })),
    bank: list(s.bank, 200, (x) => ({ id: id(x.id), q: str(x.q, 400), a: str(x.a, 3000) })),
    iv: list(s.iv, 30, (x) => ({ q: str(x.q, 400), category: str(x.category, 80), answer: str(x.answer, 3000), sources: (Array.isArray(x.sources) ? x.sources : []).slice(0, 8).map((y) => str(y, 120)), gaps: str(x.gaps, 600) })),
    ivsrc: { profile: ivs.profile !== false && ivs.profile !== 0, pipeline: ivs.pipeline !== false && ivs.pipeline !== 0, skills: ivs.skills !== false && ivs.skills !== 0, bank: !!ivs.bank },
    mentors: list(s.mentors, 200, (x) => ({ id: id(x.id), name: str(x.name, 120), role: str(x.role, 160), where: str(x.where, 160), status: ngContent.MST.includes(String(x.status)) ? String(x.status) : "Idea", asked: date(x.asked), met: date(x.met), wisdom: str(x.wisdom, 600) })),
    coffee: { q: str(cf.q, 400), spot: str(cf.spot, 160) },
    story: { tone: ["grateful", "proud", "forward"].includes(String(st.tone)) ? String(st.tone) : "grateful", role: str(st.role, 160), company: str(st.company, 160), how: str(st.how, 1000), showCo: !!st.showCo, showName: !!st.showName },
    auto,
    quiet: !!s.quiet,
  };
}

function sample(): NgState {
  const t = today();
  const a = (n: number) => addDays(t, n);
  const b = blank();
  const j = (company: string, role: string, stage: string, applied: string, next: string, nextNote: string, source: string, pay = "", notes = ""): Job => ({ id: uid(), company, role, stage, applied, next, nextNote, source, pay, link: "", recruiter: "", notes });
  return {
    ...b,
    sample: true,
    profile: { ...b.profile, name: "Jordan", former: "Senior engineering manager", target: "Forward deployed engineer", years: "14", domain: "cloud platforms and developer tools", wins: "Led a 40-person platform team through a cloud migration\nCut release time from two days to four hours\nShipped an internal LLM assistant used by 2,000 engineers", ai: "LLM apps, RAG, evaluation, Python, agent frameworks", certs: "AWS Certified AI Practitioner", want: "hands-on AI deployment work with customers", city: "Seattle" },
    jobs: [
      j("Northwind AI", "Forward Deployed Engineer", "Interview", a(-12), a(1), "Panel interview: prep the system design story", "Referral from Priya", "$185k–220k"),
      j("Contoso Health", "AI Governance Lead", "Screen", a(-6), a(2), "Recruiter call", "Pod lead"),
      j("Fabrikam Bank", "AI Assurance Manager", "Applied", a(-3), a(4), "Follow up with hiring manager", "LinkedIn", "$160k–190k"),
      j("Tailspin Robotics", "Solutions Architect, GenAI", "Applied", a(-1), "", "", "Company site"),
      j("Lumen Labs", "Applied AI Engineer", "Saved", "", t, "Tailor resume and apply", "AI job agent"),
      j("Adatum Retail", "Data Scientist, Personalization", "Saved", "", "", "", "Wellfound"),
      j("Woodgrove Insurance", "Responsible AI Program Manager", "Closed", a(-30), "", "", "LinkedIn", "", "Filled internally. Asked to stay in touch."),
    ],
    contacts: [
      { id: uid(), name: "Priya Shah", company: "Northwind AI", how: "Former teammate", warmth: "Warm", last: a(-5), next: a(9), notes: "Referred me. Send thanks after the panel." },
      { id: uid(), name: "Marcus Lee", company: "Contoso Health", how: "AIGovOps meetup", warmth: "Warm", last: a(-15), next: a(-1), notes: "Offered an intro to their CISO." },
      { id: uid(), name: "Dana Ortiz", company: "Fabrikam Bank", how: "Recruiter, inbound", warmth: "New", last: a(-3), next: a(3), notes: "" },
      { id: uid(), name: "Elena Rossi", company: "Former employer", how: "Former manager, reference", warmth: "Warm", last: a(-20), next: a(10), notes: "Ready to be a reference." },
    ],
    skills: [
      { id: uid(), name: "RAG and retrieval evaluation", kind: "Skill", status: "Learning", target: a(14), link: "" },
      { id: uid(), name: "NIST AI RMF", kind: "Skill", status: "Learning", target: a(21), link: "" },
      { id: uid(), name: "Python data pipelines", kind: "Skill", status: "Done", target: "", link: "" },
      { id: uid(), name: "IAPP AIGP", kind: "Certification", status: "Learning", target: a(45), link: "https://iapp.org/certify/aigp/" },
      { id: uid(), name: "AWS Certified AI Practitioner", kind: "Certification", status: "Done", target: "", link: "" },
    ],
    plan: { d0a: true, d0b: true, d0c: true, d0d: true, d0e: true, d0f: true, d1a: true },
    pod: {
      name: "Thursday pod",
      cadence: "Thursdays, 8:00 AM, 45 minutes",
      members: [
        { id: uid(), name: "Jordan (you)", target: "Forward deployed engineer", commit: "5 applications and 1 mock interview" },
        { id: uid(), name: "Avery", target: "AI governance lead", commit: "Finish AIGP module 3" },
        { id: uid(), name: "Sam", target: "Data scientist", commit: "Publish a portfolio notebook" },
      ],
      checkins: [{ id: uid(), d: a(-7), did: "4 applications, 6 conversations, AIGP module 2", next: "Panel prep, 5 applications", help: "Mock system-design interview" }],
    },
    wins: [
      { id: uid(), d: a(-2), who: "Avery", text: "Got a referral into a Fortune 100 AI risk team" },
      { id: uid(), d: a(-6), who: "Jordan", text: "Passed the Northwind AI technical screen" },
    ],
    mentors: [
      { id: uid(), name: "Grace Kim", role: "Director of Applied AI, Tailspin Robotics", where: "Former colleague", status: "Met", met: a(-3), asked: a(-6), wisdom: "Show a working demo before you show a resume." },
      { id: uid(), name: "Sam Patel", role: "Head of AI Risk, Woodgrove", where: "AIGovOps meetup", status: "Idea", asked: "", met: "", wisdom: "" },
    ],
    coffee: { q: "How would you move from engineering management into forward deployed work?", spot: "Fremont Coffee" },
    log: [{ d: t, k: "apply" }, { d: t, k: "apply" }, { d: t, k: "conv" }, { d: t, k: "conv" }, { d: t, k: "conv" }, { d: t, k: "learn" }],
  };
}

// ---------- text builders ----------
const first = (n: string) => String(n || "there").trim().split(/\s+/)[0] || "there";
const weekCount = (s: NgState, k: string) => {
  const w = weekStart();
  return s.log.filter((x) => x.k === k && x.d >= w).length;
};
function blurb(s: NgState) {
  const p = s.profile;
  return `${p.name || "I"} — ${p.former || "experienced professional"} with ${p.years || "many"} years in ${p.domain || "my field"}, now focused on ${p.target || "AI"} roles. ${(p.wins || "").split("\n").filter(Boolean)[0] || ""}`.trim();
}
function fillTpl(s: NgState, i: number, cid: string) {
  const c = s.contacts.find((x) => x.id === cid);
  const p = s.profile;
  const job = s.jobs.find((j) => c && j.company === c.company && j.stage !== "Closed");
  return ngContent.TPL[i][1]
    .replace(/\{first\}/g, first(c?.name || ""))
    .replace(/\{company\}/g, c?.company || "your company")
    .replace(/\{role\}/g, job?.role || "open")
    .replace(/\{target\}/g, p.target || "AI")
    .replace(/\{domain\}/g, p.domain || "my field")
    .replace(/\{blurb\}/g, blurb(s))
    .replace(/\{topic\}/g, "[the topic]");
}
function shareText(s: NgState) {
  const w = (k: string) => weekCount(s, k);
  if (s.quiet) return `This week: ${w("learn")} learning sessions and ${w("conv")} good conversations. Grateful for the AIGovOps community. #AIGovOps`;
  return `This week in my job search: ${w("apply")} applications, ${w("conv")} conversations, ${w("learn")} learning sessions.\nTarget: ${s.profile.target || "AI roles"}.\nIf you know someone hiring for this, I would value an intro. #AIGovOps #NeverSearchAlone`;
}
function inviteText(s: NgState, name: string, appUrl: string) {
  const P = s.pod;
  return `Hi ${first(name)}, I'm starting a small job-search pod${P.name ? " (" + P.name + (P.cadence ? ", " + P.cadence : "") + ")" : ""}: four to six people, 45 minutes a week, swapping leads, intros and honest feedback. Would you like to join? We use Next Gig, a free kit from the AIGovOps community: ${appUrl}`;
}
function storyText(s: NgState, appUrl: string) {
  const st = s.story;
  const at = st.company && st.showCo ? " at " + st.company : "";
  const role = st.role || "a new role";
  const how = st.how ? "\n\n" + st.how : "";
  const link = `\n\nNext Gig, the free kit I used: ${appUrl}\n\n#AIGovOps #NeverSearchAlone`;
  if (st.tone === "proud") return `I'm excited to share that I'm starting as ${role}${at}. The AIGovOps community helped me land it.${how}${link}`;
  if (st.tone === "forward") return `I just landed my next role as ${role}${at}, with a lot of help from the AIGovOps community. Now it's my turn: if you're searching, message me for ten minutes of wisdom, and the coffee is on me.${how}${link}`;
  return `The AIGovOps community helped me land my next role. I'm starting as ${role}${at}, and I didn't search alone: my pod, my coffee mentors and a lot of warm intros made it happen.${how}${link}`;
}
function coffeeAsk(s: NgState, name: string) {
  const p = s.profile;
  const c = s.coffee;
  return `Hi ${first(name)}, I'm in a job search for ${p.target || "my next"} roles${p.city ? " here in " + p.city : ""}, and I'm learning from people I respect. Could you spare 10 minutes for one piece of wisdom? My question: ${c.q || "what is one thing you wish every job seeker knew?"} Coffee or tea is on me${c.spot ? " at " + c.spot : ""}, plus a big thank you. A quick call works too.${p.name ? " — " + p.name : ""}`;
}
function coffeeThanks(s: NgState, m: Mentor) {
  const p = s.profile;
  return `Thank you, ${first(m.name)}, for the ten minutes${m.met ? " on " + fmt(m.met) : ""}. ${m.wisdom ? 'Your advice, "' + m.wisdom + '", is already changing how I search. ' : ""}I'll let you know where I land, and if I can ever return the favour, just ask.${p.name ? " — " + p.name : ""}`;
}
function wisdomPost(m: Mentor) {
  return `One piece of wisdom from my job search this week, from ${m.name}: "${m.wisdom}"\n\nTen minutes and a cup of coffee can change a job seeker's week. If someone asks you for ten minutes, say yes.\n\n#AIGovOps #NeverSearchAlone`;
}
function headline(s: NgState) {
  const p = s.profile;
  const skills = (p.ai || "").split(",").map((x) => x.trim()).filter(Boolean).slice(0, 3).join(" · ");
  return `${p.target || "AI professional"} | ${p.former || ""}${p.years ? ", " + p.years + " years" : ""}${skills ? " | " + skills : ""}`.replace(/\|\s*\|/g, "|").slice(0, 220);
}
function about(s: NgState) {
  const p = s.profile;
  const wins = (p.wins || "").split("\n").map((x) => x.trim()).filter(Boolean);
  return `I am ${p.former ? "a " + p.former : "a professional"}${p.years ? " with " + p.years + " years" : ""}${p.domain ? " in " + p.domain : ""}, now moving into ${p.target || "AI"} work.\n\n${wins.length ? "Results I am proud of:\n" + wins.map((w) => "• " + w).join("\n") + "\n\n" : ""}${p.ai ? "AI and data skills: " + p.ai + ".\n" : ""}${p.certs ? "Certifications: " + p.certs + ".\n" : ""}${p.want ? "\nWhat I want next: " + p.want + "." : ""}`.trim();
}

/** Rule-based day plan: the drafts the Autopilot starts from (AI only polishes them). */
function autoRules(s: NgState): AutoItem[] {
  const t = today();
  const soon = addDays(t, 1);
  const p = s.profile;
  const topWin = (p.wins || "").split("\n").filter(Boolean)[0] || "";
  const it: AutoItem[] = [];
  const add = (k: string, ref: string, a: string, draft: string) => it.push({ id: uid(), k, ref, a, draft, done: false });
  for (const j of s.jobs.filter((j) => j.next && j.next <= soon && j.stage !== "Closed").slice(0, 3))
    add("job", j.id, `${j.nextNote || "Follow up"}: ${j.role} at ${j.company}`, j.stage === "Saved"
      ? `Tailor my resume for ${j.role} at ${j.company}, then apply. Lead with: ${topWin || "my strongest result"}.`
      : `Hi, I applied for the ${j.role} role${j.applied ? " on " + fmt(j.applied) : ""} and wanted to follow up. ${topWin ? "Most recently I " + topWin.replace(/^./, (c) => c.toLowerCase()) + ". " : ""}I would welcome a short conversation about how I can help the team. Thank you, ${p.name || ""}`);
  for (const c of s.contacts.filter((c) => c.next && c.next <= soon).slice(0, 2))
    add("contact", c.id, `Reach out to ${c.name}${c.company ? " at " + c.company : ""}`, `Hi ${first(c.name)}, it has been a while. I am focused on ${p.target || "AI"} roles now and would love 20 minutes to hear what you are working on. Any time next week?`);
  const fiveAgo = addDays(t, -5);
  for (const j of s.jobs.filter((j) => ["Applied", "Interview"].includes(j.stage) && !j.next && (j.moved || j.applied || "9") <= fiveAgo).slice(0, 2))
    add("job", j.id, `Follow up: ${j.role} at ${j.company}`, `Hi, I wanted to follow up on the ${j.role} role${j.stage === "Interview" ? " and thank you again for the interview" : ""}. I remain very interested and would be glad to share anything else that helps. Thank you, ${p.name || ""}`);
  const sv = s.jobs.find((j) => j.stage === "Saved" && !j.next);
  if (sv) add("job", sv.id, `Apply to ${sv.role} at ${sv.company}`, `Ask a contact at ${sv.company} for a referral before applying.`);
  const wk = weekStart();
  if (!s.mentors.some((m) => m.asked && m.asked >= wk)) {
    const m = s.mentors.find((m) => m.status === "Idea");
    add("coffee", m?.id || "", m ? `Ask ${m.name} for ten minutes of wisdom` : "Find one local person to ask for ten minutes of wisdom", coffeeAsk(s, m?.name || "there"));
  }
  const lr = s.skills.find((x) => x.status === "Learning");
  if (lr) add("learn", lr.id, `30 minutes on ${lr.name}`, `Today I will spend 30 minutes on ${lr.name} and post one thing I learned.`);
  if (weekCount(s, "conv") < 2) add("share", "", "Tell your network what you are looking for", shareText(s));
  return it.slice(0, 6);
}

/** The documents an AI feature may read: only what the member ticked, capped in size. */
function buildSources(s: NgState, lib: LibraryDoc[]) {
  const p = s.profile;
  const out: { name: string; text: string }[] = [];
  const cap = (t: string, n: number) => (t.length > n ? t.slice(0, n) + "\n[trimmed]" : t);
  if (s.ivsrc.profile) out.push({ name: "My profile", text: `Name: ${p.name}\nMost recent title: ${p.former}\nTarget role: ${p.target}\nYears: ${p.years}\nDomain: ${p.domain}\nResults:\n${p.wins}\nAI skills: ${p.ai}\nCertifications: ${p.certs}\nWants: ${p.want}` });
  if (s.ivsrc.pipeline) out.push({ name: "My pipeline", text: s.jobs.filter((j) => j.stage !== "Closed").map((j) => `${j.company} | ${j.role} | ${j.stage}${j.notes ? " | notes: " + j.notes : ""}`).join("\n") || "No active roles" });
  if (s.ivsrc.skills) out.push({ name: "My skills and certs", text: s.skills.map((x) => `${x.name} (${x.kind}, ${x.status})`).join("\n") || "None" });
  if (s.ivsrc.bank && s.bank.length) out.push({ name: "My answer bank", text: s.bank.map((b) => "Q: " + b.q + "\nA: " + b.a).join("\n\n") });
  for (const d of lib) if (d.approved) out.push({ name: d.name, text: cap(d.body, 30000) });
  let tot = 0;
  return out.filter((x) => (tot += x.text.length) < 120000);
}

export const ngModel = {
  today, addDays, weekStart, fmt, uid, safeUrl,
  blank, fixState, sample,
  weekCount, fillTpl, shareText, inviteText, storyText, coffeeAsk, coffeeThanks, wisdomPost, headline, about,
  autoRules, buildSources,
};
