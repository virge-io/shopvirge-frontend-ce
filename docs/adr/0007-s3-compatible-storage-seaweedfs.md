# 0007. S3-compatible image storage, SeaweedFS in compose

- Status: Accepted
- Date: 2026-12-07

## Context

Hosted ShopVirge stores images in AWS S3. A self-hosted shop should not need AWS for images, and `docker compose up` must work offline from AWS. MinIO was planned first, but its container images are no longer published.

## Decision

- The backend accepts any **S3-compatible endpoint** (`S3_ENDPOINT_URL`, `S3_PUBLIC_ENDPOINT_URL`), off by default ([0008](0008-opt-in-backend-changes.md)).
- docker compose runs **SeaweedFS** (Apache-2.0) with one bucket: public read, anonymous writes refused, uploads through presigned POST.
- Apps build image URLs from keys with a configurable resolver (`IMAGE_MODE`): `direct` for any public bucket or CDN, `serverless-image-handler` for hosted ShopVirge.

## Consequences

- Any S3-compatible store works: AWS S3, SeaweedFS, Ceph, Garage, R2.
- In `direct` mode there is no image resizing; thumbnails are an open requirement (NFR-16).
- Details: [storage-and-images.md](../architecture/storage-and-images.md).
