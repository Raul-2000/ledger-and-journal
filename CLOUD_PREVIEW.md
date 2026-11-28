# Ledger & Journal — cloud preview

**Do not use real financial records until production security review and live multi-account testing are complete.**

- Offline edition: `index.html` (unchanged).
- Cloud preview: `cloud.html`.
- Supabase project: `dwclnbxglwtmzxvllboq` (Mumbai, free plan).
- Run the preview checks: `node tests/cloud-smoke.cjs` (Google Chrome required).

## Cloud workflow

1. Register or sign in with a verified email.
2. Create or open a named ledger. Existing JSON and encrypted backups can be restored from the existing Backup & restore panel.
3. Add payments and dated notes, then completed edits automatically sync to the cloud after a short debounce. A server-enforced revision check rejects stale updates. Check the sync indicator; failed or conflicting saves stay in memory until retried or exported. Offline edition never uploads records.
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

## Workspace v3

The cloud edition now has Overview, My ledgers, Shared with me, Messages, People & contacts, Notifications and Account Settings screens. Ledger pages are Summary, Payments, Journal, Reports & backups, Sharing & access and Ledger chat. To use direct chat, both users create profiles, enable username discovery as desired, and accept a contact request. Each conversation uses a separately exchanged random key; direct-message content and attachments use client-side AES-GCM. Conversation keys stay in memory. Ledger invitations can be sent inside an encrypted message and still require owner approval. No public email directory exists. Removing a contact prevents new direct messages but does not erase received messages. The messages page refreshes the active thread periodically. Pending request notifications are not push notifications. Existing ledger records and the offline edition are preserved. Live multi-user and actual storage integration tests, stronger abuse controls, MFA and independent security review remain required before production use.

## Workspace 3.1

The brand returns to Overview without reloading or losing the active ledger. New profile inputs have neutral placeholders and are populated only from the signed-in user's own profile. Username lookup accepts a case-insensitive prefix of at least three characters (up to 20 results, exact matches first), honors discovery opt-outs for other accounts, and labels your own matching account. Completed payment/note additions, edits, deletions and imports automatically save through a debounced revision-checked update. Save now remains available for recovery; network failures and conflicts never silently overwrite remote revisions. Unfinished form drafts are not committed. A connection failure does not persist cloud data locally. The existing offline file is unchanged.
