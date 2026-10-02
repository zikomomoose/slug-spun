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

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
