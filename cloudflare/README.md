# Maury County camera upload Worker

This standalone Cloudflare Worker accepts one JPEG upload at `POST /api/upload` and overwrites one R2 object for that camera. It supports either a raw `image/jpeg` body or a multipart upload containing a JPEG file. Each camera authenticates with its own secret in the `X-Camera-Key` header; `X-Camera-Id` selects its fixed location and cannot be used to choose an arbitrary storage path.

## Setup

1. Create an R2 bucket named `maury-camera-snapshots`, or change `bucket_name` in `wrangler.toml` to the bucket you create. Keep object version retention disabled so each camera retains only its current image.
2. From the project root, deploy the Worker with `bunx wrangler deploy --config cloudflare/wrangler.toml`.
3. Generate a different high-entropy key for every camera (for example, `openssl rand -hex 32`). Add each one as a Cloudflare Worker secret using `bunx wrangler secret put CAMERA_KEY_FOUNTAIN_HEIGHTS --config cloudflare/wrangler.toml`, replacing the name with the appropriate entry below. Wrangler prompts for the secret value; do not put keys in this file, a URL, or browser code.
4. Give each camera its own secret, the deployed HTTPS Worker URL plus `/api/upload`, and these headers:
   - `X-Camera-Id`: its exact ID from the table below.
   - `X-Camera-Key`: that camera's matching secret.
5. Configure the pilot camera to send a JPEG either as the raw request body (`Content-Type: image/jpeg`) or as a JPEG file in `multipart/form-data`. Confirm the camera's available HTTP action and header settings with the pilot before configuring the other eight.

| Location             | `X-Camera-Id`        | Cloudflare secret name          | R2 object overwritten              |
| -------------------- | -------------------- | ------------------------------- | ---------------------------------- |
| Fountain Heights     | `fountain-heights`   | `CAMERA_KEY_FOUNTAIN_HEIGHTS`   | `snapshots/fountain-heights.jpg`   |
| Bear Creek           | `bear-creek`         | `CAMERA_KEY_BEAR_CREEK`         | `snapshots/bear-creek.jpg`         |
| MCSW - Carters Creek | `mcsw-carters-creek` | `CAMERA_KEY_MCSW_CARTERS_CREEK` | `snapshots/mcsw-carters-creek.jpg` |
| MCSW - Glendale      | `mcsw-glendale`      | `CAMERA_KEY_MCSW_GLENDALE`      | `snapshots/mcsw-glendale.jpg`      |
| New Hwy 7            | `new-hwy-7`          | `CAMERA_KEY_NEW_HWY_7`          | `snapshots/new-hwy-7.jpg`          |
| Mt Pleasant          | `mt-pleasant`        | `CAMERA_KEY_MT_PLEASANT`        | `snapshots/mt-pleasant.jpg`        |
| Shouse               | `shouse`             | `CAMERA_KEY_SHOUSE`             | `snapshots/shouse.jpg`             |
| Theta                | `theta`              | `CAMERA_KEY_THETA`              | `snapshots/theta.jpg`              |
| Tindale              | `tindale`            | `CAMERA_KEY_TINDALE`            | `snapshots/tindale.jpg`            |

## Request limits and responses

- Uploads must be JPEGs no larger than 8 MiB.
- `200` returns the camera ID and the server-recorded `uploadedAt` time.
- `400`, `401`, `404`, `413`, `415`, and `503` indicate malformed input, invalid credentials, an unknown camera, an oversized image, an unsupported image format, or a missing camera secret. A `500` means R2 could not save the image.
- R2 stores only the latest image at each fixed object key. The public website still displays its bundled demonstration images; it is not connected to these uploads yet.

The Worker and bucket are not deployed by this draft. Validate the upload format, custom headers, and HTTPS action on the pilot camera before preparing the remaining devices.
