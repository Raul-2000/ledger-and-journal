# Ledger & Journal

A static, browser-based payment register and dated journal. No server database, external libraries, or account required.

## Features

- Payment register with search, editing, totals and charts
- Dated journal with sorting and filtering
- JSON backup and restore, including password-encrypted backups
- CSV export and printing
- Optional memory-only mode

## Run locally

Open `index.html` in a modern browser. Encryption requires browser support for Web Crypto.

## Publish on GitHub Pages

Create a public repository named `ledger-and-journal`, upload these source files, and enable Pages under Settings > Pages > Deploy from a branch > main > / (root). Use HTTPS. No build command is required.

## Privacy and security

The distributed app starts with an empty register. Never commit your own backups, payment records, or notes. Records saved by the app are local to the browser origin, not synced by the hosting service. Browser storage is unencrypted and shared by pages on the same origin, including other projects hosted on the same GitHub Pages hostname. Use memory-only mode and encrypted backups for sensitive data, or use the downloaded offline app. The hosting provider may log visits. CSV and ordinary JSON exports are plaintext. Do not forget your encryption password. A public hosted app is not a guarantee against compromised browsers or malicious future code updates.
