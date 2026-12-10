import superjson from "superjson";

export type LibraryItem = { id: string; name: string; approved: boolean; chars: number; preview: string };
export type OutputType = { docs: LibraryItem[] };

export const getNgLibrary = async (init?: RequestInit): Promise<OutputType> => {
  const result = await fetch(`/_api/ng/library`, { method: "GET", ...init });
  const text = await result.text();
  if (!result.ok) throw new Error(superjson.parse<{ error: string }>(text).error);
  return superjson.parse<OutputType>(text);
};
