# Ledger & Journal

**Manage payments, keep a journal, collaborate, stay connected, and learn about money with Gemini AI.**

Ledger & Journal is a lightweight financial record-keeping and collaboration application for individuals, project teams, households, and small groups. It combines a payment register and dated journal with cloud accounts, shared workspaces, encrypted direct messaging, a social feed, a public financial learning centre, and a server-powered Google Gemini assistant.

## Open the application

| Edition | Live website | Best for |
| --- | --- | --- |
| **Cloud edition** | **[Launch Ledger & Journal](https://raul-2000.github.io/ledger-and-journal/cloud.html)** | Multiple ledgers, cloud synchronization, sharing, messaging, and posts |
| **Offline edition** | **[Open the offline register](https://raul-2000.github.io/ledger-and-journal/)** | Local payment records and journals without an account |
| **Financial learning centre** | **[Read financial articles](https://raul-2000.github.io/ledger-and-journal/learn.html)** | Public guides on saving, budgeting, debt, investing and financial safety |
| **Gemini AI** | **[Ask Gemini](https://raul-2000.github.io/ledger-and-journal/cloud.html#ai)** | Financial education questions; verified account required |

No installation is required. Open any edition in a modern desktop or mobile browser. The hosted Gemini integration is configured and has returned a successful live API response. The cloud edition remains a preview pending final production validation; use sample data until independent security review and live multi-account testing are complete.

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
- Separate pages for ledgers, shared workspaces, posts, messages, contacts, notifications, Gemini AI and settings.
- Remembered sign-in sessions on supported trusted browsers.
- In-session post media caching to reduce repeat downloads.

### Financial learning centre

The [learning centre](https://raul-2000.github.io/ledger-and-journal/learn.html) is available without an account. It currently contains eight original, source-linked articles:

| Topic | What you can learn |
| --- | --- |
| Budgeting | Build a practical monthly spending plan |
| Saving | Develop consistent savings habits |
| Emergency funds | Prepare for unexpected expenses |
| Borrowing | Understand interest, fees and repayment costs |
| Long-term investing | Learn from Warren Buffett's approach to simplicity and diversification |
| Investment costs | Explore John C. Bogle's investment philosophy and Vanguard's principles |
| Money psychology | Understand uncertainty and financial behaviour through Morgan Housel's ideas |
| Fraud awareness | Recognize warning signs of financial scams |

Articles provide practical exercises and links to original educational sources, including SEBI, RBI, Berkshire Hathaway, Vanguard and Morgan Housel. These are editorial summaries, not endorsements or personalized financial recommendations.

### Google Gemini AI assistant

The hosted [Gemini assistant](https://raul-2000.github.io/ledger-and-journal/cloud.html#ai) is powered by the Google Gemini API through an authenticated Supabase Edge Function. It works on modern desktop and mobile browsers without downloading a local AI model or providing your own API key.

- Ask general questions about budgeting, saving, compound interest, debt and investment concepts.
- Use the suggested questions or enter your own question (up to 2,000 characters).
- Stop waiting for a response or clear the current question and answer.
- Questions and responses are not saved by the application. Gemini does not automatically read your ledgers, messages, posts or profile, and cannot edit your financial records.

| Usage limit | Current application setting |
| --- | --- |
| Per verified account | 10 requests per UTC day |
| Across the website | 100 requests per UTC day |
| Shared rate limit | 5 requests per minute |

Availability is subject to Google API quotas, service availability and the configured project. The assistant is a financial education tool, not a licensed adviser or live market-data service.

**Privacy:** Submitted questions are processed by Google along with the assistant's instructions. Google may use free-tier prompts to improve its products. Do not enter real financial records, passwords, account numbers or personal identifiers. Verify important AI-generated information independently.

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

### 6. Use the learning centre and Gemini

1. Open **Financial articles** from the navigation menu, or visit the public learning centre directly.
2. Search by topic and read the linked sources.
3. To ask AI, sign in and choose **Gemini AI** from the sidebar (or **Menu** on mobile), or select **Ask Gemini** on the overview page.
4. Enter a general financial question using hypothetical amounts, then choose **Ask Gemini**.
5. Review the response and verify important information using reliable sources. If a usage limit is reached, try again when the applicable limit resets.

No API key is required from ordinary users. The hosted service is configured by the administrator.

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

Read the [privacy and acceptable-use notice](https://raul-2000.github.io/ledger-and-journal/privacy.html). Formal production terms and a private support contact remain launch requirements.

- Cloud access is authenticated through Supabase, with database row-level security and private media storage.
- New direct chat messages and attachments are encrypted in the browser. Ledger chat uses a separate manually shared key.
- Cloud financial records, posts, and post media are **not end-to-end encrypted**. The service can access their stored contents; message metadata also remains visible to the service.
- Automatic direct chat relies on a server-managed public-key directory and password-wrapped identity keys. It is not an independently audited Signal-style protocol and does not provide forward secrecy or verified peer identities.
- A refresh token and nonextractable chat key may be retained in browser storage to restore your session. Your login password is not saved by the app. Sign out on shared devices; do not rely on persistent login in untrusted browsers.
- Offline browser storage is unencrypted. Use memory-only mode and encrypted backups when appropriate.
- Public posts expose your username and display name to signed-in users. Other profile fields are governed by your privacy settings.
- The Gemini API key is stored in Supabase Edge Function Secrets, not in frontend code. The AI endpoint requires a verified account and enforces request limits server-side. AI questions are sent to an external provider; consult [Google's Gemini API terms](https://ai.google.dev/gemini-api/terms) before submitting information.
- Never enter passwords, PINs, payment credentials, or full bank account details into notes or messages. Do not commit private backups or personal data to GitHub.

The project is a preview, not a certified accounting, banking, or secure messaging service. Live delivery, storage, account recovery, and independent security testing remain important before relying on it for sensitive or regulated data.

## Technology and repository

The frontend uses native HTML, CSS, and JavaScript, including Web Crypto and Canvas APIs. GitHub Pages hosts the static files. The cloud edition uses Supabase Auth, PostgreSQL, row-level security, and private Storage through authenticated APIs. Gemini requests are handled by a Supabase Edge Function using the Google Gemini API. No frontend build step or external UI framework is required.

| File / folder | Purpose |
| --- | --- |
| [cloud.html](cloud.html) | Cloud workspace, ledger tools, accounts, contacts, chat, social feed and Gemini assistant |
| [index.html](index.html) | Standalone offline payment register and journal |
| [learn.html](learn.html) and [learn.js](learn.js) | Public learning centre and article filters |
| [supabase/functions/finance-ai/index.ts](supabase/functions/finance-ai/index.ts) | Authenticated server-side Gemini proxy |
| [supabase/migrations/](supabase/migrations/) | Applied database schema migration history (no production records) |
| [supabase/tests/production-access.sql](supabase/tests/production-access.sql) | Rollback-only database access and quota integration test |
| [docs/PRODUCTION.md](docs/PRODUCTION.md) | Administrator release, backups, restore and security runbook |
| [privacy.html](privacy.html) | Public preview privacy and acceptable-use notice |
| [CLOUD_PREVIEW.md](CLOUD_PREVIEW.md) | Technical notes, deployment configuration, security limitations, and development history |
| [tests/](tests/) | Automated tests for authentication, layout, collaboration, messaging, posts, sessions, learning filters and Gemini proxy behaviour |
| [.github/workflows/](.github/workflows/) | Automated GitHub checks |

### Gemini setup (administrators / self-hosters only)

The live website is already configured. For a separately hosted instance:

1. Configure the required Supabase schema, authentication and storage policies, including the server-only `reserve_finance_ai` quota RPC and private usage table.
2. Create a Gemini API key in [Google AI Studio](https://aistudio.google.com/apikey).
3. Set `GEMINI_API_KEY` in Supabase Edge Function Secrets. Never put the key in the frontend, Git history, logs or documentation.
4. Deploy `supabase/functions/finance-ai/index.ts` as the `finance-ai` Edge Function with JWT verification enabled. Update the allowed frontend origin and frontend Supabase configuration for your own deployment.
5. The default model in the source is `gemini-3.5-flash-lite`. An administrator can override it with the optional `GEMINI_MODEL` secret using a supported model ID.
6. Test a verified account, successful response, unauthenticated rejection and quota enforcement. Review [Google API pricing and limits](https://ai.google.dev/gemini-api/docs/pricing) and set appropriate project-level spending controls.

The repository contains all 19 applied schema migrations in [supabase/migrations/](supabase/migrations/). Fresh-instance migration replay is still to be verified. Do not rerun these migrations manually on the live database.

### Running locally and contributing

Download or clone the repository:

```bash
git clone https://github.com/Raul-2000/ledger-and-journal.git
cd ledger-and-journal
```

Open `index.html` for offline use. To host your own cloud instance, use a separately configured Supabase project with the required database schema, access policies, storage buckets, email settings, and redirect URLs. The current repository points to the existing hosted backend; changing the HTML alone does not create a separate backend.

Run the existing checks with Node.js and Google Chrome:

```bash
node tests/repository-safety.cjs
node tests/learn.cjs
node tests/auth-layout.cjs
node tests/cloud-smoke.cjs
node tests/cloud-smoke.cjs --token-hash
```

Automated browser and Gemini proxy tests use simulated API responses. A successful live Gemini function response has also been observed on the hosted service; this does not establish continuous availability or production security.

## Production readiness

The current release is a functional hosted preview with production hardening applied. Database row-level security and private storage have been reviewed; rollback-only database tests passed for viewer/editor/outsider permissions, private posts, encrypted-envelope messaging, attachment authorization, access revocation and daily ledger limits. Additional server-side insert limits apply to new ledgers (20/day), contacts (30/day), direct messages (300/day), ledger messages (300/day), post drafts (30/day), comments (100/day), invitations (30/day), and ledger access requests (30/day), per account per UTC day.

Before declaring a production release, complete [the production operations checklist](docs/PRODUCTION.md), including real multi-account browser/email/storage tests, encrypted database and storage backup plus staging restore, fresh-instance migration replay, independent security review, private support and privacy-request channel, finalized terms, monitoring and provider cost review. No paid upgrade or production certification is claimed.

Report bugs or suggest improvements through [GitHub Issues](https://github.com/Raul-2000/ledger-and-journal/issues). Include the edition, device/browser, steps to reproduce, and any relevant error message. Remove personal records, credentials, chat keys, and session tokens from screenshots or logs.

---

**[Open Cloud Edition](https://raul-2000.github.io/ledger-and-journal/cloud.html)** · **[Open Offline Edition](https://raul-2000.github.io/ledger-and-journal/)** · **[Financial Articles](https://raul-2000.github.io/ledger-and-journal/learn.html)** · **[Ask Gemini](https://raul-2000.github.io/ledger-and-journal/cloud.html#ai)** · **[View Source](https://github.com/Raul-2000/ledger-and-journal)**
