import superjson from "superjson";
import type { NgState } from "../../helpers/ngModel";

export type OutputType = { state: NgState; isNew: boolean; email: string; displayName: string };

export const getNgState = async (init?: RequestInit): Promise<OutputType> => {
  const result = await fetch(`/_api/ng/state`, { method: "GET", ...init });
  const text = await result.text();
  if (!result.ok) throw new Error(superjson.parse<{ error: string }>(text).error);
  return superjson.parse<OutputType>(text);
};
