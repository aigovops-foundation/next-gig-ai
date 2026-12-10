import type { Context } from "./_middleware";
import type { OutputType } from "./library_GET.schema";
import { ngServer } from "../../helpers/ngServer";

export async function handle(_request: Request, ctx: Context) {
  try {
    const docs = await ngServer.loadLibrary(ctx.userId);
    return ngServer.reply({
      docs: docs.map((d) => ({ id: d.id, name: d.name, approved: d.approved, chars: d.body.length, preview: d.body.slice(0, 240) })),
    } satisfies OutputType);
  } catch (e) {
    return ngServer.fail(e);
  }
}
