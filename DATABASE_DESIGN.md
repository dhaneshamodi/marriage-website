# Database design — Two Souls, One Journey

Version 1.0 · Proposed implementation · [Product requirements](PRD.md) · [System architecture](ARCHITECTURE.md)

## Scope

One wedding, one owner, five ceremonies, about 500 photographs and one active film. MongoDB Atlas holds structured data. S3 holds the files. The Next.js server accesses Atlas through Mongoose. Visitors have no database accounts or records.

**The central rule is that saving a draft never changes what visitors see.** Wedding details and each media item have separate draft and published snapshots. A missing published snapshot means the item is private.

## Relationships

```mermaid
erDiagram
    OWNERS ||--o{ SESSIONS : authorizes
    WEDDINGS ||--|{ CEREMONIES : embeds
    CEREMONIES o|--o{ MEDIA : groups
    WEDDINGS ||--o{ MEDIA : features
```

Ceremonies are embedded in each wedding snapshot. Only four collections exist. A photo in the gallery belongs to one ceremony. Standalone portraits, film, poster and caption files have no ceremony. The wedding references featured assets by ID. The gallery queries media directly.

## Schema conventions

Use explicit collection names, strict schemas, UTC BSON Date timestamps for createdAt and updatedAt, and no generated subdocument IDs. Fields marked ? are optional. Use null for an empty published snapshot. Use positive integer revisions for optimistic concurrency. Enforce singleton IDs in both provisioning and collection validation. Disable automatic index creation in production and apply indexes through a deployment script.

### weddings

| Field | Type | Rule |
| --- | --- | --- |
| _id | String | Fixed value `main` |
| revision | Number | Increment on every wedding edit and every publication or withdrawal |
| galleryVersion | Number | Increment on any public gallery change, including reordering |
| draft | WeddingSnapshot | Owner preview |
| published | WeddingSnapshot or null | Complete public copy |
| publishedAt | Date? | Last successful public change |

**WeddingSnapshot** contains title, groom, bride and timezone as required strings, optional intro text, a ceremonies array, and optional ObjectId references heroId, filmId, posterId and captionsId. The wedding ceremony is the only source for the countdown date and time.

**Ceremony** contains immutable string id, display name, local date (YYYY-MM-DD), optional local time (HH:mm), optional venue, description and coverId (ObjectId), and integer order. Validate actual calendar dates and IANA timezone names. Require unique IDs and unique order values within a date. Sort by date then order. Preserve IDs across renames. Keep the wedding ceremony present. Reject removal of a referenced ceremony until the affected photos are reassigned or withdrawn.

### Initial wedding draft

Seed once using the fixed ID. Leave published null, revision 1 and galleryVersion 0. Never overwrite owner edits on redeployment. The order on 21 February is provisional.

```json
{
  "title": "Two Souls, One Journey",
  "groom": "Manan",
  "bride": "Dhanesha",
  "timezone": "Asia/Kolkata",
  "ceremonies": [
    {"id":"haldi","name":"Haldi","date":"2027-02-19","order":1},
    {"id":"grah-shanti","name":"Grah Shanti","date":"2027-02-21","order":1},
    {"id":"ganesh-sthapana","name":"Ganesh Sthapana","date":"2027-02-21","order":2},
    {"id":"pithi","name":"Pithi","date":"2027-02-21","order":3},
    {"id":"wedding","name":"Wedding","date":"2027-02-22","order":1}
  ]
}
```

Resolve the target in Asia/Kolkata. With no wedding time, the initial target is 2027-02-21T18:30:00Z. Switch to memories at 2027-02-22T18:30:00Z regardless of the ceremony time.

### media

Create a new document for each uploaded file, including every film replacement. Never overwrite the source of a live asset.

| Field | Type | Rule |
| --- | --- | --- |
| _id | ObjectId | Permanent asset ID |
| revision | Number | Match on edits and publication |
| kind | String | photo, portrait, film, poster or captions |
| uploadId | String | Unique client request ID reused on retry |
| intentHash | String | SHA-256 of canonical upload intent fields, including the client file checksum, for retry comparison |
| staging | Object? | Temporary key, expiry, multipart ID if applicable |
| source | Object? | Private S3 key, versionId, verified MIME type and byte count |
| processing | Object | State, attempt ID, lease expiry and last error code |
| variants | Object | Private derivative keys, sizes, width and height where applicable |
| draft | MediaMetadata | Editable owner copy |
| published | MediaMetadata plus delivery and publishedAt, or null | Public copy and immutable delivery keys |
| cleanup | Array | Pending removals with exact keys, version IDs, operation ID, retry time and attempt count |
| deleteRequestedAt | Date? | Blocks further edits and publication during permanent removal |

**MediaMetadata** contains ceremonyId and integer sortOrder for gallery photos, optional caption and alt text for images. Require descriptive alt text for meaningful images before publication. Use a single global order for All and its filtered subsets. Start ranks 100 apart and rebalance when a gap runs out. Use _id to break ties.

**Delivery** maps thumbnail, screen and large to WebP keys for images, or file to an MP4 or English WebVTT key. Store object keys only. Construct CDN URLs on the server. Every publication that replaces bytes uses a fresh delivery prefix.

### owners and sessions

Proposed authentication model assumes a local username and password.

| Collection | Fields and constraints |
| --- | --- |
| owners | Fixed string _id `owner`, normalized username, Argon2id passwordHash, recoveryCodeHashes array, authVersion integer |
| sessions | ObjectId _id, ownerId, unique tokenHash, authVersion, expiresAt Date |

Provision the owner outside public routes. Store only a digest of the random session token. Check expiry and owner authVersion on every protected request. Logout deletes the session. Consume recovery codes atomically and increment authVersion after a reset to revoke old sessions. Exclude credentials and tokens from logs and API responses.

## Index plan

All collections have the default unique _id index. Additional indexes below use ascending order. Both gallery indexes are partial with filter `{kind: "photo", "published.sortOrder": {$exists: true}}`. Include this predicate in both queries.

| Collection | Ordered keys | Purpose |
| --- | --- | --- |
| media | uploadId (unique) | Deduplicate upload requests |
| media | published.sortOrder, _id | All photos |
| media | published.ceremonyId, published.sortOrder, _id | One ceremony |
| sessions | tokenHash (unique) | Session lookup |
| sessions | expiresAt (TTL, expireAfterSeconds 0) | Reclaim expired sessions asynchronously |

At this scale the admin list and cleanup scan can use simple queries. Check gallery query plans with representative data before adding indexes.

## Read paths

- **Homepage** — Load only the published wedding. Show an unpublished state when absent. Resolve featured IDs in one query and return only published fields. Derive visible filters from published photo counts.
- **Gallery** — Filter by the partial index predicate and optional ceremony ID. Sort by rank then _id. Fetch 25, return 24 and use the extra row to detect another page. Continue after the last returned pair using greater rank or equal rank and greater ID. Include filter and galleryVersion in the cursor. Restart pagination if either changed.
- **Preview** — Authenticate first. Resolve draft references using short-lived private links. Never fall back to draft fields in public responses. Explicitly select public fields and omit original keys, staging metadata and error details.

## Write paths and recovery

1. **Upload** — Insert pending media by uploadId. Return the existing record on identical retries and reject conflicting reuse. Pin the uploaded version, verify the file and copy the original to durable private storage before staging expires.
2. **Process** — Claim pending or failed work with an atomic state update. Transition through processing to ready or failed. Reclaim expired leases and accept completion only from the current attempt. Keep successful files when a batch partially fails.
3. **Save** — Match _id and expected revision, update draft and increment revision. A stale edit returns HTTP 409 and preserves the newer copy.
4. **Publish** — Prepare delivery copies outside MongoDB. In one Atlas transaction check wedding and selected asset revisions, readiness and reference integrity. Update only selected snapshots and increment the wedding revision. Increment galleryVersion for gallery changes. Abort on any conflict. With a shared wedding revision, concurrent publication and withdrawal cannot silently overwrite each other.
5. **Replace film** — Switch film, poster and captions together, clearing incompatible references. Withdraw replaced assets in the same transaction. If preparation fails, the old film remains playable.
6. **Withdraw** — Clear the published asset and dependent public references atomically. Keep draft edits private. Queue obsolete delivery keys in cleanup in the same write. A scheduled Vercel task retries S3 deletion and CloudFront invalidation. Remove completed entries. Reconcile abandoned delivery copies after a grace period against live references.
7. **Delete** — Require confirmation, mark deletion requested, detach draft references and withdraw. Purge private versions and derivatives before removing the database record. Retain failed cleanup work for retry.

Publication checks apply to the resulting public state. A ceremony cover must be a published photo of that ceremony. The hero must be a portrait or photo. Film, poster and captions must match their respective kinds. Reject a poster or captions without a film. Publishing one photo must never publish unrelated ceremony edits.

## Verification before release

- Seed twice and confirm five ceremonies, one wedding and no duplicate records.
- Confirm both UTC boundaries and verify that changing Haldi time leaves the countdown unchanged.
- Test 500 photos with duplicate ranks. A stable All query returns 21 pages, with 20 photos on the last page and no repeats.
- Rename a ceremony, reorder photos and verify that drafts stay private until publication.
- Simulate duplicate upload completion, interrupted processing, concurrent edits, failed film replacement and CDN cleanup failure.
- Withdraw the last photo from a ceremony and confirm the cover, gallery link and empty filter disappear.
- Reject expired sessions even before TTL cleanup. Confirm that public responses contain no private storage keys.
- Restore Atlas and matching S3 versions into staging. Verify all featured references and sample gallery files before reopening access.
