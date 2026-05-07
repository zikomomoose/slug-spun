import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/")({
  component: Index,
});

function Index() {
  const { data: campaigns } = useQuery({
    queryKey: ["campaigns"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("campaigns")
        .select("slug, category_name, headline");
      if (error) throw error;
      return data ?? [];
    },
  });

  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto px-4 py-16">
        <h1 className="text-4xl font-bold">Moneyme.ink</h1>
        <p className="mt-2 text-muted-foreground">Affiliate campaign portal</p>
        <h2 className="mt-12 text-2xl font-semibold">Campaigns</h2>
        <ul className="mt-4 space-y-2">
          {campaigns?.map((c) => (
            <li key={c.slug}>
              <Link
                to="/$slug"
                params={{ slug: c.slug }}
                className="text-primary underline"
              >
                /{c.slug} — {c.category_name}: {c.headline}
              </Link>
            </li>
          ))}
        </ul>
        <div className="mt-12">
          <Link to="/admin" className="text-sm text-muted-foreground underline">
            Admin →
          </Link>
        </div>
      </div>
    </div>
  );
}
