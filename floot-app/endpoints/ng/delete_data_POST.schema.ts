import { z } from "zod";
import superjson from "superjson";

export const schema = z.object({ deleteAccount: z.boolean() });
export type InputType = z.infer<typeof schema>;
export type OutputType = { ok: true; removed: { state: number; documents: number; aiUsage: number; account: boolean } };

export const postDeleteData = async (body: InputType, init?: RequestInit): Promise<OutputType> => {
  const result = await fetch(`/_api/ng/delete_data`, {
    method: "POST",
    body: superjson.stringify(schema.parse(body)),
    ...init,
    headers: { "Content-Type": "application/json", ...(init?.headers ?? {}) },
  });
  const text = await result.text();
  if (!result.ok) throw new Error(superjson.parse<{ error: string }>(text).error);
  return superjson.parse<OutputType>(text);
};
