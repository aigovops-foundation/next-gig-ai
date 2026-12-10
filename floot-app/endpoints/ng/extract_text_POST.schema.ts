import { z } from "zod";
import superjson from "superjson";

export const MAX_FILE_BYTES = 8 * 1024 * 1024;
export const schema = z.object({
  file: z.instanceof(File).refine((f) => f.size > 0 && f.size <= MAX_FILE_BYTES, "Files up to 8 MB"),
});
export type OutputType = { name: string; text: string };

/** Reads the text out of a PDF, Word (.docx) or text file. The file itself is not stored. */
export const postExtractText = async (file: File, init?: RequestInit): Promise<OutputType> => {
  schema.parse({ file });
  const form = new FormData();
  form.append("file", file);
  const result = await fetch(`/_api/ng/extract_text`, { method: "POST", body: form, ...init });
  const text = await result.text();
  if (!result.ok) throw new Error(superjson.parse<{ error: string }>(text).error);
  return superjson.parse<OutputType>(text);
};
