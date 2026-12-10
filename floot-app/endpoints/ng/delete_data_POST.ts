import superjson from "superjson";
import type { Context } from "./_middleware";
import { schema, type OutputType } from "./delete_data_POST.schema";
import { ngServer } from "../../helpers/ngServer";
import { db } from "../../helpers/db";
import { clearServerSession } from "../../helpers/getSetServerSession";

/**
 * Full data clear for the signed-in member: their saved state, every library document and
 * their AI usage counter. With deleteAccount it also removes sessions, password, reset codes
 * and the account row itself. Uploaded files are never stored, so there is nothing else to remove.
 */
export async function handle(request: Request, ctx: Context) {
  try {
    const { deleteAccount } = schema.parse(superjson.parse(await request.text()));
    const removed = await db.transaction().execute(async (trx) => {
      const st = await trx.deleteFrom("userState").where("userId", "=", ctx.userId).executeTakeFirst();
      const docs = await trx.deleteFrom("libraryDocs").where("userId", "=", ctx.userId).executeTakeFirst();
      const ai = await trx.deleteFrom("aiUsage").where("userId", "=", ctx.userId).executeTakeFirst();
      if (deleteAccount) {
        await trx.deleteFrom("sessions").where("userId", "=", ctx.userId).execute();
        await trx.deleteFrom("userPasswords").where("userId", "=", ctx.userId).execute();
        await trx.deleteFrom("passwordResetCodes").where("userId", "=", ctx.userId).execute();
        await trx.deleteFrom("loginAttempts").where("email", "=", ctx.email).execute();
        await trx.deleteFrom("users").where("id", "=", ctx.userId).execute();
      }
      return { state: Number(st.numDeletedRows), documents: Number(docs.numDeletedRows), aiUsage: Number(ai.numDeletedRows), account: deleteAccount };
    });
    const res = ngServer.reply({ ok: true, removed } satisfies OutputType);
    if (deleteAccount) clearServerSession(res);
    return res;
  } catch (e) {
    return ngServer.fail(e);
  }
}
