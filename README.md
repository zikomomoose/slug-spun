# Moneyme Affiliate Hub

Set up a high-performance, data-driven affiliate portal architecture for Moneyme.ink using Supabase.

1. Database Schema: Create a Supabase table named campaigns. Each row must store:

slug (Text, Primary Key - e.g., 'health', 'insurance')

category_name (Text)

headline (Text)

subheadline (Text)

hero_image_url (Text)

primary_cta_link (Text)

partner_logos (JSONB or Text Array for 'Big Brand' logos)

seo_description (Text)

2. Dynamic Routing:

Create a dynamic route at /[slug] that acts as a universal template.

When a user visits a slug, the app should fetch the corresponding row from the campaigns table.

If the slug doesn't exist, show a clean 404 page.

3. Admin/Lead Infrastructure:

Create a basic lead capture form component that saves email, name, and source_slug to a new leads table in Supabase.

Ensure the app is ready for a protected /admin route later where I can manage these records.

Goal: Before we focus on the aesthetic design, verify that the routing works and that I can pull test data from Supabase into the dynamic pages."

This project was built with [Lovable](https://lovable.dev).

**Live app**: https://slug-spun.lovable.app

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/48ed21d1-97c8-4832-80d5-c5d5d7d2e78e).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Install Node.js and Bun, then run `bun install --frozen-lockfile` and
`bun run dev`. Configure the local environment as described below.

## Deploy to Cloudflare Workers

Use Bun to install dependencies from the committed lockfile. Cloudflare's Vite
plugin builds the SSR Worker and static assets together.

1. Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` for the Vite
   build. For local development, copy `.env.example` to `.env.local`. The browser
   and Worker must point at the same Supabase project.
2. Set `SUPABASE_URL` and `SUPABASE_PUBLISHABLE_KEY` as Worker runtime variables.
   Set `SUPABASE_SERVICE_ROLE_KEY` and `MEEKDOT_API_KEY` as Worker secrets.
   For local development and preview, use `.dev.vars` based on
   `.dev.vars.example`. Never set private keys in `VITE_*` variables.
3. Admin content generation uses a provider with an OpenAI-compatible Chat
   Completions API. To enable it, set the HTTPS completions URL and model in
   `CONTENT_AI_ENDPOINT` and `CONTENT_AI_MODEL`, and set `CONTENT_AI_API_KEY`
   as a Worker secret.
4. Run `bun install --frozen-lockfile`, `bun run build`, and `bun run preview`.
   Authenticate Wrangler and run `bun run deploy` to deploy. Verify a staging
   Worker before assigning the production domain.

### Move the Lovable Cloud backend

Export the Lovable Cloud data and storage files before changing hosting. Restore
into a Supabase project you control, using the migrations in `supabase/migrations`
for any schema changes the restored database lacks. Apply the new admin click
access migration. Reconcile data, including leads and affiliate clicks, and copy
storage objects. Update any saved media URLs that still point at the old project.
See [Lovable's export guide](https://docs.lovable.dev/integrations/cloud#export-lovable-cloud-data).

Enable email/password sign-in in Supabase Auth, disable public signups if
accounts are only for staff, and set the Auth Site URL and allowed redirects for
the destinations used by your account provisioning flow. Create or migrate
named accounts and set their passwords before testing `/admin`. Grant the
existing role using each administrator's **destination** Auth user ID in a
trusted SQL session.

```sql
insert into public.user_roles (user_id, role)
values ('<destination-auth-user-id>', 'admin')
on conflict (user_id, role) do nothing;
```

Verify signed-out and non-admin requests are denied; test admin edits, image
uploads, lead reads, click exports, and sign-out. Test public pages, lead
capture, click redirects, RSS, the sitemap, and Meekdot on staging. Reconcile any
writes since the export before switching the production domain. Disable the old
Lovable deployment or remove its seed endpoint so it cannot continue writing
through the old public URL.
