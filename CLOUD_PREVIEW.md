# Ledger & Journal — cloud preview

**Do not use real financial records until production security review and live multi-account testing are complete.**

- Offline edition: `index.html` (unchanged).
- Cloud preview: `cloud.html`.
- Supabase project: `dwclnbxglwtmzxvllboq` (Mumbai, free plan).
- Run the preview checks: `node tests/cloud-smoke.cjs` (Google Chrome required).

## Cloud workflow

1. Register or sign in with a verified email.
2. Create or open a named ledger. Existing JSON and encrypted backups can be restored from the existing Backup & restore panel.
3. Add payments and dated notes, then explicitly click **Save changes to cloud**. A server-enforced revision check rejects stale updates. Changes not saved to cloud are not persisted.
4. As an owner, generate a seven-day invitation link. The recipient signs in, requests viewer or editor access, and the owner approves after verifying their account ID. Revoke membership and links from the access panel.
5. In a shared ledger, the owner and members can exchange messages. Use a new random 256-bit conversation key for each pair; exchange it securely outside this application. Enter the same 64-character hexadecimal key to decrypt messages. Do not send the key via this app. Save it securely; it cannot be recovered.
6. Message and file content is encrypted with Web Crypto AES-GCM; metadata such as sender, recipient, ledger ID, message time, and ciphertext length remains visible to the server. Attachments are encrypted before upload, stored in a private bucket, and decrypted on download. Files are not automatically opened.
7. Sign out to clear displayed data and in-memory session credentials. The session is not saved in localStorage, sessionStorage, or cookies.

## Deployment configuration still required

In Supabase Dashboard > Authentication > URL Configuration, set Site URL and add the exact redirect URL:
https://raul-2000.github.io/ledger-and-journal/cloud.html

Configure custom SMTP for production email confirmations and password recovery. Keep confirmation enabled. The built-in SMTP service is restricted and is not intended for public registration. Test actual confirmation and recovery links with separate test accounts. No authentication settings have been changed by the repository deployment.

## Security scope and limits

Database row-level security denies anonymous access, prevents cross-account reads and self-promotion, and enforces owner approval. A public publishable key is intentional; service-role/secret keys must never be committed. Database-side record validation and revision checks run independently of the UI. Browser CI uses synthetic API responses, not real user accounts.

Messages and attachments use a manually exchanged shared key, not a Signal-style identity/key-distribution protocol or forward-secret ratchet. The database can read financial ledger snapshots; they are not end-to-end encrypted. Authorized recipients can copy information, and browser DevTools can inspect data already decrypted in their own browser. Revoking access does not recall prior copies or already-received messages. A compromised browser or malicious future code update can expose plaintext or keys.

Before a production release, complete real two-account integration tests (including actual storage and auth email), security review, MFA enforcement, stronger session architecture if required, abuse/quota controls, account recovery testing, monitoring, and a reviewed key distribution/rotation scheme. No billing upgrade is required for this preview. Free-tier limits apply.
