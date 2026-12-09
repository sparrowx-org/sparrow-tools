import { json } from "../../http";

export async function GET() {
  return json({ status: "ok" });
}
