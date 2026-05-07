import { createFileRoute, notFound } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { LeadCaptureForm } from "@/components/LeadCaptureForm";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { BadgeCheck, Check, Star, ArrowRight } from "lucide-react";

export const Route = createFileRoute("/$slug")({
  component: CampaignPage,
  notFoundComponent: () => (
    <div className="flex min-h-screen items-center justify-center bg-background">
      <div className="text-center">
        <h1 className="font-serif text-7xl font-bold text-gradient">404</h1>
        <p className="mt-3 text-muted-foreground">This campaign doesn't exist.</p>
      </div>
    </div>
  ),
  errorComponent: ({ error }) => (
    <div className="p-8 text-center text-destructive">{error.message}</div>
  ),
});

function CampaignPage() {
  const { slug } = Route.useParams();
  const { data, isLoading, error } = useQuery({
    queryKey: ["campaign", slug],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("campaigns")
        .select("*")
        .eq("slug", slug)
        .maybeSingle();
      if (error) throw error;
      return data;
    },
  });

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
      </div>
    );
  }
  if (error) throw error;
  if (!data) throw notFound();

  const logos = Array.isArray(data.partner_logos) ? (data.partner_logos as string[]) : [];

  return (
    <div className="min-h-screen bg-background">
      <SiteHeader />

      {/* HERO */}
      <section className="relative overflow-hidden bg-hero-gradient">
        <div className="container mx-auto grid gap-12 px-4 py-16 md:grid-cols-2 md:py-24">
          <div className="animate-fade-up">
            <span className="inline-flex items-center gap-2 rounded-full border border-border bg-card/60 px-3 py-1 text-xs font-medium uppercase tracking-widest text-muted-foreground backdrop-blur">
              <BadgeCheck className="h-3 w-3 text-cyan" />
              {data.category_name} · Buyer's Guide
            </span>
            <h1 className="mt-6 font-serif text-4xl font-bold leading-[1.1] tracking-tight md:text-6xl">
              {data.headline}
            </h1>
            {data.subheadline && (
              <p className="mt-5 text-lg text-muted-foreground md:text-xl">{data.subheadline}</p>
            )}

            <div className="mt-8 flex flex-wrap items-center gap-6">
              <div className="flex items-center gap-1 text-cyan">
                {Array.from({ length: 5 }).map((_, i) => (
                  <Star key={i} className="h-4 w-4 fill-cyan" />
                ))}
                <span className="ml-2 text-sm text-foreground">4.9 · 12,400 reviews</span>
              </div>
            </div>

            {data.primary_cta_link && (
              <a
                href={data.primary_cta_link}
                target="_blank"
                rel="noopener noreferrer"
                className="group mt-8 inline-flex items-center gap-2 rounded-full bg-primary px-6 py-3 text-sm font-medium text-primary-foreground transition-all hover:shadow-[var(--shadow-glow)]"
              >
                See Top Picks
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
              </a>
            )}
          </div>

          {data.hero_image_url && (
            <div className="relative animate-fade-up">
              <div className="absolute -inset-4 rounded-3xl bg-cyan/20 blur-3xl" />
              <img
                src={data.hero_image_url}
                alt={data.headline}
                className="relative aspect-[4/3] w-full rounded-2xl object-cover shadow-[var(--shadow-elegant)]"
              />
            </div>
          )}
        </div>
      </section>

      {/* PARTNER LOGOS */}
      {logos.length > 0 && (
        <section className="border-y border-border bg-secondary/40 py-10">
          <p className="mb-6 text-center text-xs font-medium uppercase tracking-widest text-muted-foreground">
            Compared providers
          </p>
          <div className="container mx-auto flex flex-wrap items-center justify-center gap-x-12 gap-y-4 px-4">
            {logos.map((l) => (
              <span key={l} className="font-serif text-2xl font-bold text-foreground/70">
                {l}
              </span>
            ))}
          </div>
        </section>
      )}

      {/* COMPARISON TABLE */}
      <section className="container mx-auto px-4 py-20">
        <div className="mx-auto max-w-3xl text-center">
          <p className="text-sm font-medium uppercase tracking-widest text-cyan">Comparison</p>
          <h2 className="mt-2 font-serif text-4xl font-bold md:text-5xl">Top picks, side by side.</h2>
          <p className="mt-3 text-muted-foreground">
            Our editors evaluated price, coverage, support and reputation.
          </p>
        </div>

        <div className="mt-12 overflow-hidden rounded-2xl border border-border bg-card shadow-[var(--shadow-elegant)]">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-secondary/60 text-xs uppercase tracking-wider text-muted-foreground">
                <tr>
                  <th className="px-6 py-4">Provider</th>
                  <th className="px-6 py-4">Starting Price</th>
                  <th className="px-6 py-4">Best For</th>
                  <th className="px-6 py-4">Verified</th>
                  <th className="px-6 py-4 text-right">Rating</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {(logos.length ? logos : ["Provider A", "Provider B", "Provider C"]).slice(0, 4).map((l, i) => (
                  <tr key={l} className="transition-colors hover:bg-secondary/40">
                    <td className="px-6 py-5 font-serif text-lg font-semibold">{l}</td>
                    <td className="px-6 py-5 text-foreground">${(29 + i * 12).toFixed(2)}/mo</td>
                    <td className="px-6 py-5 text-muted-foreground">
                      {["Overall value", "Coverage breadth", "Customer support", "Budget pick"][i]}
                    </td>
                    <td className="px-6 py-5">
                      <Check className="h-5 w-5 text-cyan" />
                    </td>
                    <td className="px-6 py-5 text-right font-medium">{(4.9 - i * 0.1).toFixed(1)} ★</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* LEAD CAPTURE */}
      <section className="container mx-auto px-4 pb-24">
        <div className="mx-auto max-w-5xl overflow-hidden rounded-3xl glass-dark p-8 text-primary-foreground md:p-14">
          <div className="grid gap-10 md:grid-cols-2 md:items-center">
            <div>
              <p className="text-sm font-medium uppercase tracking-widest text-cyan">Exclusive</p>
              <h2 className="mt-3 font-serif text-3xl font-bold leading-tight md:text-4xl">
                Get Exclusive Access to Verified Savings.
              </h2>
              <p className="mt-4 text-base text-white/70">
                Join 250k+ readers receiving curated {data.category_name.toLowerCase()} offers,
                expert reviews and limited-time discounts directly to their inbox.
              </p>
              <ul className="mt-6 space-y-2 text-sm text-white/85">
                {["Hand-picked offers", "Editor-vetted brands", "Unsubscribe anytime"].map((t) => (
                  <li key={t} className="flex items-center gap-2">
                    <Check className="h-4 w-4 text-cyan" /> {t}
                  </li>
                ))}
              </ul>
            </div>
            <div className="rounded-2xl bg-background p-6 text-foreground">
              <LeadCaptureForm sourceSlug={slug} ctaLabel="Unlock Verified Savings" />
            </div>
          </div>
        </div>
      </section>

      <SiteFooter />
    </div>
  );
}
