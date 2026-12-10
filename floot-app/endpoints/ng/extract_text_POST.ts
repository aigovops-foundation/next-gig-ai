import { extractText, getDocumentProxy } from "unpdf";
import mammoth from "mammoth";
import type { Context } from "./_middleware";
import { schema, type OutputType } from "./extract_text_POST.schema";
import { ngServer } from "../../helpers/ngServer";

const MAX_CHARS = 60000;

function clean(t: string) {
  // Plain text only: drop control characters; the page renders it as text, never as HTML.
  return t.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "").replace(/\n{3,}/g, "\n\n").trim().slice(0, MAX_CHARS);
}

export async function handle(request: Request, _ctx: Context) {
  try {
    if (!(request.headers.get("content-type") || "").includes("multipart/form-data")) throw new ngServer.NgHttpError(400, "Send the file as a form upload.");
    const form = await request.formData();
    const { file } = schema.parse({ file: form.get("file") });
    const name = file.name.replace(/[^\w .()-]/g, "_").slice(0, 120) || "Document";
    const bytes = new Uint8Array(await file.arrayBuffer());
    const head = String.fromCharCode(...bytes.slice(0, 5));
    let text = "";
    if (head === "%PDF-") {
      const pdf = await getDocumentProxy(bytes);
      const r = await extractText(pdf, { mergePages: true });
      text = Array.isArray(r.text) ? r.text.join("\n") : r.text;
    } else if (head.startsWith("PK") && /\.docx$/i.test(file.name)) {
      const r = await mammoth.extractRawText({ buffer: Buffer.from(bytes) });
      text = r.value;
    } else if (/\.(txt|md|csv|rtf|html?)$/i.test(file.name) || file.type.startsWith("text/")) {
      text = new TextDecoder().decode(bytes);
      if (/\.html?$/i.test(file.name)) text = text.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/gi, " ").replace(/<[^>]+>/g, " ");
    } else {
      throw new ngServer.NgHttpError(415, "Use a PDF, Word (.docx) or text file.");
    }
    text = clean(text);
    if (text.length < 40) throw new ngServer.NgHttpError(422, "No readable text found. If it is a scanned PDF, paste the text instead.");
    return ngServer.reply({ name, text } satisfies OutputType);
  } catch (e) {
    return ngServer.fail(e);
  }
}
