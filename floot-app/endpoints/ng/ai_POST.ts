import superjson from "superjson";
import type { Context } from "./_middleware";
import { schema, type OutputType, type ParseResult, type TailorResult } from "./ai_POST.schema";
import { ngServer } from "../../helpers/ngServer";
import { ngModel, type IvItem } from "../../helpers/ngModel";
import { ngContent } from "../../helpers/ngContent";

const S = (v: unknown, n: number) => (typeof v === "string" ? v.slice(0, n) : "");
const A = (v: unknown, max: number, n: number) => (Array.isArray(v) ? v.slice(0, max).map((x) => S(x, n)).filter(Boolean) : []);

export async function handle(request: Request, ctx: Context) {
  try {
    const input = schema.parse(superjson.parse(await request.text()));
    const { state } = await ngServer.loadState(ctx.userId);
    const mk = ngServer.marker();

    if (input.task === "parse") {
      const r = await ngServer.aiJson(
        ctx.userId,
        `Extract a job seeker's profile from the DOCUMENT in the DATA block. Use only what it says; leave a field empty when it is absent. Never invent.
Return JSON: {"name":"first name","email":"","linkedin":"profile URL","former":"most recent job title","years":"total years of experience, digits only","domain":"main industries or domains, under 8 words","wins":["up to 3 achievements, one line each, keeping their numbers"],"ai":"comma-separated AI, ML and data skills","certs":"comma-separated certifications","skills":["up to 8 core skills"],"targets":["2 or 3 roles this background fits, chosen exactly from: ${ngContent.ROLES.map((x) => x.n).join("; ")}"]}`,
        ngServer.wrap(mk, input.from || "DOCUMENT", input.text),
      );
      const li = S(r.linkedin, 300);
      const result: ParseResult = {
        name: S(r.name, 80), email: S(r.email, 200),
        linkedin: ngModel.safeUrl(li) || (/^(www\.)?linkedin\.com\//i.test(li) ? "https://" + li : ""),
        former: S(r.former, 160), years: S(r.years, 10).replace(/[^0-9]/g, "").slice(0, 2), domain: S(r.domain, 200),
        wins: A(r.wins, 3, 300), ai: S(r.ai, 600), certs: S(r.certs, 600), skills: A(r.skills, 8, 120),
        targets: A(r.targets, 3, 120).filter((t) => ngContent.ROLES.some((x) => x.n === t)),
      };
      return ngServer.reply({ task: "parse", result } satisfies OutputType);
    }

    const lib = await ngServer.loadLibrary(ctx.userId);
    const sources = ngModel.buildSources(state, lib).map((x) => ngServer.wrap(mk, x.name, x.text)).join("\n");

    if (input.task === "interview") {
      const job = state.jobs.find((j) => j.id === input.roleId);
      const roles = job ? `${job.role} at ${job.company}` : state.jobs.filter((j) => !["Closed", "Saved"].includes(j.stage)).map((j) => j.role + " at " + j.company).join("; ") || state.profile.target || "their target AI role";
      const r = await ngServer.aiJson(
        ctx.userId,
        `You are an interview coach. Prepare this job seeker for ${input.n} likely interview questions for: ${roles.slice(0, 600)}.
Rules:
- Draft every answer ONLY from the SOURCES (the DATA blocks), in first person, 80 to 150 words. Use STAR for behavioural questions.
- List the names of the sources each answer used.
- If the sources do not support an answer, leave answer empty and say in "gaps" which document or fact the person should add.
- Never invent employers, titles, numbers, dates, credentials or outcomes.
- Cover: their story and career move, the core skills of the role, AI governance or responsible AI, one technical or case question, why this company, and one question they should ask the interviewer.
Return JSON: {"questions":[{"q":"","category":"","answer":"","sources":[""],"gaps":""}]}`,
        "SOURCES:\n" + sources,
      );
      const iv: IvItem[] = (Array.isArray(r.questions) ? r.questions : []).slice(0, input.n).map((x: Record<string, unknown>) => ({
        q: S(x?.q, 400), category: S(x?.category, 80), answer: S(x?.answer, 3000), sources: A(x?.sources, 8, 120), gaps: S(x?.gaps, 600),
      })).filter((x: IvItem) => x.q);
      await ngServer.saveState(ctx.userId, { ...state, iv });
      return ngServer.reply({ task: "interview", iv } satisfies OutputType);
    }

    if (input.task === "tailor") {
      const r = await ngServer.aiJson(
        ctx.userId,
        `Compare this job seeker to a job POSTING. Use only facts from the SOURCES; never invent employers, numbers or credentials.
Return JSON: {"fit":0-100,"matches":[{"point":"a requirement and the matching fact","source":"source name"}],"gaps":["requirement with no evidence"],"pitch":"a 120-word first-person pitch using only supported facts"}`,
        ngServer.wrap(mk, "POSTING", input.posting) + "\nSOURCES:\n" + sources,
      );
      const result: TailorResult = {
        fit: Math.max(0, Math.min(100, parseInt(String(r.fit), 10) || 0)),
        matches: (Array.isArray(r.matches) ? r.matches : []).slice(0, 10).map((m: Record<string, unknown>) => ({ point: S(m?.point, 300), source: S(m?.source, 80) })),
        gaps: A(r.gaps, 8, 200),
        pitch: S(r.pitch, 1500),
      };
      return ngServer.reply({ task: "tailor", result } satisfies OutputType);
    }

    // autopilot: the plan is rule-based; AI only rewrites the drafts, using profile facts.
    const items = ngModel.autoRules(state);
    if (items.length) {
      try {
        const p = state.profile;
        const r = await ngServer.aiJson(
          ctx.userId,
          `You help a job seeker act today. Rewrite each DRAFT so it is warm, specific, in first person, and under 90 words. Use only facts from the PROFILE and the draft; never invent. Return JSON: {"drafts":["..."]} with one entry per draft, in the same order.`,
          ngServer.wrap(mk, "PROFILE", JSON.stringify({ name: p.name, former: p.former, target: p.target, wins: p.wins, certs: p.certs })) +
            "\n" + ngServer.wrap(mk, "DRAFTS", items.map((x, i) => `${i + 1}. [${x.a}] ${x.draft}`).join("\n")),
        );
        const ds = Array.isArray(r.drafts) ? r.drafts : [];
        items.forEach((x, i) => {
          const d = S(ds[i], 1200).trim();
          if (d) x.draft = d;
        });
      } catch (e) {
        if (e instanceof ngServer.NgHttpError && e.status === 429) throw e;
        console.error("Autopilot polish failed; keeping rule-based drafts", e);
      }
    }
    const auto = { d: ngModel.today(), items };
    await ngServer.saveState(ctx.userId, { ...state, auto });
    return ngServer.reply({ task: "autopilot", auto } satisfies OutputType);
  } catch (e) {
    return ngServer.fail(e);
  }
}
