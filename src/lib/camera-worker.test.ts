import { webcrypto } from "node:crypto";
import { describe, expect, it } from "vitest";

import worker, { type Env } from "../../cloudflare/worker";

Object.defineProperty(globalThis, "crypto", { value: webcrypto, configurable: true });

const JPEG_BYTES = new Uint8Array([0xff, 0xd8, 0xff, 0x00]);
const CAMERA_ID = "fountain-heights";
const CAMERA_KEY = "camera-test-key-with-sufficient-entropy";

function createEnv() {
  const stored: Array<{ key: string; value: Uint8Array }> = [];
  const env: Env = {
    CAMERA_KEY_FOUNTAIN_HEIGHTS: CAMERA_KEY,
    SNAPSHOTS: {
      async put(key, value) {
        stored.push({ key, value });
      },
    },
  };
  return { env, stored };
}

function uploadRequest(body: BodyInit, headers: HeadersInit = {}) {
  return new Request("https://camera.example/api/upload", {
    method: "POST",
    headers: { "X-Camera-Id": CAMERA_ID, ...headers },
    body,
  });
}

describe("Cloudflare camera upload Worker", () => {
  it("rejects a wrong camera key without writing to storage", async () => {
    const { env, stored } = createEnv();
    const request = uploadRequest(JPEG_BYTES, {
      "Content-Type": "image/jpeg",
      "X-Camera-Key": "wrong-key",
    });

    const response = await worker.fetch(request, env);

    expect(response.status).toBe(401);
    expect(stored).toHaveLength(0);
  });

  it("accepts multipart JPEG images and overwrites the same location object", async () => {
    const { env, stored } = createEnv();

    for (let upload = 0; upload < 2; upload += 1) {
      const form = new FormData();
      form.append("image", new Blob([JPEG_BYTES], { type: "image/jpeg" }), "snapshot.jpg");
      const request = uploadRequest(form, { "X-Camera-Key": CAMERA_KEY });
      const response = await worker.fetch(request, env);

      expect(response.status).toBe(200);
    }

    expect(stored.map((entry) => entry.key)).toEqual([
      "snapshots/fountain-heights.jpg",
      "snapshots/fountain-heights.jpg",
    ]);
  });

  it("rejects non-JPEG image bytes", async () => {
    const { env, stored } = createEnv();
    const request = uploadRequest(new Uint8Array([1, 2, 3]), {
      "Content-Type": "image/jpeg",
      "X-Camera-Key": CAMERA_KEY,
    });

    const response = await worker.fetch(request, env);

    expect(response.status).toBe(415);
    expect(stored).toHaveLength(0);
  });

  it("requires HTTPS before processing camera credentials", async () => {
    const { env, stored } = createEnv();
    const request = new Request("http://camera.example/api/upload", {
      method: "POST",
      headers: { "X-Camera-Id": CAMERA_ID, "X-Camera-Key": CAMERA_KEY },
      body: JPEG_BYTES,
    });

    const response = await worker.fetch(request, env);

    expect(response.status).toBe(400);
    expect(stored).toHaveLength(0);
  });
});
