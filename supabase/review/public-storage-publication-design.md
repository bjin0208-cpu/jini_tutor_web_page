# Public Storage publication: review proposal

Do not execute or deploy. Existing homepage, DB, policies and assets remain unchanged. Supersedes private-only image delivery in 003 and jt-published-image.

## Isolation and access

Drafts and uploaded original/optimized images remain in a new private bucket. Only verified administrators can read/upload, scoped to owner and page. Audit every existing Storage policy for broad OR permissions and test anonymous and ordinary users, including signed URL issuance. Never put a draft in an existing public bucket. The proposed public bucket serves immutable published objects through its public URL and CDN. Browsers cannot write or list it; a trusted publication service performs writes after checking auth.getUser() and admin_users. Existing policies remain unchanged. The service credential is confined to the server. A previously public URL and copies in caches cannot be made secret again.

## Publication protocol and failure recovery

On explicit publish, validate caller, page, expected version, every asset's ownership, MIME and digest; freeze a specific draft revision. Record a durable, administrator-readable publication job before copying. Use unique immutable paths with full verified content hashes; look up an already published object by hash and actual content before reuse. Prevent concurrent attempts from claiming or deleting another job's object; retries are idempotent. Never rely on URL secrecy.

Copy only assets in the approved frozen revision, recording each destination and whether this job created it. After every object is confirmed, transactionally compare the expected page version, append an immutable version and update the public document with its public URLs. If copy or commit fails, leave the published document unchanged, record the job and errors, and offer retry. Failed copies may already be publicly accessible after publish was clicked; do not claim atomic secrecy. Any cleanup is a separately authorized, reviewed operation using Storage API (never delete storage.objects directly), only after verifying no current or historical version, other job, or shared object references it. Do not automatically delete original, prior-version or existing assets. Track interrupted jobs and reconcile after restart. Publish and restore use the same checks; restore creates a new version referring to retained assets. Define retention, audit log, conflicts, locks, idempotency, hash collision handling and abandoned upload quotas before implementation.

The previous SECURITY DEFINER function accepts arbitrary content from an administrator and cannot safely enforce the new verified copy/job protocol. Replace it with a narrowly authorized transaction callable only by a trusted service after full validation, with database checks and conflict handling; clients must not have direct writes to published content, versions or job state. A narrowly scoped server operation will need detailed security review, rate limits, CSRF/auth handling, URL normalization and live role testing before deployment. No new policy grants direct public write/list access. Public bucket visibility only permits file download by URL.

## Optimization and usage

Browser-side encoding provides original and optimized previews with byte counts and dimensions, preserving aspect ratio, color, transparency and visual quality. Do not upscale or flatten alpha; use original on unsupported formats/animation, encoding failure, greater result size, or user preference. Upload selected variant plus original as needed for restoration. Confirm actual browser color profiles and transparency with user-supplied artwork. Hash-based reuse is performed after comparing actual bytes; avoid untrusted client hashes as proof. Keep originals and historical assets unless separately approved cleanup.

Admin-only usage view should show private/public bucket bytes, object counts, shared and version-retained assets, and failed-job candidates; query a server-side admin-authorized aggregate and label it as Storage object bytes, not the billing invoice. Organization quota and billing period totals may differ; link to Supabase organization Usage. Pagination and large datasets must be handled; never expose private object paths or metadata publicly.

## Required verification

No actual Storage, database or authentication verification has been done for this new design. Before approval for deployment: isolated tests of admin/member/anonymous access; broad pre-existing policy audit; concurrent publication and stale-version tests; failure and crash at each copy/commit boundary; reference-safe cleanup simulation; valid restore; current site unchanged on failure; alpha/color/format and responsive visual checks; public URL CDN/caching and usage tests. Full database and all Storage objects need backup and an isolated restore test first.
