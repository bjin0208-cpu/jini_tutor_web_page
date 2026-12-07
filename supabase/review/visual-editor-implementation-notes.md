# Visual editor: review and verification notes

**Superseded:** the private-image delivery approach below is retained as historical review material. See `public-storage-publication-design.md` for the approved direction. Neither the old SQL nor old image endpoint is suitable for deployment.

The SQL and Edge Function in this directory are review artifacts. Do not execute or deploy without separate approval, a verified full backup, and real Supabase role tests. Existing site content, Storage policies and authentication remain untouched.

## Publication and image serving

The admin-only SQL transaction checks `admin_users`, validates temporary/private URL references, verifies indexed private assets owned by the caller, detects stale versions, and atomically creates a version and updates the published page. A future restore must publish old content as a new version, with asset ownership handled explicitly. Direct client writes to published pages and history are denied. The image endpoint checks the current published content before using the server-only service role to read the private image. Never expose that role key to a browser. Responses use `no-store`; disabling caching reduces stale-image exposure after unpublishing but increases function invocations and bandwidth. A concurrent unpublish can race with an in-flight request; bytes already delivered cannot be revoked. Review this tradeoff before use.

Existing permissive Storage policies can combine with new policies using OR. Audit every policy and test real anonymous, ordinary user and admin accounts before relying on private access. Test the endpoint, including unpublished assets, malformed input, republishing, restoration, content type, and anonymous direct bucket access. Add limits for document size/depth and image upload bytes, and rate limiting/abuse controls before exposure.

## Image optimization design

Browser-side preview should preserve the original selected file until final acceptance. Generate an aspect-preserving WebP or PNG candidate with transparency maintained and a maximum display resolution appropriate to the placement; do not upscale. Show original and candidate dimensions, byte size and preview. Use the original if encoding fails, the result is larger, transparency/animation is unsupported, or the administrator prefers it. Never flatten an alpha channel onto a background. Do not delete existing or original files. Upload to a unique private object path; create an asset index only after upload succeeds. A failed upload leaves existing published content unchanged. Exact thresholds and supported formats require visual testing with the site's supplied artwork.

## Backup limitations

Database exports do not include Storage object bytes. Back up DB roles, schema, data, all bucket objects, and relevant Dashboard/Auth settings separately. Verify object paths, byte sizes and hashes; test restoration in an isolated Supabase environment, including accounts, policies and image delivery. A read-only public API snapshot is not a full backup. Keep backups and credentials outside Git.
