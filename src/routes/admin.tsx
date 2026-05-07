import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/admin")({
  component: AdminPage,
});

function AdminPage() {
  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto px-4 py-16">
        <h1 className="text-3xl font-bold">Admin</h1>
        <p className="mt-2 text-muted-foreground">
          Authentication and lead/campaign management coming soon. The backend tables
          (campaigns, leads, user_roles) are ready and protected by row-level
          security — only users with the admin role can read leads or manage campaigns.
        </p>
      </div>
    </div>
  );
}
