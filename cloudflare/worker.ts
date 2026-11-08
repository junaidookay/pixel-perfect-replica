interface R2BucketLike {
  put(
    key: string,
    value: Uint8Array,
    options: {
      httpMetadata: { contentType: string; cacheControl: string };
      customMetadata: Record<string, string>;
    },
  ): Promise<unknown>;
}

export interface Env {
  SNAPSHOTS: R2BucketLike;
  CAMERA_KEY_FOUNTAIN_HEIGHTS?: string;
  CAMERA_KEY_BEAR_CREEK?: string;
  CAMERA_KEY_MCSW_CARTERS_CREEK?: string;
  CAMERA_KEY_MCSW_GLENDALE?: string;
  CAMERA_KEY_NEW_HWY_7?: string;
  CAMERA_KEY_MT_PLEASANT?: string;
  CAMERA_KEY_SHOUSE?: string;
  CAMERA_KEY_THETA?: string;
  CAMERA_KEY_TINDALE?: string;
}

type CameraSecretName = Exclude<keyof Env, "SNAPSHOTS">;

const MAX_IMAGE_BYTES = 8 * 1024 * 1024;
const CACHE_CONTROL = "public, max-age=60, must-revalidate";

const CAMERA_CONFIG = {
  "fountain-heights": {
    objectKey: "snapshots/fountain-heights.jpg",
    secretName: "CAMERA_KEY_FOUNTAIN_HEIGHTS",
  },
  "bear-creek": {
    objectKey: "snapshots/bear-creek.jpg",
    secretName: "CAMERA_KEY_BEAR_CREEK",
  },
  "mcsw-carters-creek": {
    objectKey: "snapshots/mcsw-carters-creek.jpg",
    secretName: "CAMERA_KEY_MCSW_CARTERS_CREEK",
  },
  "mcsw-glendale": {
    objectKey: "snapshots/mcsw-glendale.jpg",
    secretName: "CAMERA_KEY_MCSW_GLENDALE",
  },
  "new-hwy-7": {
    objectKey: "snapshots/new-hwy-7.jpg",
    secretName: "CAMERA_KEY_NEW_HWY_7",
  },
  "mt-pleasant": {
    objectKey: "snapshots/mt-pleasant.jpg",
    secretName: "CAMERA_KEY_MT_PLEASANT",
  },
  shouse: { objectKey: "snapshots/shouse.jpg", secretName: "CAMERA_KEY_SHOUSE" },
  theta: { objectKey: "snapshots/theta.jpg", secretName: "CAMERA_KEY_THETA" },
  tindale: { objectKey: "snapshots/tindale.jpg", secretName: "CAMERA_KEY_TINDALE" },
} as const satisfies Record<string, { objectKey: string; secretName: CameraSecretName }>;

class UploadError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
  }
}

function jsonResponse(body: Record<string, string>, status = 200): Response {
  return Response.json(body, {
    status,
    headers: { "Cache-Control": "no-store" },
  });
}

async function secureKeyMatch(provided: string, expected: string): Promise<boolean> {
  const encoder = new TextEncoder();
  const [providedDigest, expectedDigest] = await Promise.all([
    crypto.subtle.digest("SHA-256", encoder.encode(provided)),
    crypto.subtle.digest("SHA-256", encoder.encode(expected)),
  ]);
  const providedBytes = new Uint8Array(providedDigest);
  const expectedBytes = new Uint8Array(expectedDigest);
  let difference = 0;

  for (let index = 0; index < expectedBytes.length; index += 1) {
    difference |= (providedBytes[index] ?? 0) ^ (expectedBytes[index] ?? 0);
  }

  return difference === 0;
}

async function readLimitedBody(request: Request): Promise<Uint8Array> {
  const declaredLength = Number(request.headers.get("Content-Length"));
  if (Number.isFinite(declaredLength) && declaredLength > MAX_IMAGE_BYTES) {
    throw new UploadError("Image exceeds the 8 MiB upload limit.", 413);
  }

  if (!request.body) throw new UploadError("An image body is required.", 400);

  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let totalLength = 0;

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    totalLength += value.byteLength;

    if (totalLength > MAX_IMAGE_BYTES) {
      await reader.cancel();
      throw new UploadError("Image exceeds the 8 MiB upload limit.", 413);
    }

    chunks.push(value);
  }

  const body = new Uint8Array(totalLength);
  let offset = 0;
  for (const chunk of chunks) {
    body.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return body;
}

function isJpeg(bytes: Uint8Array): boolean {
  return bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
}

async function extractJpeg(request: Request, body: Uint8Array): Promise<Uint8Array> {
  const contentType = request.headers.get("Content-Type")?.toLowerCase() ?? "";

  if (contentType.startsWith("image/jpeg")) {
    if (!isJpeg(body)) throw new UploadError("The request body is not a valid JPEG image.", 415);
    return body;
  }

  if (contentType.startsWith("multipart/form-data")) {
    let form: FormData;
    try {
      const multipartBody = new ArrayBuffer(body.byteLength);
      new Uint8Array(multipartBody).set(body);
      const limitedRequest = new Request(request.url, {
        method: "POST",
        headers: request.headers,
        body: multipartBody,
      });
      form = await limitedRequest.formData();
    } catch {
      throw new UploadError("Could not read the multipart image upload.", 400);
    }

    for (const value of form.values()) {
      if (typeof value === "string" || (value.type && value.type !== "image/jpeg")) continue;
      const jpeg = new Uint8Array(await value.arrayBuffer());
      if (isJpeg(jpeg)) return jpeg;
    }

    throw new UploadError("The multipart request must include a JPEG image file.", 415);
  }

  throw new UploadError("Use image/jpeg or multipart/form-data with a JPEG image.", 415);
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    if (url.protocol !== "https:") return jsonResponse({ error: "HTTPS is required." }, 400);
    if (url.pathname !== "/api/upload") return jsonResponse({ error: "Not found." }, 404);
    if (request.method !== "POST") {
      return new Response("Method not allowed.", {
        status: 405,
        headers: { Allow: "POST", "Cache-Control": "no-store" },
      });
    }

    const cameraId = request.headers.get("X-Camera-Id")?.trim() ?? "";
    if (!Object.hasOwn(CAMERA_CONFIG, cameraId)) {
      return jsonResponse({ error: "Unknown camera." }, 404);
    }

    const camera = CAMERA_CONFIG[cameraId as keyof typeof CAMERA_CONFIG];
    const expectedKey = env[camera.secretName];
    const providedKey = request.headers.get("X-Camera-Key") ?? "";
    if (!expectedKey) return jsonResponse({ error: "Camera receiver is not configured." }, 503);
    if (!providedKey || !(await secureKeyMatch(providedKey, expectedKey))) {
      return jsonResponse({ error: "Invalid camera credentials." }, 401);
    }

    try {
      const body = await readLimitedBody(request);
      const jpeg = await extractJpeg(request, body);
      const uploadedAt = new Date().toISOString();

      await env.SNAPSHOTS.put(camera.objectKey, jpeg, {
        httpMetadata: { contentType: "image/jpeg", cacheControl: CACHE_CONTROL },
        customMetadata: { cameraId, uploadedAt },
      });

      return jsonResponse({ cameraId, uploadedAt });
    } catch (error) {
      if (error instanceof UploadError) return jsonResponse({ error: error.message }, error.status);
      return jsonResponse({ error: "Could not save the camera image." }, 500);
    }
  },
};
