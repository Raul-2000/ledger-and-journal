# Ledger & Journal

**Manage payments, document daily work, collaborate on shared ledgers, and stay connected — from your browser.**

Ledger & Journal is a lightweight financial record-keeping and collaboration application for individuals, project teams, households, and small groups. It combines a payment register and dated journal with cloud accounts, shared workspaces, private messaging, and a social feed.

## Open the application

| Edition | Live website | Best for |
| --- | --- | --- |
| **Cloud edition** | **[Launch Ledger & Journal](https://raul-2000.github.io/ledger-and-journal/cloud.html)** | Multiple ledgers, cloud synchronization, sharing, messaging, and posts |
| **Offline edition** | **[Open the offline register](https://raul-2000.github.io/ledger-and-journal/)** | Local payment records and journals without an account |

**[Learning centre & AI](https://raul-2000.github.io/ledger-and-journal/learn.html)** — free educational articles and Gemini AI (sign-in required for AI).

No installation is required. Open either edition in a modern desktop or mobile browser. The cloud edition is an actively developed preview; use sample data until independent security review and live multi-account validation are complete.

## What you can do

### Payment records and journal

- Add, edit, delete, search, sort, and filter payments.
- Record amounts in Indian rupees (INR), payees, payment methods, dates, transaction references, notebook pages, and notes.
- Review monthly statements, payment classifications, payee totals, and notebook reconciliation.
- Keep a dated journal for agreements, work progress, reminders, payment confirmations, and follow-ups.
- Export CSV for spreadsheet use, full PDF or PNG reports, and printable statements.
- Download and restore ordinary or password-encrypted JSON backups.

### Cloud workspaces and collaboration

- Create multiple named ledgers in a verified account.
- Automatically save completed changes to the cloud and access saved records on other devices.
- Share a live ledger with an accepted contact, or generate an expiring invitation link.
- Grant view-only or editing access, review access requests, and revoke permissions.
- Track recent ledger activity. Revision checks help prevent silent overwrites when collaborators edit concurrently.

### Contacts and messaging

- Create a unique username, choose a display name, and optionally allow username discovery.
- Search for people, send contact requests, accept requests, and manage contacts.
- Send direct messages and supported image or PDF attachments to accepted contacts. New direct conversations use automatic client-side encryption; no manually exchanged conversation key is required.
- Share a ledger or post directly in a conversation.
- Delete your own view of a message, delete messages you sent for everyone, clear your chat history, or hide a conversation.

### Posts and personal profiles

- Publish text, photos, supported videos, or documents.
- Select an audience: **Contacts**, **Everyone (signed-in users)**, or **Only me**.
- View, like, comment on, and share posts within their original audience restrictions.
- Edit your posts, manage drafts, and maintain a personal timeline in **Me**.
- Customize profile information, per-field privacy, light/dark appearance, and backgrounds.

### Interface

- Desktop sidebar and compact mobile bottom navigation.
- Separate pages for ledgers, shared workspaces, posts, messages, contacts, notifications, and settings.
- Remembered sign-in sessions on supported trusted browsers.
- In-session post media caching to reduce repeat downloads.

### Financial learning centre and AI

- Read eight original, source-linked guides on budgeting, savings, emergency funds, borrowing, investing, money habits and fraud awareness.
- Search and filter by topic; follow readings from SEBI, RBI, Morgan Housel, Berkshire Hathaway and Vanguard.
- Signed-in users can ask general financial education questions with Google Gemini on desktop and mobile. Requests go through an authenticated Supabase Edge Function, not a browser model.
- The administrator configures `GEMINI_API_KEY` in Supabase Edge Function Secrets. Never commit it to GitHub. The model defaults to `gemini-3.5-flash-lite`; optionally set `GEMINI_MODEL` to a supported text model.
- Application limits: 10 requests per account per UTC day, 100 total per UTC day and 5 total per minute. Actual Google quotas and pricing depend on the API project. No billing change is made by this app.
- Only the submitted question is sent to Google; never include personal or financial data. Free-tier requests may be used by Google to improve products. The app does not save questions or answers. AI is educational, not personalized financial advice.

## Getting started

### 1. Create your cloud account

1. Open the [cloud edition](https://raul-2000.github.io/ledger-and-journal/cloud.html).
2. Select **Create account**, enter your email address, and choose a unique password of at least 12 characters.
3. Confirm your email using the verification link, then sign in.
4. Open **Settings → Profile** and create a username (3–30 lowercase letters, numbers, or underscores).
5. Enable username discovery if you want other users to find you.

Use **Forgot password?** on the sign-in page if you need account recovery. Check your spam folder if a confirmation or reset email does not arrive.

### 2. Create a ledger

1. Open **My ledgers** (or **Ledgers** on mobile).
2. Enter a name, such as `Home expenses`, `Construction project`, or `Team payments`.
3. Select **Create ledger**, then **Open**.
4. Go to **Payments → Add payment** and enter the payment details.
5. Select **Save payment**. Completed changes automatically synchronize while connected.
6. Open **Journal** to add dated notes and **Summary** to review totals.

Check the ledger's save status before closing or refreshing. If a network error or revision conflict occurs, export an encrypted backup of unsaved changes before reloading. Use **Save now** when appropriate; a genuine conflict may require reviewing the latest records first.

### 3. Connect with someone

1. Go to **People & contacts** (under **Menu** on mobile).
2. Search using at least three characters of the person's username.
3. Send a contact request and ask the other person to accept it.
4. Open **Messages**, choose the accepted contact, and send a message.

Both accounts should sign in to the current cloud edition at least once to initialize automatic chat encryption. If chat recovery appears, unlock it using the original account password associated with your chat identity. The separate **Ledger chat** feature still uses manually exchanged encryption keys.

### 4. Share a ledger

You can share an owned ledger in either of two ways:

- **Directly with a contact:** Open a conversation, expand **Share or request a ledger**, select the ledger and permission, then choose **Share ledger**.
- **By invitation:** Open the ledger's **Sharing & access** tab, create an invite link, and send it to the intended recipient. The invitation expires after seven days. The recipient requests access, and you review and approve the request.

| Role | Permissions |
| --- | --- |
| Owner | Manage records, rename the ledger, share it, and control access |
| Editor | View and edit payment records and journal entries |
| Viewer | View the shared ledger without editing records |

Shared ledgers refer to the same saved cloud workspace, not independent copies. Revoking access cannot remove copies or exports previously obtained by a recipient.

### 5. Publish a post

Open **Posts → Create post**, enter a caption or attach a supported file, choose your audience, and publish. A post supports one attachment up to 20 MiB. Your own timeline and private drafts appear under **Me**.

Direct chat supports PDF, PNG, JPEG, and WebP attachments up to 10 MB. Post sharing does not bypass the original post's audience permissions.

## Using the offline edition

Open the [offline register](https://raul-2000.github.io/ledger-and-journal/) or download [index.html](https://github.com/Raul-2000/ledger-and-journal/blob/main/index.html) from the repository and open it locally in a modern browser.

The offline application does not require an account or a database connection. The hosted page needs an initial internet connection to load; the downloaded HTML can be used without internet access.

By default, the register can retain records in the browser's local storage. To work without saving a browser copy, turn off **Keep records in this browser (unencrypted)** in **Backup & restore**. Memory-only records disappear when the page is closed or refreshed, so download a backup first.

Offline data does not automatically synchronize with the cloud. To transfer saved records, download a JSON backup (preferably encrypted) from the source edition and restore it into the intended destination ledger. Restoring replaces its current records after confirmation; it does not merge them.

## Backups and exports

| Format | Contents | Protection |
| --- | --- | --- |
| CSV | Currently visible payment rows | Plaintext |
| JSON | All payments and journal notes | Plaintext |
| Encrypted JSON | All payments and journal notes | Password-protected |
| PDF / PNG | Complete saved ledger report, including filtered-out records | Not password-protected |

Long PNG reports may be exported as a ZIP of page images. Keep encrypted backups in a safe location and remember their passwords; lost backup passwords cannot be recovered. Backups contain ledger records and notes, not your entire cloud account, posts, or messaging history.

## Privacy and security

- Cloud access is authenticated through Supabase, with database row-level security and private media storage.
- New direct chat messages and attachments are encrypted in the browser. Ledger chat uses a separate manually shared key.
- Cloud financial records, posts, and post media are **not end-to-end encrypted**. The service can access their stored contents; message metadata also remains visible to the service.
- Automatic direct chat relies on a server-managed public-key directory and password-wrapped identity keys. It is not an independently audited Signal-style protocol and does not provide forward secrecy or verified peer identities.
- A refresh token and nonextractable chat key may be retained in browser storage to restore your session. Your login password is not saved by the app. Sign out on shared devices; do not rely on persistent login in untrusted browsers.
- Offline browser storage is unencrypted. Use memory-only mode and encrypted backups when appropriate.
- Public posts expose your username and display name to signed-in users. Other profile fields are governed by your privacy settings.
- Never enter passwords, PINs, payment credentials, or full bank account details into notes or messages. Do not commit private backups or personal data to GitHub.

The project is a preview, not a certified accounting, banking, or secure messaging service. Live delivery, storage, account recovery, and independent security testing remain important before relying on it for sensitive or regulated data.

## Technology and repository

The frontend uses native HTML, CSS, and JavaScript, including Web Crypto and Canvas APIs. GitHub Pages hosts the static files. The cloud edition uses Supabase Auth, PostgreSQL, row-level security, and private Storage through authenticated APIs. No frontend build step or external UI framework is required.

| File / folder | Purpose |
| --- | --- |
| [cloud.html](cloud.html) | Cloud workspace, ledger tools, account management, contacts, chat, and social feed |
| [index.html](index.html) | Standalone offline payment register and journal |
| [learn.html](learn.html) and [learn.js](learn.js) | Public learning centre and article filters |
| [supabase/functions/finance-ai/index.ts](supabase/functions/finance-ai/index.ts) | Authenticated server-side Gemini proxy |
| [CLOUD_PREVIEW.md](CLOUD_PREVIEW.md) | Technical notes, deployment configuration, security limitations, and development history |
| [tests/](tests/) | Browser regression tests for authentication, layout, collaboration, messaging, posts, and sessions |
| [.github/workflows/](.github/workflows/) | Automated GitHub checks |

### Running locally and contributing

Download or clone the repository:

```bash
git clone https://github.com/Raul-2000/ledger-and-journal.git
cd ledger-and-journal
```

Open `index.html` for offline use. To host your own cloud instance, use a separately configured Supabase project with the required database schema, access policies, storage buckets, email settings, and redirect URLs. The current repository points to the existing hosted backend; changing the HTML alone does not create a separate backend.

Run the existing checks with Node.js and Google Chrome:

```bash
node tests/learn.cjs
node tests/auth-layout.cjs
node tests/cloud-smoke.cjs
node tests/cloud-smoke.cjs --token-hash
```

Cloud browser tests use simulated API responses. They do not establish live service availability or production security.

Report bugs or suggest improvements through [GitHub Issues](https://github.com/Raul-2000/ledger-and-journal/issues). Include the edition, device/browser, steps to reproduce, and any relevant error message. Remove personal records, credentials, chat keys, and session tokens from screenshots or logs.

---

**[Open Cloud Edition](https://raul-2000.github.io/ledger-and-journal/cloud.html)** · **[Open Offline Edition](https://raul-2000.github.io/ledger-and-journal/)** · **[View Source](https://github.com/Raul-2000/ledger-and-journal)**
