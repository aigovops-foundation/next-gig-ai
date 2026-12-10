import superjson from "superjson";
import type { Context } from "./_middleware";
import { schema, type OutputType } from "./state_POST.schema";
import { ngServer } from "../../helpers/ngServer";
import { ngModel } from "../../helpers/ngModel";

const MAX_BYTES = 1_500_000;

export async function handle(request: Request, ctx: Context) {
  try {
    const raw = await request.text();
    if (raw.length > MAX_BYTES) throw new ngServer.NgHttpError(413, "Your data is too large to save. Remove some notes or documents.");
    const { state } = schema.parse(superjson.parse(raw));
    await ngServer.saveState(ctx.userId, ngModel.fixState(state));
    return ngServer.reply({ ok: true, savedAt: new Date().toISOString() } satisfies OutputType);
  } catch (e) {
    return ngServer.fail(e);
  }
}
