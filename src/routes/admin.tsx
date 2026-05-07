import { createFileRoute } from "@tanstack/react-router";
import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card } from "@/components/ui/card";
import { toast } from "sonner";
import { SiteHeader } from "@/components/SiteHeader";
import { CATEGORY_OPTIONS } from "@/lib/categories";
import {
  adminLogin,
  adminListData,
  adminUpsertCampaign,
  adminDeleteCampaign,
  adminGenerateCampaignContent,
} from "@/lib/admin.functions";

export const Route = createFileRoute("/admin")({ component: AdminPage });

const STORAGE_KEY = "moneyme_admin_pw";

function AdminPage() {
  const [password, setPassword] = useState("");
  const [authed, setAuthed] = useState(false);
  const [campaigns, setCampaigns] = useState<any[]>([]);
  const [leads, setLeads] = useState<any[]>([]);
  const [editing, setEditing] = useState<any | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const stored = typeof window !== "undefined" ? sessionStorage.getItem(STORAGE_KEY) : null;
    if (stored) {
      setPassword(stored);
      void tryLogin(stored, true);
    }
  }, []);

  async function tryLogin(pw: string, silent = false) {
    setLoading(true);
    try {
      await adminLogin({ data: { password: pw } });
      const res = await adminListData({ data: { password: pw } });
      setCampaigns(res.campaigns || []);
      setLeads(res.leads || []);
      setAuthed(true);
      sessionStorage.setItem(STORAGE_KEY, pw);
    } catch (e: any) {
      if (!silent) toast.error("Invalid password");
      sessionStorage.removeItem(STORAGE_KEY);
    } finally {
      setLoading(false);
    }
  }

  async function refresh() {
    const res = await adminListData({ data: { password } });
    setCampaigns(res.campaigns || []);
    setLeads(res.leads || []);
  }

  async function save(c: any) {
    try {
      const payload = { ...c };
      if (typeof payload.partner_logos === "string") {
        try { payload.partner_logos = JSON.parse(payload.partner_logos); } catch { payload.partner_logos = []; }
      }
      if (typeof payload.comparison_rows === "string") {
        try { payload.comparison_rows = JSON.parse(payload.comparison_rows); } catch { payload.comparison_rows = []; }
      }
      delete payload.created_at;
      delete payload.updated_at;
      await adminUpsertCampaign({ data: { password, campaign: payload } });
      toast.success("Saved");
      setEditing(null);
      await refresh();
    } catch (e: any) {
      toast.error(e.message || "Failed to save");
    }
  }

  async function remove(slug: string) {
    if (!confirm(`Delete campaign "${slug}"?`)) return;
    try {
      await adminDeleteCampaign({ data: { password, slug } });
      toast.success("Deleted");
      await refresh();
    } catch (e: any) {
      toast.error(e.message);
    }
  }

  if (!authed) {
    return (
      <div className="min-h-screen bg-background">
        <SiteHeader />
        <div className="container mx-auto flex max-w-md flex-col gap-4 px-4 py-20">
          <h1 className="font-serif text-3xl">Admin Access</h1>
          <p className="text-sm text-muted-foreground">Enter the admin password to manage campaigns and view leads.</p>
          <Input
            type="password"
            placeholder="Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && tryLogin(password)}
          />
          <Button disabled={loading || !password} onClick={() => tryLogin(password)}>
            {loading ? "Checking..." : "Sign in"}
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <SiteHeader />
      <div className="container mx-auto px-4 py-10">
        <div className="mb-8 flex items-center justify-between">
          <h1 className="font-serif text-3xl">Admin</h1>
          <Button variant="outline" onClick={() => { sessionStorage.removeItem(STORAGE_KEY); setAuthed(false); setPassword(""); }}>
            Sign out
          </Button>
        </div>

        <section className="mb-12">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-xl font-semibold">Campaigns ({campaigns.length})</h2>
            <Button onClick={() => setEditing({ slug: "", category_name: "", headline: "", subheadline: "", hero_image_url: "", primary_cta_link: "", partner_logos: [], comparison_rows: [], seo_description: "", lead_headline: "", lead_subheadline: "", lead_cta_label: "", meta_title: "", og_image_url: "" })}>
              + New campaign
            </Button>
          </div>
          <div className="grid gap-3">
            {campaigns.map((c) => (
              <Card key={c.slug} className="flex items-center justify-between p-4">
                <div>
                  <div className="font-mono text-xs text-muted-foreground">/{c.slug}</div>
                  <div className="font-semibold">{c.headline}</div>
                  <div className="text-xs text-muted-foreground">{c.category_name}</div>
                </div>
                <div className="flex gap-2">
                  <Button size="sm" variant="outline" onClick={() => setEditing(c)}>Edit</Button>
                  <Button size="sm" variant="destructive" onClick={() => remove(c.slug)}>Delete</Button>
                </div>
              </Card>
            ))}
          </div>
        </section>

        <section>
          <h2 className="mb-4 text-xl font-semibold">Leads ({leads.length})</h2>
          <Card className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="border-b bg-muted/40 text-left">
                <tr>
                  <th className="p-3">Date</th>
                  <th className="p-3">Name</th>
                  <th className="p-3">Email</th>
                  <th className="p-3">Source</th>
                </tr>
              </thead>
              <tbody>
                {leads.map((l) => (
                  <tr key={l.id} className="border-b">
                    <td className="p-3 text-muted-foreground">{new Date(l.created_at).toLocaleString()}</td>
                    <td className="p-3">{l.name}</td>
                    <td className="p-3">{l.email}</td>
                    <td className="p-3 font-mono text-xs">{l.source_slug}</td>
                  </tr>
                ))}
                {leads.length === 0 && (
                  <tr><td colSpan={4} className="p-6 text-center text-muted-foreground">No leads yet</td></tr>
                )}
              </tbody>
            </table>
          </Card>
        </section>
      </div>

      {editing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4" onClick={() => setEditing(null)}>
          <Card className="max-h-[90vh] w-full max-w-2xl overflow-y-auto p-6" onClick={(e) => e.stopPropagation()}>
            <h3 className="mb-4 font-serif text-2xl">Edit campaign</h3>
            <div className="grid gap-3">
              {[
                ["slug", "Slug (URL)"],
                ["category_name", "Category"],
                ["headline", "Headline"],
                ["subheadline", "Subheadline"],
                ["hero_image_url", "Hero image URL"],
                ["primary_cta_link", "Primary CTA link"],
                ["lead_headline", "Lead form headline"],
                ["lead_subheadline", "Lead form subheadline"],
                ["lead_cta_label", "Lead CTA button label"],
                ["meta_title", "SEO meta title"],
                ["og_image_url", "OG image URL"],
              ].map(([k, label]) => (
                <label key={k} className="flex flex-col gap-1 text-sm">
                  <span className="text-muted-foreground">{label}</span>
                  <Input value={editing[k] ?? ""} onChange={(e) => setEditing({ ...editing, [k]: e.target.value })} />
                </label>
              ))}
              <label className="flex flex-col gap-1 text-sm">
                <span className="text-muted-foreground">SEO description</span>
                <Textarea value={editing.seo_description ?? ""} onChange={(e) => setEditing({ ...editing, seo_description: e.target.value })} />
              </label>
              <label className="flex flex-col gap-1 text-sm">
                <span className="text-muted-foreground">Partner logos (JSON array of URLs)</span>
                <Textarea
                  rows={3}
                  value={typeof editing.partner_logos === "string" ? editing.partner_logos : JSON.stringify(editing.partner_logos ?? [], null, 2)}
                  onChange={(e) => setEditing({ ...editing, partner_logos: e.target.value })}
                />
              </label>
              <label className="flex flex-col gap-1 text-sm">
                <span className="text-muted-foreground">Comparison rows (JSON array)</span>
                <Textarea
                  rows={5}
                  value={typeof editing.comparison_rows === "string" ? editing.comparison_rows : JSON.stringify(editing.comparison_rows ?? [], null, 2)}
                  onChange={(e) => setEditing({ ...editing, comparison_rows: e.target.value })}
                />
              </label>
            </div>
            <div className="mt-6 flex justify-end gap-2">
              <Button variant="outline" onClick={() => setEditing(null)}>Cancel</Button>
              <Button onClick={() => save(editing)}>Save</Button>
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}
