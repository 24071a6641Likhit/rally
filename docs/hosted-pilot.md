# Hosted Rally pilot

The single Node 24 web service serves the existing frontend and API on one HTTPS origin. Use a free Render service in Singapore, manual deploys, build `npm ci --include=dev && npm run build`, start `npm start`, health check `/healthz`. Render provides the external URL and listening port. Keep the database and uploads outside the instance.

## Provision a separate demo

1. Use an empty Supabase Free project. Apply the migrations in `supabase/migrations` in order. Generate a 40-byte random token encoded as hex. Set only its lowercase SHA-256 hex digest (hash the encoded text) in `rally_private.campus.credential_hash` via the database administrator. Leave the private schema outside exposed schemas.
2. Supply `RALLY_SUPABASE_URL`, `RALLY_SUPABASE_KEY` (publishable key) and `RALLY_SERVER_KEY` (original random token) to the provisioning process and Render environment. Never use a client-side Vite variable for server secrets. A new project starts locked. Rotate the token by updating its digest and service secret together.
3. Run `node server/provision-pilot.mjs --new-demo` locally once. This creates fictional users, fresh passwords in a private file under the operator's home directory, and the sample calendar. Real time applies in India. The January 2027 examples age normally. Create new events for later demos. Never reset a running pilot to replay sample events.
4. Set `RALLY_MAIL_MODE=in-app` for assigned accounts and inbox notifications only. For real email, first test a verified sender, set `RALLY_BREVO_KEY` and `RALLY_MAIL_FROM` (plain address), then remove the in-app flag and redeploy. Verify signup, recovery, team invites and alert delivery with controlled addresses before opening registration. Fictional identities have no verified mailbox.
5. Run the tests, deploy a reviewed commit, check health, sign in with separate accounts, save a bookmark and a resource, and verify both after another deployment. Roll back to a compatible release if needed. Never switch to local disk to work around a provider outage.

## Persistence and operational limits

Postgres stores one JSONB record per application row plus a campus revision and sequence counters. A private database function validates the server credential and commits a batch only against its expected revision. Each server reconstructs the small relational working set in memory on startup. SQLite runs the same domain checks, constraints and triggers as the local app. Requests read the last committed view. Writes queue on one process and are acknowledged after persistence. Conflicting writers reload and return a retryable conflict. Recheck state after a network timeout because a remote commit may have succeeded.

Uploads are private objects, including PDF resources, PDF application answers, PDF or PowerPoint submissions and supported images. The API checks access on download. Limits are 2 MB per attachment, 12 MB per JSON request and 850 MB of tracked files. Use external links for videos. Removed files and interrupted saves may leave objects. Audit references and back up before any cleanup.

Set `rally_private.campus.wake_origin` to the service's HTTPS Render origin without a trailing slash. Supabase Cron checks every minute for recently due announcements, alerts, seat decisions or invitation expirations. Only then does it request the health endpoint to wake the service. The scheduler runs on startup and every 15 seconds while awake. After the four-minute retry window, overdue work waits for the next startup. Set the origin to NULL before retiring the service.

Free projects can pause or reach quotas. Monitor both dashboards. Keep this pilot to fictional data until backup and restore drills, file scanning, retention, dependable scheduling and representative load tests are complete. Scale by moving queries and transactions to native Postgres tables and using a dedicated worker. A schema change requires a matching records migration before redeploying.
