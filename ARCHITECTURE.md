# Two Souls, One Journey — System architecture

Proposed design for [PRD v1.1](./PRD.md) • Manan & Dhanesha • 22 February 2027

## Design decision

Deploy one TypeScript application using Next.js App Router on the Vercel Node.js runtime. The same application serves the public page, private dashboard and server endpoints. Use MongoDB Atlas for structured data and private Amazon S3 storage for photos, posters, captions and video. Keep image processing in the application for the first release.

Plan for 500 photographs, one cartoon film and roughly 400 guests. Use the existing AWS account for S3 and CloudFront. Actual simultaneous usage and media volume are unknown. The main capacity question is how many people watch the film and browse full-size images at once.

## System overview

```mermaid
flowchart LR
  V[Visitor] -->|Page and published data| N
  O[Owner] -->|Dashboard and publication| N
  subgraph One Next.js project on Vercel
    N[Next.js] --> A[Owner authorization]
    N --> P[Content and publishing]
    N --> M[Media processing]
  end
  P --> D[(MongoDB Atlas)]
  M --> D
  O -->|Temporary signed upload| S[(Private S3 staging and originals)]
  M -->|Read pinned upload version| S
  M -->|Write display copies| B[(Private S3 delivery bucket)]
  V -->|Photos and film| C[CloudFront]
  C -->|Origin access control| B
```

CloudFront serves media only. Visitors never receive database credentials, AWS credentials or original file links. The browser uploads directly to S3 after the server authorizes the owner.

## Application boundaries

| Module | Responsibility |
| --- | --- |
| Public page | Server-render published content. Client components handle countdown, transitions, filters, viewer and player. |
| Owner access | Proposed login uses one preconfigured username and password, an Argon2id hash, secure HTTP-only session cookies and offline recovery codes. Disable registration and Google sign-in. |
| Content | Validate ceremony order, dates, text, captions and cover selections. Preview drafts privately. |
| Media | Authorize uploads, verify uploaded objects, generate image sizes with Sharp and track failures. |
| Publishing | Validate references, publish a snapshot and remove withdrawn media from delivery. |

Server components call shared server functions directly. Use route handlers for browser requests such as upload authorization and completion. Check owner authorization inside every private server operation, including previews. Keep admin responses out of shared caches. Follow the [Next.js authentication guide](https://nextjs.org/docs/app/guides/authentication).

## Atlas data model

| Collection | Main fields |
| --- | --- |
| weddings | One document with draft and published versions of names, local date, optional time, IANA timezone, ceremony list, cover IDs, film ID and revision |
| media | One document per asset with stable ID, type, source key and version, dimensions, processing state, draft and published metadata, display keys, timestamps |
| owners and sessions | Authentication library records for the single owner and active sessions |

Embed the five ceremonies with permanent IDs. Each photo references a ceremony ID, independent of its spelling or order. Index published photos by visibility, ceremony ID, display order and ID. Add a separate ordering index for the All view. Fetch photo metadata in pages of 24 as a starting point. Reuse a [MongoDB client connection pool](https://www.mongodb.com/docs/drivers/node/current/connect/connection-options/connection-pools/) per Node process.

Resolve the countdown target on the server in Asia/Kolkata, then pass the instant and wedding-day boundary to the browser. Use midnight when the wedding time is blank. Store the date separately from the optional time.

## Owner upload and publication

1. The owner chooses files. The server checks the session, file category and declared size, creates a pending record and issues a short-lived signed upload for a unique staging key. Use a size-constrained POST for photos and multipart uploads for large films.
2. The browser uploads with progress and per-file retries. Configure S3 CORS for the application origin. Expire abandoned staging objects and incomplete multipart uploads.
3. On completion, verify ownership, object size and actual format. Pin the uploaded S3 version before processing because [presigned URLs](https://docs.aws.amazon.com/AmazonS3/latest/userguide/using-presigned-url.html) can be reused. Make duplicate completion requests safe.
4. Process one photo per Node.js function invocation. Limit the dashboard to two concurrent requests and persist progress in Atlas so the owner can resume after interruption. Limit decoded pixels, correct orientation, remove metadata and generate thumbnail, screen and large WebP copies. Keep originals private. Require a web-ready MP4 with H.264 video and AAC audio when present. Inspect MP4 metadata using S3 range reads and preview playback directly from storage before publication. Use S3 server-side copy for the film. No automatic video conversion in v1.
5. Serve draft previews through short-lived owner-authorized links. On publish, prepare versioned display copies first. Commit the selected metadata and references together in an Atlas transaction with a revision check. A failed replacement leaves the previous version active. Retry cleanup of unreferenced copies separately.
6. On withdrawal, immediately remove the item and dependent links from public queries. Delete the delivery copy and invalidate its CDN path. Track failures for retry. Cached or downloaded copies can persist. Permanent deletion requires confirmation and separate removal of stored source versions.

## Visibility decision

The working assumption is that anyone with the link can view published content. Keep S3 Block Public Access enabled and configure [CloudFront origin access control](https://docs.aws.amazon.com/AmazonCloudFront/latest/DeveloperGuide/private-content-restricting-access-to-s3.html) for the delivery bucket only. This protects the S3 origin. Public CDN URLs can still be shared. Keep drafts out of the delivery bucket until publication begins.

If access must be restricted, require a shared passcode before returning gallery metadata and issue expiring signed CloudFront cookies for media. Apply the same restriction to thumbnails, covers and video as appropriate. This adds a visitor interaction and needs a PRD decision.

## Deployment and operations

- Deploy one Next.js project on Vercel. Prefer Mumbai functions with Atlas and S3 nearby. Separate preview and production credentials and data. Reuse the database client per warm function instance and monitor aggregate connections during bursts.
- Keep media bodies outside [Vercel function request and response limits](https://vercel.com/docs/functions/limitations). Only upload metadata passes through the API. Measure Sharp memory and duration on the largest permitted image before setting upload limits.
- Before selecting a hosting plan, check [Vercel Static IPs](https://vercel.com/docs/connectivity/static-ips) availability and cost for the selected region. Prefer adding only those outbound addresses to the [Atlas IP access list](https://www.mongodb.com/docs/atlas/security/ip-access-list/). If outside budget, evaluate a fixed-egress gateway before deployment. Avoid opening Atlas to all IPs by default.
- Use a least-privilege server role, restrict database network access, rate-limit login attempts and protect mutations against cross-site requests. Never log signed links or credentials.
- Initially read published metadata dynamically to avoid stale visibility. Cache versioned media at CloudFront. Lazy-load galleries and fetch video only on play.
- Enable Atlas backups on a suitable tier and S3 versioning with retention rules. Test restoring a wedding document and its matching media before launch.
- Alert on downtime, failed publication, upload errors and spending. Film delivery is a major variable. A 50 MB film watched fully 400 times transfers about 20 GB before repeat plays and gallery traffic.
- Before launch, simulate a burst of 100 visitors, then test up to 400 concurrent readers in staging. Check mobile rendering, database connections, video seeking, upload retries and withdrawal from a fresh browser. Test the countdown across 22–23 February 2027.
- At 5 MB per original, 500 photos occupy about 2.5 GB before derivatives, retained versions and video. Track S3 transfer to Vercel during processing. Monthly budget is open.

## When to expand

Measure upload duration and memory first. If image batches repeatedly time out or video conversion becomes necessary, move processing to a queue and worker using the same codebase. Leave Redis, dedicated APIs and microservices out of the initial deployment.
