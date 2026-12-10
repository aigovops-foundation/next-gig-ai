import type { Context } from "./_middleware";
import type { OutputType } from "./state_GET.schema";
import { ngServer } from "../../helpers/ngServer";

export async function handle(_request: Request, ctx: Context) {
  try {
    const { state, isNew } = await ngServer.loadState(ctx.userId);
    return ngServer.reply({ state, isNew, email: ctx.email, displayName: ctx.displayName } satisfies OutputType);
  } catch (e) {
    return ngServer.fail(e);
  }
}
