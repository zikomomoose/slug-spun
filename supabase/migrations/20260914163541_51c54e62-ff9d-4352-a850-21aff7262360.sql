insert into public.campaigns (slug, category_name, headline, subheadline, meta_title, seo_description)
values
 ('travel', 'Travel', 'Travel Smarter, Spend Less', 'Points, fares and booking tactics that actually move the needle on trip costs.', 'Travel Deals, Points & Booking Guides — Moneyme', 'Flight timing, points strategies, travel cards and booking sites compared so you spend less on every trip.'),
 ('brands', 'Brands', 'The Brands Worth Your Money', 'Honest takes on the direct-to-consumer brands, subscriptions and marketing tactics shaping how we buy.', 'Brand Reviews & Buying Psychology — Moneyme', 'Which brands deliver, which just market well, and how retail tactics shape what you spend.')
on conflict (slug) do nothing;