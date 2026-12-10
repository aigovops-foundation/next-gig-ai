import superjson from "superjson";
import { getServerUserSession } from "../../helpers/getServerUserSession";

// Every /_api/ng/* endpoint is per-member: the user id always comes from the session
// cookie, never from the request body, so nobody can read or change another member's data.
export type Context = { userId: number; email: string; displayName: string };

export async function before(request: Request): Promise<Response | Context> {
  try {
    const { user } = await getServerUserSession(request);
    return { userId: user.id, email: user.email, displayName: user.displayName };
  } catch {
    return new Response(superjson.stringify({ error: "Please sign in again." }), {
      status: 401,
      headers: { "Content-Type": "application/json" },
    });
  }
}
