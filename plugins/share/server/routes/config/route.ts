import { getConfig } from "../../config";
import { json } from "../../http";

export async function GET() {
  const config = await getConfig();
  return json({
    max_upload_bytes: config.maxUploadBytes,
    upload_token_required: config.uploadToken !== "",
    max_ttl_seconds: config.maxTtlSeconds,
    default_ttl_seconds: config.defaultTtlSeconds,
  });
}
