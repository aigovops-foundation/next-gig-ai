import { z } from "zod";
import superjson from "superjson";
import type { AutoItem, IvItem } from "../../helpers/ngModel";

export const schema = z.discriminatedUnion("task", [
  z.object({ task: z.literal("interview"), n: z.number().int().min(4).max(20), roleId: z.string().max(40).optional() }),
  z.object({ task: z.literal("tailor"), posting: z.string().min(80).max(15000) }),
  z.object({ task: z.literal("autopilot") }),
  z.object({ task: z.literal("parse"), text: z.string().min(40).max(60000), from: z.string().max(120) }),
]);
export type InputType = z.infer<typeof schema>;

export type TailorResult = { fit: number; matches: { point: string; source: string }[]; gaps: string[]; pitch: string };
export type ParseResult = { name: string; email: string; linkedin: string; former: string; years: string; domain: string; wins: string[]; ai: string; certs: string; skills: string[]; targets: string[] };
export type OutputType =
  | { task: "interview"; iv: IvItem[] }
  | { task: "tailor"; result: TailorResult }
  | { task: "autopilot"; auto: { d: string; items: AutoItem[] } }
  | { task: "parse"; result: ParseResult };

export class AiError extends Error {
  constructor(message: string, public code?: string) {
    super(message);
  }
}

export const postNgAi = async (body: InputType, init?: RequestInit): Promise<OutputType> => {
  const result = await fetch(`/_api/ng/ai`, {
    method: "POST",
    body: superjson.stringify(schema.parse(body)),
    ...init,
    headers: { "Content-Type": "application/json", ...(init?.headers ?? {}) },
  });
  const text = await result.text();
  if (!result.ok) {
    const e = superjson.parse<{ error: string; code?: string }>(text);
    throw new AiError(e.error, e.code);
  }
  return superjson.parse<OutputType>(text);
};
