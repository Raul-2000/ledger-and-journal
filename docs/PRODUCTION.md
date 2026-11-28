# Production operations and release gate

Status: hosted preview, production hardening in progress (2026-11-28). Do not market the project as independently audited, certified accounting software, or a fully secure messaging service.

## Deployed controls

- Database row-level security on all application tables; application data is not anonymous-accessible. All three media buckets are private.
- Account and ledger ownership checks, scoped column permissions, revision checks, server-side record validation and per-participant message access.
- Gemini server-only secret, authenticated endpoint and atomic request quota (10/account/day, 100/site/day, 5/site/minute).
- Per-account daily insert quotas below; UTC day boundaries. Failed transactions roll back counters. Deleting a successfully created item does not refund the counter.
- New indexes on hidden chat peer and ledger audit actor foreign keys.
- Versioned migrations recovered directly from the applied schema migration history. No production data, auth credentials or uploaded files were exported.
- Automated repository credential-pattern checks and browser tests on pull requests and main pushes.

| Activity | New items/account/UTC day |
| --- | ---: |
| Ledgers | 20 |
| Contact requests | 30 |
| Direct messages | 300 |
| Ledger messages | 300 |
| Post drafts | 30 |
| Comments | 100 |
| Ledger invites | 30 |
| Ledger access requests | 30 |

Existing per-account post count/declared attachment-size limits remain. These are initial abuse controls, not comprehensive DDoS, storage or signup protection. Review counters and tune limits based on legitimate usage. Retain necessary aggregate operational statistics; prune old private quota rows from inactive accounts periodically using an administrator-only maintenance process after review.

## Database deployment

`supabase/migrations/` contains the original 19 applied migration versions in chronological order. Do not rerun them manually on the current database. For a fresh development or staging instance, use a compatible Supabase CLI and local Supabase stack, initialize local configuration, review migration history and apply the migrations to the empty instance. Run the SQL test below. Verify schema, privileges, functions, storage policies, Auth settings, and all UI workflows before connecting production. Migration replay has not yet been validated in a fresh instance.

Configure a new project independently: exact canonical site/redirect URLs, verified email, SMTP, password requirements, rate limits, CAPTCHA integrated into the frontend before enabling it, storage limits, edge function secrets, and the Gemini proxy's allowed origin. Do not duplicate production secrets into staging.

## Backup and recovery (administrator)

The Free plan does not provide downloadable managed daily backups. Source migrations and users' encrypted JSON ledger backups are not complete database backups.

1. Use a trusted administrator machine or privately operated backup host with full-disk encryption. Obtain the database connection information from Supabase's **Connect** dialog. Never paste database credentials into GitHub, issue reports or chat.
2. Follow the official [CLI backup and restore guide](https://supabase.com/docs/guides/platform/migrating-within-supabase/backup-restore) for roles, schema and data. Check `supabase db dump --help` for the installed CLI's supported connection flags. Preserve migration history separately when applicable.
3. Copy actual objects from the private direct-attachments, ledger-attachments and post-media buckets using an administrator-only storage export procedure. A database dump contains metadata, not file bytes. For consistent recovery, coordinate database and object export during a controlled maintenance window or document the snapshot mismatch risk.
4. Encrypt exports before transferring to a second private, access-controlled location. Store encryption keys separately and retain checksums and dates. Keep backups out of this repository, GitHub Pages, workflow artifacts and public buckets.
5. Start with weekly full exports and before material schema changes; choose frequency according to acceptable data loss, storage and egress quotas. Use a private scheduler only after a complete backup has been successfully produced and verified. Maintain a retention policy approved by the operator. No backup job or destination is configured by this commit.
6. Restore into an isolated staging project, never directly into live production for a test. Verify account recovery, ledger content, permissions, storage downloads, ciphertext/key availability, and API configuration. Record the restore time and any data loss. Document a rollback/cutover plan.

Reference: [Supabase database backups](https://supabase.com/docs/guides/platform/backups).

## Live release acceptance

Run `node tests/repository-safety.cjs`, `node tests/learn.cjs`, `node tests/auth-layout.cjs`, and both variants of `node tests/cloud-smoke.cjs`. Run [production-access.sql](../supabase/tests/production-access.sql) against staging using an administrator connection. It creates synthetic fixtures in a transaction and rolls back. The database test passed against the live schema on 2026-11-28. It does not perform real auth or storage network requests.

Use two deliberately created verified test accounts and a third unrelated account on separate browser profiles:

- Actual signup/verification, login, recovery email and password reset. Check remembered sessions and cross-tab logout.
- Owner, viewer, editor, invitation approval and revocation; concurrent conflicting edits; failed network save and recovery from encrypted export.
- Accepted-contact messaging in both directions, decryption on refresh, attachment upload/download, deletion and contact removal. Test private, contacts and everyone posts and their media; verify denied access as unrelated account.
- Gemini prompt and a genuine response; reject anonymous requests and verify quota errors without exhausting live allowance. Never send real financial data.
- Mobile Chrome/Safari and desktop browsers, dark and light theme, custom wallpaper, keyboard navigation and accessibility. Use only fictional test data.
- Storage object lifecycle, orphan cleanup procedure, account/data deletion and private privacy-request channel. Avoid deleting real users during testing.

## Operator launch checklist

- [ ] Complete a successful encrypted database **and** storage backup and a documented staging restore.
- [ ] Replay all migrations on a fresh compatible staging project.
- [ ] Complete genuine multi-account browser, email and storage tests.
- [ ] Verify Auth email confirmation, SMTP, rate limits, password settings and CAPTCHA; MFA for administrator accounts. Supabase leaked-password protection is not included in Free plan; evaluate the paid option or other reviewed protection without weakening existing authentication.
- [ ] Review Google API quota, project spend settings and free-tier data use. No billing change is authorized by this work.
- [ ] Review public preview privacy/acceptable-use notice; finalize operator identity, private contact channel, retention/deletion process, jurisdiction-specific privacy and terms requirements with appropriate review.
- [ ] Configure alert recipients, storage/egress/database usage thresholds and incident monitoring. Review logs without collecting prompts, secrets or private records.
- [ ] Conduct an independent security review and address findings, including key-directory trust, local session storage, XSS exposure and non-E2EE ledger/post data.
- [ ] Decide service availability, recovery targets, support policy and scaling budget. Free hosting has availability and quota limitations.

If an incident occurs, contain access, preserve private logs, revoke affected sessions/credentials, rotate leaked keys and assess affected records. Do not rotate chat identity keys or delete data blindly; encrypted history may become inaccessible. Test the fix in staging and communicate verified impact to affected users.

References: [Supabase production checklist](https://supabase.com/docs/guides/deployment/going-into-prod), [security checklist](https://supabase.com/docs/guides/security/production-checklist), [Gemini API terms](https://ai.google.dev/gemini-api/terms).
