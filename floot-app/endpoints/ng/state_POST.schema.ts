import { z } from "zod";
import superjson from "superjson";

// The state document is re-sanitized field by field on the server (ngModel.fixState),
// so the schema only checks it is an object.
export const schema = z.object({ state: z.record(z.string(), z.unknown()) });
export type InputType = z.infer<typeof schema>;
export type OutputType = { ok: true; savedAt: string };

export const postNgState = async (body: InputType, init?: RequestInit): Promise<OutputType> => {
  const result = await fetch(`/_api/ng/state`, {
    method: "POST",
    body: superjson.stringify(schema.parse(body)),
    ...init,
    headers: { "Content-Type": "application/json", ...(init?.headers ?? {}) },
  });
  const text = await result.text();
  if (!result.ok) throw new Error(superjson.parse<{ error: string }>(text).error);
  return superjson.parse<OutputType>(text);
};
