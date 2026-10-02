## What changes

- Add a secured external API endpoint at `/api/public/meekdot-api`.
- Require the `x-meekdot-key` header and compare it safely with a generated `MEEKDOT_API_KEY` secret.
- Accept POST JSON shaped as `{ "action": "...", ...params }`.
- Support:
  - `list_categories`
  - `list_articles`
  - `upsert_article`
  - `list_affiliate_clicks`
- Validate request bodies, action parameters, article fields, date limits, and URLs before database access.
- Use the app's private server-side database client, so the caller receives no database credentials.
- Return consistent JSON responses and appropriate 400, 401, 405, and 500 status codes.
- Generate and securely save a long random API key, then verify the deployed endpoint rejects unauthorized calls and accepts the saved key.

## Technical note

This project no longer supports creating new Edge Functions. The equivalent external API will be implemented as a public server endpoint at the stable production URL `https://moneyme.ink/api/public/meekdot-api`; caller behavior and security remain the same.
