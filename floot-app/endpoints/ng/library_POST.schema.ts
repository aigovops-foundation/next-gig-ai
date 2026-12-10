import { z } from "zod";
import superjson from "superjson";

// One endpoint for add, approve/unapprove and remove, always scoped to the signed-in member.
export const schema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("add"), name: z.string().trim().min(1).max(120), body: z.string().min(1).max(60000), approved: z.boolean() }),
  z.object({ action: z.literal("approve"), id: z.string().max(40), approved: z.boolean() }),
  z.object({ action: z.literal("remove"), id: z.string().max(40) }),
]);
export type InputType = z.infer<typeof schema>;
export type OutputType = { ok: true };

export const postNgLibrary = async (body: InputType, init?: RequestInit): Promise<OutputType> => {
  const result = await fetch(`/_api/ng/library`, {
    method: "POST",
    body: superjson.stringify(schema.parse(body)),
    ...init,
    headers: { "Content-Type": "application/json", ...(init?.headers ?? {}) },
  });
  const text = await result.text();
  if (!result.ok) throw new Error(superjson.parse<{ error: string }>(text).error);
  return superjson.parse<OutputType>(text);
};
