// Permanently deletes the signed-in user's account. learner_state and advisor_usage rows are
// removed by their "on delete cascade" foreign keys to auth.users.
import { authenticate, checkRequest, json, readJson } from "../_shared/http.ts";

Deno.serve(async (request: Request) => {
  const checked = checkRequest(request);
  if (checked instanceof Response) return checked;
  const { origin } = checked;

  try {
    const body = await readJson(request, origin, 1_000);
    if (body instanceof Response) return body;
    if (body.confirm !== "DELETE") return json({ error: "Confirm deletion by sending confirm: \"DELETE\"." }, 400, origin);

    const auth = await authenticate(request, origin);
    if (auth instanceof Response) return auth;

    const { error } = await auth.admin.auth.admin.deleteUser(auth.user.id);
    if (error) return json({ error: "Your account could not be deleted. Try again later." }, 502, origin);
    return json({ deleted: true }, 200, origin);
  } catch {
    return json({ error: "Account deletion is temporarily unavailable." }, 502, origin);
  }
});
