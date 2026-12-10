import superjson from "superjson";
import { randomBytes } from "crypto";
import type { Context } from "./_middleware";
import { schema, type OutputType } from "./library_POST.schema";
import { ngServer } from "../../helpers/ngServer";
import { db } from "../../helpers/db";

const MAX_DOCS = 40;

export async function handle(request: Request, ctx: Context) {
  try {
    const input = schema.parse(superjson.parse(await request.text()));
    if (input.action === "add") {
      const { count } = await db.selectFrom("libraryDocs").select((eb) => eb.fn.countAll<number>().as("count")).where("userId", "=", ctx.userId).executeTakeFirstOrThrow();
      if (Number(count) >= MAX_DOCS) throw new ngServer.NgHttpError(400, `Your library holds up to ${MAX_DOCS} documents. Remove one first.`);
      await db.insertInto("libraryDocs").values({ id: randomBytes(8).toString("hex"), userId: ctx.userId, name: input.name, body: input.body, approved: input.approved }).execute();
    } else if (input.action === "approve") {
      await db.updateTable("libraryDocs").set({ approved: input.approved }).where("id", "=", input.id).where("userId", "=", ctx.userId).execute();
    } else {
      await db.deleteFrom("libraryDocs").where("id", "=", input.id).where("userId", "=", ctx.userId).execute();
    }
    return ngServer.reply({ ok: true } satisfies OutputType);
  } catch (e) {
    return ngServer.fail(e);
  }
}
