import { createFileRoute } from "@tanstack/react-router";
import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card } from "@/components/ui/card";
import { toast } from "sonner";
import { SiteHeader } from "@/components/SiteHeader";
import { CATEGORY_OPTIONS } from "@/lib/categories";
import { ImageUpload } from "@/components/admin/ImageUpload";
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
  const [generating, setGenerating] = useState(false);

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
      const payload: Record<string, any> = { ...c };
      const parseJsonField = (v: any, fallback: any) => {
        if (Array.isArray(v) || (v && typeof v === "object")) return v;
        if (typeof v === "string" && v.trim()) {
          try { return JSON.parse(v); } catch { return fallback; }
        }
        return fallback;
      };
      payload.partner_logos = parseJsonField(payload.partner_logos, []);
      payload.comparison_rows = parseJsonField(payload.comparison_rows, []);
      for (const k of Object.keys(payload)) {
        if (payload[k] === "") payload[k] = null;
      }
      delete payload.created_at;
      delete payload.updated_at;
      delete payload.__isNew;
      if (!payload.slug) throw new Error("Please select a category (slug)");
      if (!payload.headline) throw new Error("Headline is required");
      if (!payload.category_name) throw new Error("Subcategory is required");
      await adminUpsertCampaign({ data: { password, campaign: payload, isNew: !!c.__isNew } });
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
            <Button onClick={() => setEditing({ __isNew: true, slug: "", category_name: "", headline: "", subheadline: "", hero_image_url: "", primary_cta_link: "", partner_logos: [], comparison_rows: [], seo_description: "", meta_title: "", og_image_url: "", blog_content: "", author_name: "", read_time: "", display_order: (campaigns[0]?.display_order ?? 0) + 1 })}>
              + New article
            </Button>
          </div>
          <div className="grid gap-3">
            {[...campaigns]
              .sort((a, b) => (b.display_order ?? 0) - (a.display_order ?? 0))
              .map((c) => (
              <Card key={c.slug} className="flex items-center justify-between p-4">
                <div className="flex items-center gap-4">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md border bg-muted font-mono text-sm font-bold">
                    {c.display_order ?? 0}
                  </div>
                  <div>
                    <div className="font-mono text-xs text-muted-foreground">/{c.slug}</div>
                    <div className="font-semibold">{c.headline}</div>
                    <div className="text-xs text-muted-foreground">{c.category_name}</div>
                  </div>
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
              <label className="flex flex-col gap-1 text-sm">
                <span className="text-muted-foreground">Slug / Category (URL: moneyme.ink/[slug])</span>
                <select
                  className="h-9 rounded-md border border-input bg-transparent px-3 text-sm disabled:opacity-60"
                  value={editing.slug ?? ""}
                  onChange={(e) => setEditing({ ...editing, slug: e.target.value, category_name: "" })}
                  disabled={!editing.__isNew}
                >
                  <option value="">Select category…</option>
                  {CATEGORY_OPTIONS.map((c) => (
                    <option key={c.slug} value={c.slug}>/{c.slug} — {c.label}</option>
                  ))}
                </select>
                {!editing.__isNew && (
                  <span className="text-xs text-muted-foreground">Slug can't be changed after creation.</span>
                )}
              </label>

              <label className="flex flex-col gap-1 text-sm">
                <span className="text-muted-foreground">Subcategory</span>
                <select
                  className="h-9 rounded-md border border-input bg-transparent px-3 text-sm"
                  value={editing.category_name ?? ""}
                  onChange={(e) => setEditing({ ...editing, category_name: e.target.value })}
                  disabled={!editing.slug}
                >
                  <option value="">Select subcategory…</option>
                  {(CATEGORY_OPTIONS.find((c) => c.slug === editing.slug)?.subcategories ?? []).map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </label>

              <label className="flex flex-col gap-1 text-sm">
                <span className="text-muted-foreground">Display order (higher = shown first on homepage)</span>
                <Input
                  type="number"
                  value={editing.display_order ?? 0}
                  onChange={(e) => setEditing({ ...editing, display_order: Number(e.target.value) || 0 })}
                />
              </label>

              {[
                ["headline", "Headline"],
                ["subheadline", "Deck / Subheadline"],
                ["author_name", "Author name"],
                ["read_time", "Read time (e.g. 6 min read)"],
                ["primary_cta_link", "Top recommendation affiliate link"],
                ["meta_title", "SEO meta title"],
              ].map(([k, label]) => (
                <label key={k} className="flex flex-col gap-1 text-sm">
                  <span className="text-muted-foreground">{label}</span>
                  <Input value={editing[k] ?? ""} onChange={(e) => setEditing({ ...editing, [k]: e.target.value })} />
                </label>
              ))}

              <ImageUpload
                label="Featured image"
                value={editing.hero_image_url ?? ""}
                password={password}
                onChange={(url) => setEditing({ ...editing, hero_image_url: url })}
              />
              <ImageUpload
                label="OG / social share image"
                value={editing.og_image_url ?? ""}
                password={password}
                onChange={(url) => setEditing({ ...editing, og_image_url: url })}
              />

              <label className="flex flex-col gap-1 text-sm">
                <span className="text-muted-foreground">SEO description</span>
                <Textarea value={editing.seo_description ?? ""} onChange={(e) => setEditing({ ...editing, seo_description: e.target.value })} />
              </label>
              <label className="flex flex-col gap-1 text-sm">
                <span className="text-muted-foreground">Article body (HTML)</span>
                <Textarea
                  rows={14}
                  className="font-mono text-xs"
                  value={editing.blog_content ?? ""}
                  onChange={(e) => setEditing({ ...editing, blog_content: e.target.value })}
                />
                <div className="mt-1 rounded-md bg-secondary/50 p-3 text-[11px] leading-relaxed text-muted-foreground">
                  <div className="mb-1 font-bold uppercase tracking-wider text-foreground">Viral building blocks</div>
                  <div>• Headings: <code>&lt;h2&gt;</code>, <code>&lt;h3&gt;</code> · Body: <code>&lt;p&gt;</code>, <code>&lt;strong&gt;</code>, <code>&lt;em&gt;</code></div>
                  <div>• <b>Pull quote:</b> <code>&lt;blockquote&gt;Your bold callout.&lt;/blockquote&gt;</code></div>
                  <div>• <b>Mid-story CTA button:</b> <code>&lt;a class="upworthy-cta" href="https://..."&gt;See Why This Is Trending Now&lt;/a&gt;</code></div>
                </div>
              </label>

              <div className="rounded-lg border border-dashed border-border p-3">
                <div className="mb-2 flex items-center justify-between">
                  <span className="text-sm font-medium">AI editorial generator</span>
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={generating || !editing.slug || !editing.category_name || !editing.headline}
                    onClick={async () => {
                      setGenerating(true);
                      try {
                        const out = await adminGenerateCampaignContent({
                          data: {
                            password,
                            slug: editing.slug,
                            category_name: editing.category_name,
                            headline: editing.headline,
                          },
                        });
                        setEditing({
                          ...editing,
                          partner_logos: out.partner_logos,
                          comparison_rows: out.comparison_rows,
                          blog_content: out.blog_content ?? editing.blog_content,
                          author_name: out.author_name ?? editing.author_name,
                          read_time: out.read_time ?? editing.read_time,
                        });
                        toast.success("Generated with AI");
                      } catch (e: any) {
                        toast.error(e.message || "Generation failed");
                      } finally {
                        setGenerating(false);
                      }
                    }}
                  >
                    {generating ? "Generating…" : "✨ Generate article + deals"}
                  </Button>
                </div>
                <p className="mb-2 text-xs text-muted-foreground">
                  Generates a 700-1000 word HTML article, author byline, read time, 6 partner brands and a 5-row comparison table.
                </p>
                <label className="mb-2 flex flex-col gap-1 text-xs">
                  <span className="text-muted-foreground">Partner logos (JSON array)</span>
                  <Textarea
                    rows={2}
                    value={typeof editing.partner_logos === "string" ? editing.partner_logos : JSON.stringify(editing.partner_logos ?? [], null, 2)}
                    onChange={(e) => setEditing({ ...editing, partner_logos: e.target.value })}
                  />
                </label>
                <label className="flex flex-col gap-1 text-xs">
                  <span className="text-muted-foreground">Comparison rows (JSON array)</span>
                  <Textarea
                    rows={4}
                    value={typeof editing.comparison_rows === "string" ? editing.comparison_rows : JSON.stringify(editing.comparison_rows ?? [], null, 2)}
                    onChange={(e) => setEditing({ ...editing, comparison_rows: e.target.value })}
                  />
                </label>
              </div>
            </div>
            <div className="mt-6 flex justify-end gap-2">
              <Button variant="outline" onClick={() => setEditing(null)}>Cancel</Button>
              <Button
                variant="outline"
                onClick={() => {
                  try {
                    const parseJsonField = (v: any, fallback: any) => {
                      if (Array.isArray(v) || (v && typeof v === "object")) return v;
                      if (typeof v === "string" && v.trim()) {
                        try { return JSON.parse(v); } catch { return fallback; }
                      }
                      return fallback;
                    };
                    const snapshot = {
                      ...editing,
                      partner_logos: parseJsonField(editing.partner_logos, []),
                      comparison_rows: parseJsonField(editing.comparison_rows, []),
                    };
                    localStorage.setItem("moneyme_admin_preview", JSON.stringify(snapshot));
                    window.open("/admin/preview", "_blank", "noopener,noreferrer");
                  } catch (e: any) {
                    toast.error(e.message || "Could not open preview");
                  }
                }}
              >
                Preview
              </Button>
              <Button onClick={() => save(editing)}>Save</Button>
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}
