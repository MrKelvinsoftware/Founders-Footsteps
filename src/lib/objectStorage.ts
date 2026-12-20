import "server-only";
import { createHash, createHmac, randomUUID } from "node:crypto";

function sha256(value: string): string {
  return createHash("sha256").update(value).digest("hex");
}
function hmac(key: Buffer | string, value: string): Buffer {
  return createHmac("sha256", key).update(value).digest();
}
function awsEncode(value: string): string {
  return encodeURIComponent(value).replace(/[!'()*]/g, (char) => `%${char.charCodeAt(0).toString(16).toUpperCase()}`);
}

export function createImageUploadTarget(mimeType: string, extension: string) {
  const endpointRaw = process.env.S3_ENDPOINT;
  const bucket = process.env.S3_BUCKET;
  const region = process.env.S3_REGION || "auto";
  const accessKey = process.env.S3_ACCESS_KEY_ID;
  const secretKey = process.env.S3_SECRET_ACCESS_KEY;
  const publicBase = process.env.S3_PUBLIC_BASE_URL;
  if (!endpointRaw || !bucket || !accessKey || !secretKey || !publicBase) {
    throw new Error("Image storage is not configured. Set the S3-compatible storage environment variables first.");
  }

  const endpoint = new URL(endpointRaw);
  const publicUrl = new URL(publicBase);
  if (endpoint.protocol !== "https:" || publicUrl.protocol !== "https:") throw new Error("Image storage endpoints must use HTTPS.");

  const key = `founders-footsteps/${new Date().getUTCFullYear()}/${String(new Date().getUTCMonth() + 1).padStart(2, "0")}/${randomUUID()}.${extension}`;
  const basePath = endpoint.pathname.replace(/\/$/, "");
  const canonicalUri = `${basePath}/${awsEncode(bucket)}/${key.split("/").map(awsEncode).join("/")}`;
  const url = new URL(endpoint.origin + canonicalUri);
  const now = new Date();
  const amzDate = now.toISOString().replace(/[:-]|\.\d{3}/g, "");
  const dateStamp = amzDate.slice(0, 8);
  const scope = `${dateStamp}/${region}/s3/aws4_request`;
  const query: Record<string, string> = {
    "X-Amz-Algorithm": "AWS4-HMAC-SHA256",
    "X-Amz-Credential": `${accessKey}/${scope}`,
    "X-Amz-Date": amzDate,
    "X-Amz-Expires": "300",
    "X-Amz-SignedHeaders": "host",
  };
  const canonicalQuery = Object.entries(query).sort(([a], [b]) => a.localeCompare(b))
    .map(([name, value]) => `${awsEncode(name)}=${awsEncode(value)}`).join("&");
  const canonicalHeaders = `host:${url.host}\n`;
  const canonicalRequest = ["PUT", canonicalUri, canonicalQuery, canonicalHeaders, "host", "UNSIGNED-PAYLOAD"].join("\n");
  const stringToSign = ["AWS4-HMAC-SHA256", amzDate, scope, sha256(canonicalRequest)].join("\n");
  const kDate = hmac(`AWS4${secretKey}`, dateStamp);
  const kRegion = hmac(kDate, region);
  const kService = hmac(kRegion, "s3");
  const kSigning = hmac(kService, "aws4_request");
  const signature = createHmac("sha256", kSigning).update(stringToSign).digest("hex");
  url.search = `${canonicalQuery}&X-Amz-Signature=${signature}`;

  const publicPath = key.split("/").map(awsEncode).join("/");
  const publicUrlValue = `${publicUrl.origin}${publicUrl.pathname.replace(/\/$/, "")}/${publicPath}`;
  return { key, uploadUrl: url.toString(), publicUrl: publicUrlValue, mimeType, expiresIn: 300 };
}
