import { handle, json } from "../../http";
import { createShare } from "../../service";

export async function POST(request: Request) {
  return handle(async () => json(await createShare(request), 201));
}
