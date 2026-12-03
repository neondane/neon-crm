# Rollback: booking amount on Neon CRM alerts (2026-12-03)

Adds the booked/estimate total to partner-referral booking texts, web push, and CRM desktop pop-ups (and to quiet-hours digests when every held booking has a known amount). Completed-job alerts use the same title format. Recipients, schedule, and quiet hours are unchanged.

## Backup (pre-change copies)

`/workspace/neon-portal-work/neon-api/backups/booking-amount-2026-12-03/`

- `_smopp.js`
- `_push.js`
- `smartmovingWebhook.js`
- `reconcileSmartMoving.js`
- `smopp-money.test.mjs` (tests only)

## Restore

From the neon-crm repo root:

```bash
cp /workspace/neon-portal-work/neon-api/backups/booking-amount-2026-12-03/_smopp.js neon-api/functions/_smopp.js
cp /workspace/neon-portal-work/neon-api/backups/booking-amount-2026-12-03/_push.js neon-api/functions/_push.js
cp /workspace/neon-portal-work/neon-api/backups/booking-amount-2026-12-03/smartmovingWebhook.js neon-api/functions/api/smartmovingWebhook.js
cp /workspace/neon-portal-work/neon-api/backups/booking-amount-2026-12-03/reconcileSmartMoving.js neon-api/functions/api/reconcileSmartMoving.js
```

Then redeploy the Cloudflare Pages project `neon-api` (root_dir `neon-api`) by pushing to `main` of `neondane/neon-crm`, which is how this project auto-deploys. Do not `wrangler pages deploy` from the repo root; that would upload the wrong functions folder. Do not push the local unpushed portal redesign commits (ec1ce8a, 7a5d02c) as part of a rollback.

If this change was committed, revert that commit instead of copying files, then let GitHub redeploy `neon-api`.

Current production (before this change): Pages deployment `832e8130-4dec-4b26-a84a-241b24c2d669` from commit `0ba1feb` (2026-11-20 1:24 PM PT). Roll back to that deployment in the Cloudflare dashboard if a revert-and-push is not practical.

## What this does not change

- No database migration
- No recipient or preference changes
- Already-sent notifications keep their old titles (no amount)
