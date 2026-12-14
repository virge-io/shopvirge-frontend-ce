# Image storage and image URLs

Product, category, logo and banner images live in an **S3-compatible bucket**. The backend stores only the object **key** (for example `51799a20-…/storm-shell-jacket-m1x2y3.jpg`); each app turns keys into URLs. See [ADR 0007](../adr/0007-s3-compatible-storage-seaweedfs.md).

## Storage

| Deployment          | Storage                                                                                           |
| ------------------- | ------------------------------------------------------------------------------------------------- |
| docker compose (CE) | **SeaweedFS** (`chrislusf/seaweedfs`, Apache-2.0), S3 API on port 8333, bucket `shopvirge-images` |
| Hosted ShopVirge    | AWS S3                                                                                            |
| Your own server     | Any S3-compatible store: AWS S3, SeaweedFS, Ceph RGW, Garage, Cloudflare R2, …                    |

In compose, `docker/seaweedfs/s3.json` defines two identities:

- `shopvirge` (access key `shopvirge`, development secret): full access, used by the backend to sign uploads;
- `anonymous`: only `Read` on `shopvirge-images`, so images are publicly readable and anonymous writes are refused.

The `seed` service creates the bucket and its CORS rule (so the browser may POST to it) when `S3_ENDPOINT_URL` is set.

The back-office sends uploads with `XMLHttpRequest` to show progress, which makes the browser send a CORS preflight (`OPTIONS`) first. The bucket's CORS rule must allow `POST` from the back-office origin; the demo rule allows any origin.

MinIO was the first choice but no longer publishes container images, so the stack switched to SeaweedFS.

## Upload

```mermaid
sequenceDiagram
    participant B as Back-office (browser)
    participant P as Back-office proxy
    participant API as Backend
    participant S3 as S3 bucket
    B->>P: GET /shops/{id}/images/signed-url/{name}
    P->>API: forward with token
    API-->>B: presigned POST (url + fields), valid 30 min
    B->>S3: multipart POST with the file
    S3-->>B: 204
    B->>B: store key "{shopId}/{name}" in the form
```

- The back-office names the file `<slugified product or file name>-<timestamp>.<ext>` (`api.images.upload` in `packages/core`), so names are readable and unique.
- The file goes directly from the browser to S3, not through the back-office or backend servers.
- The backend signs for `S3_PUBLIC_ENDPOINT_URL` (the address the browser can reach, e.g. `http://localhost:8333`) and uses `S3_ENDPOINT_URL` (e.g. `http://s3:8333`) for its own calls. Without these settings it uses AWS S3 as before ([backend-changes.md](backend-changes.md)).
- The back-office refuses files over 10 MB and accepts PNG, JPEG, WebP, GIF and SVG. The presigned POST itself has **no size condition**, so the limit is not enforced by the storage.

## Image URLs

`createImageUrlResolver()` in `packages/core/src/images.ts` turns a key and an optional size into a URL. It is configured per app with `IMAGE_MODE`:

| `IMAGE_MODE`                        | URL                                               | Resizing                                                        |
| ----------------------------------- | ------------------------------------------------- | --------------------------------------------------------------- |
| `direct` (CE default)               | `${IMAGE_BASE_URL}/${key}`                        | **None**: the requested size is ignored                         |
| `serverless-image-handler` (hosted) | `${IMAGE_BASE_URL}/<base64 {bucket, key, edits}>` | Yes, by the AWS Serverless Image Handler (needs `IMAGE_BUCKET`) |

Code always asks for the size it displays, for example `imageUrl(key, { width: 600, height: 600 })` on product cards and 80×80 in back-office tables, so a resizing mode can be added without changing call sites.

Next.js image optimisation is off (`images.unoptimized`), because the image host is only known at runtime.

**Server-side reads.** The storefront's generated OG images need the product image on the server. In Docker the public URL (`localhost:8333`) does not work from inside the container, so the storefront uses `IMAGE_INTERNAL_BASE_URL` (`http://s3:8333/shopvirge-images`) for those.

## Open: thumbnails (NFR-16)

In `direct` mode every image is the original upload, also where a thumbnail is shown. The demo does not show the problem because its images are tiny generated gradients, but real photos make catalogue pages heavy. Options, recorded in the requirements workbook:

1. **Next.js built-in optimiser** (recommended): a same-origin `/img/<key>` route reads the original from S3 internally, and `/_next/image` resizes it and converts it to WebP/AVIF. `sharp` is already in the Docker image. No extra service, works with any S3 store.
2. **imgproxy** as an extra compose service with an `imgproxy` resolver mode: CDN-friendly, but it needs URL signing or a source restriction.
3. **Thumbnails at upload** in the backend: fixed sizes, and a backend change that also affects hosted ShopVirge.

No decision yet; nothing is implemented.

## Configuration

| Variable                                                                                               | App                     | Example (compose)                                   |
| ------------------------------------------------------------------------------------------------------ | ----------------------- | --------------------------------------------------- |
| `IMAGE_MODE`                                                                                           | storefront, back-office | `direct`                                            |
| `IMAGE_BASE_URL`                                                                                       | storefront, back-office | `http://localhost:8333/shopvirge-images`            |
| `IMAGE_INTERNAL_BASE_URL`                                                                              | storefront              | `http://s3:8333/shopvirge-images`                   |
| `IMAGE_BUCKET`                                                                                         | storefront, back-office | only for `serverless-image-handler`                 |
| `S3_ENDPOINT_URL`, `S3_PUBLIC_ENDPOINT_URL`                                                            | backend                 | `http://s3:8333`, `http://localhost:8333`           |
| `S3_BUCKET_UPLOAD_IMAGES_NAME`, `S3_BUCKET_UPLOAD_ACCESS_KEY_ID`, `S3_BUCKET_UPLOAD_SECRET_ACCESS_KEY` | backend                 | `shopvirge-images`, `shopvirge`, development secret |
| `S3_BUCKET_IMAGES_NAME`, `S3_BUCKET_IMAGES_ACCESS_KEY_ID`, `S3_BUCKET_IMAGES_SECRET_ACCESS_KEY`        | backend                 | same bucket and identity in compose                 |
| `S3_REGION`                                                                                            | backend                 | `us-east-1` (any value for SeaweedFS)               |
