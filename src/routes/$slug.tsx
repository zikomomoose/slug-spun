import { createFileRoute, notFound } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { LeadCaptureForm } from "@/components/LeadCaptureForm";

export const Route = createFileRoute("/$slug")({
  component: CampaignPage,
  notFoundComponent: () => (
    <div className="flex min-h-screen items-center justify-center">
      <div className="text-center">
        <h1 className="text-6xl font-bold">404</h1>
        <p className="mt-2 text-muted-foreground">Campaign not found</p>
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

  if (isLoading) return <div className="p-8">Loading...</div>;
  if (error) throw error;
  if (!data) throw notFound();

  const logos = Array.isArray(data.partner_logos) ? (data.partner_logos as string[]) : [];

  return (
    <div className="min-h-screen bg-background">
      <section className="container mx-auto px-4 py-16">
        <p className="text-sm uppercase tracking-wider text-muted-foreground">
          {data.category_name}
        </p>
        <h1 className="mt-4 text-5xl font-bold">{data.headline}</h1>
        {data.subheadline && (
          <p className="mt-4 text-xl text-muted-foreground">{data.subheadline}</p>
        )}
        {data.hero_image_url && (
          <img
            src={data.hero_image_url}
            alt={data.headline}
            className="mt-8 w-full max-w-3xl rounded-lg"
          />
        )}
        <div className="mt-8">
          <h2 className="mb-4 text-2xl font-semibold">Get a free quote</h2>
          <LeadCaptureForm sourceSlug={slug} />
        </div>
        {logos.length > 0 && (
          <div className="mt-12">
            <p className="text-sm text-muted-foreground">Trusted partners:</p>
            <div className="mt-2 flex flex-wrap gap-4">
              {logos.map((l) => (
                <span key={l} className="rounded border px-3 py-1 text-sm">
                  {l}
                </span>
              ))}
            </div>
          </div>
        )}
        {data.primary_cta_link && (
          <a
            href={data.primary_cta_link}
            className="mt-8 inline-block rounded-md bg-primary px-6 py-3 text-primary-foreground"
          >
            Learn More
          </a>
        )}
      </section>
    </div>
  );
}
