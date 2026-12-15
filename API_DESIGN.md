# API design — Two Souls, One Journey

Proposed v1 contract · [PRD](PRD.md) · [Architecture](ARCHITECTURE.md) · [Database design](DATABASE_DESIGN.md)

One Next.js application serves the site and dashboard. Implement HTTP handlers under `src/app/api/v1` on the Node.js runtime. Server components call the same service functions directly. Apply the same authorization and response projections on both paths.

## Conventions

- All paths below are relative to `/api/v1`. Use HTTPS and same-origin requests. Request and response bodies are JSON except for S3 transfers and empty 204 responses.
- Success returns the described object directly, normally with 200. Lists use `{items, nextCursor}` with null at the end. IDs are strings. Media IDs are 24 hexadecimal characters. Ceremony IDs are stable slugs. Revisions are positive integers. Timestamps are ISO 8601 UTC.
- Reject unknown fields and invalid types. PATCH changes only supplied fields. Null clears an optional value. Array updates replace the entire array. Never bind request bodies directly to MongoDB updates.
- Set Cache-Control to no-store on API responses. Only published media bytes use CDN caching. Return a request ID in X-Request-Id. Never log cookies, passwords, recovery codes, signed URLs or upload form fields.
- Public reads assume link access. No guest writes, accounts or registration. All /admin routes require an active owner session. The maintenance endpoint has separate credentials.

## 1. Public reads

| Method | Path | Result |
| --- | --- | --- |
| GET | /wedding | Published homepage, schedule, countdown, featured assets and gallery counts. Return 404 WEDDING_UNPUBLISHED before first publication. |
| GET | /media | Published gallery photos only. Accept ceremonyId, limit and cursor. Require a published wedding. |

### Homepage

Return title, groom, bride, intro, timezone, serverTime, countdown, ceremonies, hero, film and gallery. Use the [wedding draft example](DATABASE_DESIGN.md#initial-wedding-draft) for the base fields. Each ceremony includes id, name, date, time, venue, description, order, cover and photoCount. Optional values are null when absent. Resolve IDs into public objects. No separate event request is needed.

Example response fragment for the initial date-only countdown

```json
{
  "serverTime": "2027-02-20T12:00:00Z",
  "timezone": "Asia/Kolkata",
  "countdown": {
    "targetAt": "2027-02-21T18:30:00Z",
    "memoriesAt": "2027-02-22T18:30:00Z",
    "precision": "day",
    "state": "countdown"
  },
  "hero": null,
  "film": null,
  "gallery": {"version": 0, "photoCount": 0}
}
```

Use precision day or time. State changes from countdown to weddingDay at targetAt and to memories at memoriesAt. A confirmed wedding time changes only targetAt and precision. Recheck server time on tab resume. Hero and covers use the image fields below. A published film contains url, poster and captionsUrl. Both optional film fields may be null.

### Gallery

`GET /api/v1/media?ceremonyId=haldi&limit=24`

```json
{
  "items": [
    {
      "id": "65bd00000000000000000001",
      "ceremonyId": "haldi",
      "alt": "Manan and Dhanesha at their Haldi ceremony",
      "caption": null,
      "thumbnail": "https://cdn.example.com/a1/thumb.webp",
      "screen": "https://cdn.example.com/a1/screen.webp",
      "large": "https://cdn.example.com/a1/large.webp",
      "width": 1920,
      "height": 1280
    }
  ],
  "nextCursor": null,
  "galleryVersion": 3
}
```

Omit ceremonyId for All. An unknown ceremony returns 404. An empty ceremony returns 200 with an empty list. Default limit 24, range 1–48. Order by published sortOrder and ID ascending. Fetch one extra row. Sign an opaque cursor containing the last returned rank, ID, filter and galleryVersion. Reject malformed or mismatched cursors with 400. Return 409 GALLERY_CHANGED if the version changed. The client clears old results and restarts at page one.

Only expose the listed public fields. Never include source keys, staging locations, private URLs, upload status, drafts or account data.

## 2. Owner access

| Method | Path | Request → result |
| --- | --- | --- |
| POST | /auth/login | username, password → 200 with username and expiresAt. Set a fresh session cookie. |
| GET | /auth/session | Active cookie → username and expiresAt, otherwise 401 |
| POST | /auth/logout | Revoke current session if present, clear cookie → 204 |
| POST | /auth/recover | username, recoveryCode, newPassword → consume code, reset password and revoke all sessions atomically → 204. Sign in again. |

Use a Secure, HttpOnly, SameSite=Strict host-only cookie with Path=/. Verify expiry and authVersion on each protected call. Require the configured site Origin and JSON for browser mutations with bodies. Reject cross-origin mutations even without a body. Apply shared rate limits to login, recovery and upload authorization. Return generic authentication errors without disclosing whether the account exists.

## 3. Draft editing and previews

| Method | Path | Request → result |
| --- | --- | --- |
| GET | /admin/wedding | revision, galleryVersion, draft, published and publishedAt |
| PATCH | /admin/wedding | revision and changes → updated wedding record |
| GET | /admin/media | Filter by kind, ceremonyId, processingState or published boolean. Return owner records in descending ID order with cursor pagination. |
| GET | /admin/media/{id} | Owner record for one item, including processing progress |
| PATCH | /admin/media/{id} | revision and changes → updated owner record |
| POST | /admin/media/reorder | items array of id, revision and sortOrder → updated IDs and revisions |
| GET | /admin/preview | Render draft homepage data. Optional state=countdown, weddingDay or memories overrides display only. |
| GET | /admin/media/{id}/preview | Ready item → short-lived private variant URLs and expiresAt |

An owner media record includes id, kind, revision, draft, published metadata, processing state and safe error code, deletion status and timestamps. Exclude storage credentials. Use the admin list plus private previews for unpublished galleries. Refresh expired previews through the same authenticated route.

Example wedding edit

```json
{
  "revision": 4,
  "changes": {"intro": "Manan & Dhanesha · February 2027"}
}
```

Allow title, groom, bride, intro, timezone, ceremonies, heroId, filmId, posterId and captionsId. Add, edit, remove and reorder ceremonies by supplying the entire ceremonies array with the current revision. Validate date, time, order, stable IDs and references against the database rules. Media changes allow caption, alt, ceremonyId and sortOrder where applicable. Reorder 1–500 distinct photos atomically. Preserve global order across filtered views. All these edits affect drafts only.

## 4. Direct uploads

One upload per file. The dashboard runs at most two concurrent processing calls. Use the same client-generated uploadId for retries of one file. The API never accepts the media bytes.

| Method | Path | Request → result |
| --- | --- | --- |
| POST | /admin/uploads | Upload intent → 201 with mediaId, uploadId, state and transfer instructions. Identical retry returns 200 and current state. |
| POST | /admin/uploads/{uploadId}/parts | partNumbers array → signed PUT URLs with part numbers and expiry for a multipart film |
| POST | /admin/uploads/{uploadId}/complete | Single upload versionId or ordered parts array of partNumber and etag → verified pending owner media record |
| POST | /admin/media/{id}/process | Current revision → process one verified file within this invocation and return updated owner record |
| DELETE | /admin/uploads/{uploadId} | Abort unfinished multipart transfer or discard unfinished staging data → 204 |

Example upload intent

```json
{
  "uploadId": "8b13ba6b-0d4b-44e1-b638-260f5b862234",
  "kind": "photo",
  "ceremonyId": "haldi",
  "contentType": "image/jpeg",
  "bytes": 5242880,
  "sha256": "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa"
}
```

- Accept photo, portrait, poster, film or captions. Require ceremonyId only for photo. Publish configured accepted types and per-kind byte limits in the owner wedding response under uploadPolicy. Final limits depend on runtime measurements.
- For a single transfer return transfer with mode=post, url, fields and expiresAt. Submit fields and file to S3. Expose x-amz-version-id and ETag through S3 CORS. For multipart return mode=multipart, partSize and partCount. Upload numbered parts directly, then submit their ETags. The server owns the S3 key and multipart ID.
- Reissuing an identical pending intent refreshes expired authorization. A changed intent with the same ID returns 409 UPLOAD_CONFLICT. Persist intentHash over canonical kind, ceremonyId, contentType, bytes and the client SHA-256 file digest (64 lowercase hex characters). Use this for retry comparison only.
- Completion checks the owner, actual object, length and format. Pin the version and preserve a durable original before clearing staging. Duplicate completion returns current state without overwriting an accepted version. Reject a different version. Cancellation after acceptance requires the permanent deletion flow.
- Processing moves pending or failed → processing → ready or failed. A live lease returns 202 with the media ID and Retry-After. Poll the owner media endpoint. After a timeout, inspect state before retrying. Reclaim expired leases. A repeated process call for a ready file returns its current record. Never depend on work continuing after the HTTP response.

## 5. Publication and removal

| Method | Path | Request → result |
| --- | --- | --- |
| POST | /admin/publish | Explicit draft selection → committed publication summary |
| POST | /admin/media/{id}/withdraw | weddingRevision and revision → publication summary. Keep the private draft. |
| POST | /admin/media/{id}/delete | weddingRevision, revision and confirm=true → 202 with id and status=deleting. Requires explicit confirmation. |

Example publishing only a photo while leaving homepage edits private

```json
{
  "weddingRevision": 5,
  "includeWedding": false,
  "media": [{"id": "65bd00000000000000000001", "revision": 3}]
}
```

Example success

```json
{
  "weddingRevision": 6,
  "galleryVersion": 4,
  "publishedAt": "2027-02-19T07:00:00Z",
  "media": [{"id": "65bd00000000000000000001", "revision": 4}]
}
```

Require a wedding selection or at least one media item. First publication must include the wedding. For a new film, save draft film references first, then include the wedding and all required new assets together. Preview other wedding edits before committing the full snapshot. Reject missing, unready or incompatible dependencies. Publish only the resulting valid set.

Prepare versioned copies before the database transaction. Check all expected revisions and commit references, snapshots and cleanup records together. Never perform S3 requests inside the transaction. On failure preserve the previous public version. Increment galleryVersion only for gallery changes. After a lost response reload current revisions before submitting again.

Withdrawal clears public references immediately. Deletion also detaches draft references and queues permanent removal. Poll the owner record until deletion completes and returns 404. Previously cached copies may persist.

### Maintenance

| Method | Path | Result |
| --- | --- | --- |
| GET | /internal/cleanup | Counts of completed, deferred and failed operations |

Use a scheduled Vercel invocation with a dedicated bearer secret. Reject owner cookies as authorization. Process a bounded batch of queued removals and abandoned copies, retry invalidations safely and return counts for completed, deferred and failed work. Disable caching.

## 6. Errors

```json
{
  "error": {
    "code": "REVISION_CONFLICT",
    "message": "This draft changed. Reload it before saving again.",
    "requestId": "req_7c21",
    "currentRevision": 6
  }
}
```

| Status | Codes | Client action |
| --- | --- | --- |
| 400 | INVALID_REQUEST, INVALID_CURSOR | Fix syntax or reset pagination |
| 401 / 403 | UNAUTHENTICATED, FORBIDDEN | Sign in or stop the operation |
| 404 | NOT_FOUND, WEDDING_UNPUBLISHED | Hide missing content |
| 409 | REVISION_CONFLICT, GALLERY_CHANGED, UPLOAD_CONFLICT, INVALID_STATE | Refresh state before retrying |
| 413 / 415 | FILE_TOO_LARGE, UNSUPPORTED_TYPE | Select a supported file |
| 422 | VALIDATION_FAILED, INVALID_REFERENCE | Show field errors from error.fields keyed by field path |
| 429 | RATE_LIMITED | Wait for Retry-After |
| 500 / 503 | INTERNAL_ERROR, SERVICE_UNAVAILABLE | Keep the request ID and verify mutation state before retry |

## 7. Contract tests for implementation

- Verify public responses before publication, with missing optional media and after withdrawing a ceremony’s last photo. Assert private fields never appear.
- Reject unauthenticated owner calls, invalid origins, expired sessions, reused recovery codes and incorrect maintenance credentials.
- Page through 500 photos with equal ranks. Expect 21 pages at limit 24. Reorder and publish during pagination to trigger GALLERY_CHANGED.
- Replay upload creation and completion, retry a failed photo, interrupt multipart upload and exercise an expired processing lease.
- Submit concurrent edits with the same revision. Exactly one succeeds. Publish a photo while an unrelated wedding edit remains private.
- Fail a film replacement and verify the previous film still plays. Retry cleanup after a simulated CDN failure.
