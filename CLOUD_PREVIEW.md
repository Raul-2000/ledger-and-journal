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
7. On trusted browsers, a project-scoped refresh token restores the signed-in session after reload or reopening. Sign out clears the browser session, device chat key, displayed data, and in-memory media. No login password is saved. The static GitHub Pages client uses browser storage, not HttpOnly server cookies. Browser data deletion, disabled storage, revocation, or an expired server session can require a new login.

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

## Direct chat 3.2

New direct messages use automatic P-256 ECDH and HKDF-SHA-256 to derive an AES-256-GCM conversation key. Sign in to the updated application on both accounts once; no conversation key entry is needed for new direct messages. An account's private identity key is wrapped with AES-GCM and a PBKDF2-SHA-256 key derived from the login password (600,000 iterations); only the wrapped bundle is uploaded, and its owner alone can retrieve it through row-level security. Accepted contacts can retrieve only its public key. Unwrapped keys remain in browser memory. If the password changes, the original password is needed for local chat recovery; do not reset or delete the key bundle. Legacy messages retain their original manually shared keys, and ledger chat is unchanged. Active threads poll every four seconds. The Sent label confirms database acceptance, not recipient read receipts.

This is a convenience-oriented, server-directory-trusting cryptographic preview, not an independently audited Signal protocol. The login service receives the password over TLS; an operator with access to that password and the wrapped key could decrypt it. There is no public-key identity verification, forward secrecy or automatic key rotation. Weak passwords can expose wrapped keys to guessing. The server still sees metadata. Existing messages and financial data are preserved. Use test data until production security review.

## Appearance 3.5

Account Settings now includes Appearance (system, light, dark; plain, illustrated landscapes, or a personal photo). Preferences and birth date are owner-only under row-level security. Optional profile photo, designation, bio, location, pronouns and website are visible to accepted contacts, not to username search. Images are resized and encoded as JPEG in the browser; no external image provider is contacted. The header no longer displays ledger period or revision details, and routine message-sent notices are hidden. The active ledger retains its save feedback and error notices. Viewing a contact profile does not acquire the database request lock. Offline storage is unchanged. Existing production security limitations remain.

## Privacy and chat controls 3.6

The Settings > Privacy page controls the full profile card and individual optional fields (avatar, bio, designation, location, website, pronouns and date of birth). Audiences are Only me, Contacts, Selected contacts (current accepted contacts), and Everyone (authenticated users). The master profile scope limits all field scopes. Defaults are contacts for profile and optional fields and Only me for DOB. Username/display name remain visible to contacts and discoverable username searches; email, appearance preferences and raw profile records are owner-only. Server-side RPCs return only permitted profile fields. Privacy changes do not erase copies already seen or downloaded.

Both direct and ledger chat support Delete for me (server-side per-participant hiding), sender-only Delete for everyone (deletes the message row), and Clear history (all messages in the selected chat, for the requesting participant only). Delete chat also hides the direct conversation from the list, preserving the contact; new visible messages or manually reopening the conversation restores it. Shared ledger access is independent of message deletion. Encrypted attachment objects for globally deleted messages become inaccessible but may remain in storage until cleanup; downloaded copies and backups are not erased. No existing chat was deleted by this migration.

## Social feed 4.0

Posts displays published updates from accepted contacts and the account itself, newest first, with pagination. Me displays the account profile and its own timeline, including unpublished drafts. A shared composer supports captions, text-only posts, one image/video/document per post, and Contacts or Only me audiences. Posts are limited to 4,000 caption characters, 20 MiB per attachment, 200 posts per account and 100 MiB of declared attachment sizes per account. The quota is an initial application limit, not a complete anti-abuse or global storage quota system. Media is stored in the private post-media bucket; published media can be previewed or downloaded using authenticated requests. Videos use browser-supported MP4/WebM codecs. Owners can edit captions/audience or delete posts; likes and comments respect post visibility, with deletion for comment authors and post owners. Encrypted direct messages can contain a reference to a post, but the recipient must already belong to its original audience. Deleting a post or restricting its audience makes the reference unavailable; previously downloaded copies cannot be recalled. Drafts remain private if media upload or publication fails; retry publication or delete the draft. Actual file bytes are not end-to-end encrypted. Browser tests use synthetic API responses and do not establish live storage integration. The prominent preview notices have been removed by request, with security limitations retained in Settings > Privacy. The app has not received independent production security certification. The original offline edition is unchanged.

## Interface and account recovery 4.1

The sign-in, registration and password-recovery pages now use a responsive split layout, native system font stack, visible form labels and password visibility toggles. Both online and offline editions use the same typography rules; offline logic and CSP remain intact. Password reset requests use a dedicated email form and the canonical cloud URL. Empty successful auth responses are handled, and recovery accepts the implicit access-token fragment or a recovery token_hash verified by Supabase. Other callback formats fail safely with instructions to request a fresh email. The new password must be confirmed, and reset sessions are cleared after updating. Actual email delivery depends on Supabase Auth/SMTP configuration; synthetic browser checks do not establish inbox delivery. Existing chat private keys remain password-wrapped; if a password was reset, the original password may still be required for older encrypted messages.

Post images and videos load automatically near the viewport, using at most two background media loads and revocable object URLs. Videos do not autoplay. Downloads are in the contextual post menu; original audience permissions still apply. The global busy-warning banner is removed; duplicate actions during an active foreground request are ignored, while one context-matched foreground action may wait for an active background ledger refresh. Genuine foreground errors and unsaved ledger warnings remain. Existing records are unchanged.

### Remembered sessions and phone navigation

Refresh tokens are rotated through Supabase Auth, with Web Locks coordinating refreshes across supported tabs. A nonextractable ECDH private CryptoKey is kept in IndexedDB for the current browser session; it is not a stored password. If the browser cannot retain the key, unlock chat using the original account password. Sign out removes the session and its key; legacy manually encrypted direct messages still require the original conversation key and are not rendered in the automatic chat. Use only a trusted device and origin; browser storage cannot protect against malicious same-origin JavaScript. Post previews remain in the page when navigating away and back; metadata is rechecked on return, and a 48 MiB in-memory media cache avoids unnecessary attachment downloads while preserving permission checks for newly rendered previews and downloads. Media is not persisted to disk by the app. Phones have five fixed bottom destinations, a More menu, and a single conversation view with a back control. Existing server-side access rules and the offline edition are unchanged.
