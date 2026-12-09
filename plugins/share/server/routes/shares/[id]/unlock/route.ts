import { handle, json } from "../../../../http";
import { unlockShare } from "../../../../service";

interface Context {
  params: Promise<{ id: string }>;
}

export async function POST(request: Request, context: Context) {
  return handle(async () => {
    let password = "";
    try {
      const body = (await request.json()) as { password?: unknown };
      password = typeof body.password === "string" ? body.password : "";
    } catch {
      return json({ error: "JSON 格式错误" }, 400);
    }
    const { id } = await context.params;
    const result = await unlockShare(request, id, password);
    if (!result.cookie) return json({ ok: true });
    const response = json({ ok: true });
    response.headers.append(
      "Set-Cookie",
      `${result.cookie.name}=${encodeURIComponent(result.cookie.value)}; Path=/; Max-Age=${result.cookie.maxAge}; HttpOnly; SameSite=Lax`,
    );
    return response;
  });
}
