import { ShareError } from "./db";

export function json(payload: unknown, status = 200, headers?: HeadersInit): Response {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", ...headers },
  });
}

/** 统一把异常翻译成 JSON 错误响应。 */
export async function handle(run: () => Promise<Response> | Response): Promise<Response> {
  try {
    return await run();
  } catch (error) {
    if (error instanceof ShareError) {
      return json({ error: error.message }, error.status);
    }
    console.error("[share]", error);
    return json({ error: "服务器内部错误" }, 500);
  }
}
