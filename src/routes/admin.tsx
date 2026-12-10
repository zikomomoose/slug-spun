import { createFileRoute } from "@tanstack/react-router";
import { useState, useEffect, type FormEvent } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card } from "@/components/ui/card";
import { toast } from "sonner";
import { SiteHeader } from "@/components/SiteHeader";
import { CATEGORY_OPTIONS } from "@/lib/categories";
import { ImageUpload } from "@/components/admin/ImageUpload";
import {
  adminListData,
  adminUpsertCampaign,
  adminDeleteCampaign,
  adminUpsertArticle,
  adminDeleteArticle,
  adminListDeletedArticles,
  adminRestoreArticle,
  adminPurgeArticle,
  adminGenerateCampaignContent,
  adminExportClicksCsv,
  adminListClicks,
  adminInsertSampleClicks,
} from "@/lib/admin.functions";

export const Route = createFileRoute("/admin")({ component: AdminPage });

function slugify(s: string) {
  return s
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .slice(0, 80);
}

function AdminPage() {
  const [userId, setUserId] = useState<string | null | undefined>(undefined);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [signingIn, setSigningIn] = useState(false);

  useEffect(() => {
    sessionStorage.removeItem("moneyme_admin_pw");
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setUserId(session?.user.id ?? null);
    });
    return () => subscription.unsubscribe();
  }, []);

  async function signIn(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSigningIn(true);
    try {
      const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
      if (error) throw error;
    } catch {
      toast.error("Could not sign in. Check your email and password and try again.");
    } finally {
      setPassword("");
      setSigningIn(false);
    }
  }

  async function signOut() {
    try {
      const { error } = await supabase.auth.signOut({ scope: "local" });
      if (error) throw error;
    } catch {
      toast.error("Could not sign out. Try again.");
    }
  }

  if (userId) return <AdminDashboard key={userId} signOut={signOut} />;

  return (
    <div className="min-h-screen bg-background">
      <SiteHeader />
      <div className="container mx-auto max-w-md px-4 py-20">
        <h1 className="mb-4 font-serif text-3xl">Admin Access</h1>
        {userId === undefined ? (
          <p role="status">Checking your session…</p>
        ) : (
          <form className="flex flex-col gap-4" onSubmit={signIn}>
            <label className="grid gap-1">
              Email
              <Input type="email" autoComplete="username" value={email}
                onChange={(event) => setEmail(event.target.value)} required />
            </label>
            <label className="grid gap-1">
              Password
              <Input type="password" autoComplete="current-password" value={password}
                onChange={(event) => setPassword(event.target.value)} required />
            </label>
            <Button disabled={signingIn} type="submit">
              {signingIn ? "Signing in…" : "Sign in"}
            </Button>
          </form>
        )}
      </div>
    </div>
  );
}

function AdminDashboard({ signOut }: { signOut: () => Promise<void> }) {
  const [access, setAccess] = useState<"checking" | "ready" | "failed">("checking");
  const [loadAttempt, setLoadAttempt] = useState(0);
  const [campaigns, setCampaigns] = useState<any[]>([]);
  const [articles, setArticles] = useState<any[]>([]);
  const [leads, setLeads] = useState<any[]>([]);
  const [clicks, setClicks] = useState<any[]>([]);
  const [editingCampaign, setEditingCampaign] = useState<any | null>(null);
  const [editingArticle, setEditingArticle] = useState<any | null>(null);
  const [generating, setGenerating] = useState(false);

  useEffect(() => {
    let active = true;
    void adminListData().then((res) => {
      if (!active) return;
      setCampaigns(res.campaigns ?? []);
      setArticles(res.articles ?? []);
      setLeads(res.leads ?? []);
      setClicks(res.clicks ?? []);
      setAccess("ready");
    }).catch(() => {
      if (active) setAccess("failed");
    });
    return () => { active = false; };
  }, [loadAttempt]);

  async function refresh() {
    const res = await adminListData();
    setCampaigns(res.campaigns || []);
    setArticles(res.articles || []);
    setLeads(res.leads || []);
    setClicks(res.clicks || []);
  }

  function parseJsonField(v: any, fallback: any) {
    if (Array.isArray(v) || (v && typeof v === "object")) return v;
    if (typeof v === "string" && v.trim()) {
      try { return JSON.parse(v); } catch { return fallback; }
    }
    return fallback;
  }

  async function saveCampaign(c: any) {
    try {
      const payload: Record<string, any> = { ...c };
      payload.partner_logos = parseJsonField(payload.partner_logos, []);
      payload.comparison_rows = parseJsonField(payload.comparison_rows, []);
      for (const k of Object.keys(payload)) if (payload[k] === "") payload[k] = null;
      delete payload.created_at;
      delete payload.updated_at;
      delete payload.__isNew;
      if (!payload.slug) throw new Error("Please select a category (slug)");
      if (!payload.headline) throw new Error("Headline is required");
      if (!payload.category_name) throw new Error("Subcategory is required");
      await adminUpsertCampaign({ data: { campaign: payload, isNew: !!c.__isNew } });
      toast.success("Category saved");
      setEditingCampaign(null);
      await refresh();
    } catch (e: any) {
      toast.error(e.message || "Failed to save");
    }
  }

  async function removeCampaign(slug: string) {
    if (!confirm(`Delete category "${slug}" and ALL its articles?`)) return;
    try {
      await adminDeleteCampaign({ data: { slug } });
      toast.success("Deleted");
      await refresh();
    } catch (e: any) { toast.error(e.message); }
  }

  async function saveArticle(a: any) {
    try {
      const payload: Record<string, any> = { ...a };
      for (const k of Object.keys(payload)) if (payload[k] === "") payload[k] = null;
      delete payload.created_at;
      delete payload.updated_at;
      delete payload.__isNew;
      if (!payload.category_slug) throw new Error("Category is required");
      if (!payload.article_slug) throw new Error("Article URL slug is required");
      if (!payload.headline) throw new Error("Headline is required");
      await adminUpsertArticle({ data: { article: payload, isNew: !!a.__isNew } });
      toast.success("Article saved");
      setEditingArticle(null);
      await refresh();
    } catch (e: any) {
      toast.error(e.message || "Failed to save");
    }
  }

  async function removeArticle(id: string, headline: string) {
    if (!confirm(`Delete article "${headline}"? You can restore it from the Deleted Articles section.`)) return;
    try {
      await adminDeleteArticle({ data: { id } });
      toast.success("Moved to Deleted Articles");
      await refresh();
      await loadDeleted();
    } catch (e: any) { toast.error(e.message); }
  }

  const [deletedArticles, setDeletedArticles] = useState<any[]>([]);
  const [showDeleted, setShowDeleted] = useState(false);

  async function loadDeleted() {
    try {
      const res = await adminListDeletedArticles();
      setDeletedArticles(res.articles || []);
    } catch (e: any) { toast.error(e.message); }
  }

  async function restoreArticle(id: string) {
    try {
      await adminRestoreArticle({ data: { id } });
      toast.success("Restored");
      await refresh();
      await loadDeleted();
    } catch (e: any) { toast.error(e.message); }
  }

  async function purgeArticle(id: string, headline: string) {
    if (!confirm(`Permanently delete "${headline}"? This cannot be undone.`)) return;
    try {
      await adminPurgeArticle({ data: { id } });
      toast.success("Permanently deleted");
      await loadDeleted();
    } catch (e: any) { toast.error(e.message); }
  }

  if (access !== "ready") {
    return (
      <div className="min-h-screen bg-background">
        <SiteHeader />
        <div className="container mx-auto flex max-w-md flex-col gap-4 px-4 py-20">
          <h1 className="font-serif text-3xl">Admin Access</h1>
          <p role="status">{access === "checking"
            ? "Checking admin access…"
            : "Could not load the dashboard. Check that your account has the admin role."}</p>
          {access === "failed" && (
            <>
              <Button onClick={() => { setAccess("checking"); setLoadAttempt((attempt) => attempt + 1); }}>
                Retry
              </Button>
              <Button variant="outline" onClick={() => void signOut()}>Sign out</Button>
            </>
          )}
        </div>
      </div>
    );
  }

  const sortedCampaigns = [...campaigns].sort((a, b) => a.slug.localeCompare(b.slug));

  return (
    <div className="min-h-screen bg-background">
      <SiteHeader />
      <div className="container mx-auto px-4 py-10">
        <div className="mb-8 flex items-center justify-between">
          <h1 className="font-serif text-3xl">Admin</h1>
          <Button variant="outline" onClick={() => void signOut()}>
            Sign out
          </Button>
        </div>

        <section className="mb-12">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-xl font-semibold">Categories ({campaigns.length})</h2>
            <Button onClick={() => setEditingCampaign({ __isNew: true, slug: "", category_name: "", headline: "", subheadline: "", hero_image_url: "", primary_cta_link: "", cta_button_label: "", partner_logos: [], comparison_rows: [], seo_description: "", meta_title: "", og_image_url: "" })}>
              + New category
            </Button>
          </div>

          <div className="space-y-6">
            {sortedCampaigns.map((c) => {
              const catArticles = articles
                .filter((a) => a.category_slug === c.slug)
                .sort((a, b) => (b.display_order ?? 0) - (a.display_order ?? 0));
              return (
                <Card key={c.slug} className="p-5">
                  <div className="flex items-start justify-between gap-4">
                    <div className="min-w-0 flex-1">
                      <div className="font-mono text-xs text-muted-foreground">/{c.slug}</div>
                      <div className="mt-1 truncate font-semibold">{c.headline}</div>
                      <div className="text-xs text-muted-foreground">{c.category_name}</div>
                    </div>
                    <div className="flex shrink-0 gap-2">
                      <Button size="sm" variant="outline" onClick={() => setEditingCampaign(c)}>Edit category</Button>
                      <Button size="sm" variant="destructive" onClick={() => removeCampaign(c.slug)}>Delete</Button>
                    </div>
                  </div>

                  <div className="mt-5 border-t pt-4">
                    <div className="mb-3 flex items-center justify-between">
                      <h3 className="text-sm font-bold uppercase tracking-wider text-muted-foreground">
                        Articles ({catArticles.length})
                      </h3>
                      <Button size="sm" variant="outline" onClick={() => setEditingArticle({
                        __isNew: true,
                        category_slug: c.slug,
                        article_slug: "",
                        headline: "",
                        subheadline: "",
                        hero_image_url: "",
                        og_image_url: "",
                        blog_content: "",
                        author_name: "",
                        read_time: "",
                        primary_cta_link: c.primary_cta_link || "",
                        cta_button_label: c.cta_button_label || "Join 250k Others Who Saved",
                        meta_title: "",
                        seo_description: "",
                        display_order: (catArticles[0]?.display_order ?? 0) + 1,
                      })}>+ Add article</Button>
                    </div>

                    {catArticles.length === 0 ? (
                      <p className="text-sm text-muted-foreground">No articles yet. Add one to publish under this category.</p>
                    ) : (
                      <div className="space-y-2">
                        {catArticles.map((a) => (
                          <div key={a.id} className="flex items-center gap-3 rounded-md border p-3">
                            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-muted font-mono text-xs font-bold">
                              {a.display_order ?? 0}
                            </div>
                            <div className="min-w-0 flex-1">
                              <div className="truncate text-sm font-semibold">{a.headline}</div>
                              <div className="font-mono text-[11px] text-muted-foreground">/{c.slug}/{a.article_slug}</div>
                            </div>
                            <Button size="sm" variant="outline" onClick={() => setEditingArticle(a)}>Edit</Button>
                            <Button size="sm" variant="destructive" onClick={() => removeArticle(a.id, a.headline)}>Delete</Button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </Card>
              );
            })}
          </div>
        </section>

        <section className="mb-12">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-xl font-semibold">
              Deleted Articles{showDeleted ? ` (${deletedArticles.length})` : ""}
            </h2>
            <Button
              variant="outline"
              onClick={async () => {
                const next = !showDeleted;
                setShowDeleted(next);
                if (next) await loadDeleted();
              }}
            >
              {showDeleted ? "Hide" : "View deleted"}
            </Button>
          </div>
          {showDeleted && (
            <Card className="p-4">
              {deletedArticles.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  No deleted articles. Articles you delete will appear here and can be restored.
                </p>
              ) : (
                <div className="space-y-2">
                  {deletedArticles.map((a) => (
                    <div key={a.id} className="flex items-center gap-3 rounded-md border p-3">
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-sm font-semibold">{a.headline}</div>
                        <div className="font-mono text-[11px] text-muted-foreground">
                          /{a.category_slug}/{a.article_slug} · deleted {new Date(a.deleted_at).toLocaleString()}
                        </div>
                      </div>
                      <Button size="sm" onClick={() => restoreArticle(a.id)}>Restore</Button>
                      <Button size="sm" variant="destructive" onClick={() => purgeArticle(a.id, a.headline)}>
                        Delete forever
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          )}
        </section>

        <ClicksPanel clicks={clicks} campaigns={campaigns} />

        <section>
          <h2 className="mb-4 text-xl font-semibold">Leads ({leads.length})</h2>
          <Card className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="border-b bg-muted/40 text-left">
                <tr>
                  <th className="p-3">Date</th><th className="p-3">Name</th><th className="p-3">Email</th><th className="p-3">Source</th>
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
                {leads.length === 0 && <tr><td colSpan={4} className="p-6 text-center text-muted-foreground">No leads yet</td></tr>}
              </tbody>
            </table>
          </Card>
        </section>
      </div>

      {editingCampaign && (
        <CampaignModal
          editing={editingCampaign}
          setEditing={setEditingCampaign}
          onSave={saveCampaign}
        />
      )}

      {editingArticle && (
        <ArticleModal
          editing={editingArticle}
          setEditing={setEditingArticle}
          generating={generating}
          setGenerating={setGenerating}
          campaigns={campaigns}
          onSave={saveArticle}
          refresh={refresh}
        />
      )}
    </div>
  );
}

function CampaignModal({ editing, setEditing, onSave }: any) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4" onClick={() => setEditing(null)}>
      <Card className="max-h-[90vh] w-full max-w-2xl overflow-y-auto p-6" onClick={(e) => e.stopPropagation()}>
        <h3 className="mb-4 font-serif text-2xl">{editing.__isNew ? "New category" : "Edit category"}</h3>
        <div className="grid gap-3">
          <label className="flex flex-col gap-1 text-sm">
            <span className="text-muted-foreground">Slug / Category (URL: moneyme.ink/[slug])</span>
            <select className="h-9 rounded-md border border-input bg-transparent px-3 text-sm disabled:opacity-60"
              value={editing.slug ?? ""} disabled={!editing.__isNew}
              onChange={(e) => setEditing({ ...editing, slug: e.target.value, category_name: "" })}>
              <option value="">Select category…</option>
              {CATEGORY_OPTIONS.map((c) => (<option key={c.slug} value={c.slug}>/{c.slug} — {c.label}</option>))}
            </select>
          </label>

          <label className="flex flex-col gap-1 text-sm">
            <span className="text-muted-foreground">Subcategory</span>
            <select className="h-9 rounded-md border border-input bg-transparent px-3 text-sm"
              value={editing.category_name ?? ""} disabled={!editing.slug}
              onChange={(e) => setEditing({ ...editing, category_name: e.target.value })}>
              <option value="">Select subcategory…</option>
              {(CATEGORY_OPTIONS.find((c) => c.slug === editing.slug)?.subcategories ?? []).map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </label>

          {[
            ["headline", "Hub headline"],
            ["subheadline", "Hub deck / subheadline"],
            ["primary_cta_link", "Default affiliate link (used when an article doesn't override)"],
            ["cta_button_label", "Default CTA button label (e.g. Join 250k Others Who Saved)"],
            ["meta_title", "SEO meta title"],
          ].map(([k, label]) => (
            <label key={k} className="flex flex-col gap-1 text-sm">
              <span className="text-muted-foreground">{label}</span>
              <Input value={editing[k] ?? ""} onChange={(e) => setEditing({ ...editing, [k]: e.target.value })} />
            </label>
          ))}

          <ImageUpload label="Featured image (hub hero)" value={editing.hero_image_url ?? ""}
            onChange={(url) => setEditing({ ...editing, hero_image_url: url })} />
          <ImageUpload label="OG / social share image (recommended 1200 × 630 px)" value={editing.og_image_url ?? ""}
            onChange={(url) => setEditing({ ...editing, og_image_url: url })} />

          <label className="flex flex-col gap-1 text-sm">
            <span className="text-muted-foreground">SEO description</span>
            <Textarea value={editing.seo_description ?? ""} onChange={(e) => setEditing({ ...editing, seo_description: e.target.value })} />
          </label>

          <label className="flex flex-col gap-1 text-sm">
            <span className="text-muted-foreground">Partner logos (JSON array)</span>
            <Textarea rows={2}
              value={typeof editing.partner_logos === "string" ? editing.partner_logos : JSON.stringify(editing.partner_logos ?? [], null, 2)}
              onChange={(e) => setEditing({ ...editing, partner_logos: e.target.value })} />
          </label>
          <label className="flex flex-col gap-1 text-sm">
            <span className="text-muted-foreground">Comparison rows (JSON array — shown on every article in this category)</span>
            <Textarea rows={4}
              value={typeof editing.comparison_rows === "string" ? editing.comparison_rows : JSON.stringify(editing.comparison_rows ?? [], null, 2)}
              onChange={(e) => setEditing({ ...editing, comparison_rows: e.target.value })} />
          </label>
        </div>
        <div className="mt-6 flex justify-end gap-2">
          <Button variant="outline" onClick={() => setEditing(null)}>Cancel</Button>
          <Button onClick={() => onSave(editing)}>Save</Button>
        </div>
      </Card>
    </div>
  );
}

function ArticleModal({ editing, setEditing, generating, setGenerating, campaigns, onSave, refresh }: any) {
  const parentCampaign = campaigns.find((c: any) => c.slug === editing.category_slug);
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4" onClick={() => setEditing(null)}>
      <Card className="max-h-[90vh] w-full max-w-2xl overflow-y-auto p-6" onClick={(e) => e.stopPropagation()}>
        <h3 className="mb-1 font-serif text-2xl">{editing.__isNew ? "New article" : "Edit article"}</h3>
        <p className="mb-4 font-mono text-xs text-muted-foreground">
          /{editing.category_slug}/{editing.article_slug || "<article-slug>"}
        </p>
        <div className="grid gap-3">
          <label className="flex flex-col gap-1 text-sm">
            <span className="text-muted-foreground">Article URL slug (letters, numbers, hyphens only)</span>
            <div className="flex gap-2">
              <Input value={editing.article_slug ?? ""} disabled={!editing.__isNew}
                onChange={(e) => setEditing({ ...editing, article_slug: e.target.value })} />
              {editing.__isNew && (
                <Button type="button" size="sm" variant="outline"
                  onClick={() => setEditing({ ...editing, article_slug: slugify(editing.headline || "") })}>
                  From headline
                </Button>
              )}
            </div>
          </label>

          <label className="flex flex-col gap-1 text-sm">
            <span className="text-muted-foreground">Display order (higher = shown first)</span>
            <Input type="number" value={editing.display_order ?? 0}
              onChange={(e) => setEditing({ ...editing, display_order: Number(e.target.value) || 0 })} />
          </label>

          {[
            ["headline", "Headline"],
            ["subheadline", "Deck / Subheadline"],
            ["author_name", "Author name"],
            ["read_time", "Read time (e.g. 6 min read)"],
            ["primary_cta_link", `Affiliate link (leave blank to use category default${parentCampaign?.primary_cta_link ? `: ${parentCampaign.primary_cta_link}` : ""})`],
            ["cta_button_label", "CTA button label (e.g. Join 250k Others Who Saved)"],
            ["meta_title", "SEO meta title"],
          ].map(([k, label]) => (
            <label key={k} className="flex flex-col gap-1 text-sm">
              <span className="text-muted-foreground">{label}</span>
              <Input value={editing[k] ?? ""} onChange={(e) => setEditing({ ...editing, [k]: e.target.value })} />
            </label>
          ))}

          <ImageUpload label="Featured image" value={editing.hero_image_url ?? ""}
            onChange={(url) => setEditing({ ...editing, hero_image_url: url })} />
          <ImageUpload label="OG / social share image (recommended 1200 × 630 px)" value={editing.og_image_url ?? ""}
            onChange={(url) => setEditing({ ...editing, og_image_url: url })} />

          <label className="flex flex-col gap-1 text-sm">
            <span className="text-muted-foreground">SEO description</span>
            <Textarea value={editing.seo_description ?? ""} onChange={(e) => setEditing({ ...editing, seo_description: e.target.value })} />
          </label>

          <label className="flex flex-col gap-1 text-sm">
            <span className="text-muted-foreground">Article body (HTML)</span>
            <Textarea rows={14} className="font-mono text-xs" value={editing.blog_content ?? ""}
              onChange={(e) => setEditing({ ...editing, blog_content: e.target.value })} />
            <div className="mt-1 rounded-md bg-secondary/50 p-3 text-[11px] leading-relaxed text-muted-foreground">
              <div className="mb-1 font-bold uppercase tracking-wider text-foreground">Viral building blocks</div>
              <div>• Headings: <code>&lt;h2&gt;</code>, <code>&lt;h3&gt;</code> · Body: <code>&lt;p&gt;</code>, <code>&lt;strong&gt;</code>, <code>&lt;em&gt;</code></div>
              <div>• <b>Pull quote:</b> <code>&lt;blockquote&gt;Your bold callout.&lt;/blockquote&gt;</code></div>
              <div>• The <b>main CTA button</b> renders automatically below the article using the affiliate link + label above.</div>
            </div>
          </label>

          <div className="rounded-lg border border-dashed border-border p-3">
            <div className="mb-2 flex items-center justify-between">
              <span className="text-sm font-medium">AI editorial generator</span>
              <Button size="sm" variant="outline"
                disabled={generating || !editing.category_slug || !editing.headline || !parentCampaign?.category_name}
                onClick={async () => {
                  setGenerating(true);
                  try {
                    const out = await adminGenerateCampaignContent({
                      data: {
                        slug: editing.category_slug,
                        category_name: parentCampaign.category_name,
                        headline: editing.headline,
                      },
                    });
                    setEditing({
                      ...editing,
                      blog_content: out.blog_content ?? editing.blog_content,
                      author_name: out.author_name ?? editing.author_name,
                      read_time: out.read_time ?? editing.read_time,
                    });
                    // Also push partner_logos + comparison_rows up to the parent category
                    if (parentCampaign && (out.partner_logos?.length || out.comparison_rows?.length)) {
                      try {
                        await adminUpsertCampaign({
                          data: {
                            campaign: {
                              ...parentCampaign,
                              partner_logos: out.partner_logos ?? parentCampaign.partner_logos ?? [],
                              comparison_rows: out.comparison_rows ?? parentCampaign.comparison_rows ?? [],
                            },
                          },
                        });
                        await refresh?.();
                        toast.success("Generated article + updated category logos & comparison table");
                      } catch (e: any) {
                        toast.error("Article generated, but updating category JSON failed: " + (e.message || ""));
                      }
                    } else {
                      toast.success("Generated with AI");
                    }
                  } catch (e: any) {
                    toast.error(e.message || "Generation failed");
                  } finally {
                    setGenerating(false);
                  }
                }}>
                {generating ? "Generating…" : "✨ Generate article body"}
              </Button>
            </div>
            <p className="text-xs text-muted-foreground">
              Generates the HTML article body, byline, and read time — and refreshes the parent category's <b>partner logos</b> and <b>comparison table JSON</b> in the same shot.
            </p>
          </div>
        </div>
        <div className="mt-6 flex justify-end gap-2">
          <Button variant="outline" onClick={() => setEditing(null)}>Cancel</Button>
          <Button variant="outline" onClick={() => {
            try {
              const snapshot = { ...editing, parent: parentCampaign };
              localStorage.setItem("moneyme_admin_preview", JSON.stringify(snapshot));
              window.open("/admin/preview", "_blank", "noopener,noreferrer");
            } catch (e: any) {
              toast.error(e.message || "Could not open preview");
            }
          }}>Preview</Button>
          <Button onClick={() => onSave(editing)}>Save</Button>
        </div>
      </Card>
    </div>
  );
}

function ClicksPanel({ clicks: initialClicks, campaigns }: { clicks: any[]; campaigns: any[] }) {
  const [clicks, setClicks] = useState<any[]>(initialClicks);
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [filterCategory, setFilterCategory] = useState("");
  const [filterPlacement, setFilterPlacement] = useState("");
  const [exporting, setExporting] = useState(false);
  const [status, setStatus] = useState<"idle" | "loading" | "ready" | "error">(initialClicks.length ? "ready" : "idle");
  const [error, setError] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState<string | null>(initialClicks.length ? new Date().toISOString() : null);
  const [windowRange, setWindowRange] = useState<{ from: string; to: string; days: number } | null>(null);
  const [seeding, setSeeding] = useState(false);

  async function reload() {
    setStatus("loading");
    setError(null);
    try {
      const res = await adminListClicks({ data: { days: 30 } });
      setClicks(res.clicks);
      setWindowRange(res.window);
      setLastUpdated(res.fetchedAt);
      setStatus("ready");
    } catch (e: any) {
      setError(e?.message || "Failed to load clicks.");
      setStatus("error");
    }
  }

  // Always pull a fresh, server-timestamped snapshot on mount so a hard refresh
  // shows real current data (and surfaces errors if Supabase access fails).
  useEffect(() => {
    void reload();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function seedSample() {
    if (!confirm("Insert ~10 sample affiliate_clicks rows? They will be tagged [SAMPLE] in cta_label so you can find/delete them later.")) return;
    setSeeding(true);
    try {
      const res = await adminInsertSampleClicks();
      toast.success(`Inserted ${res.inserted} sample rows`);
      await reload();
    } catch (e: any) {
      toast.error(e?.message || "Failed to insert sample data");
    } finally {
      setSeeding(false);
    }
  }

  const filtered = clicks.filter((c) => {
    if (filterCategory && c.category_slug !== filterCategory) return false;
    if (filterPlacement && c.placement !== filterPlacement) return false;
    if (from && c.created_at < from) return false;
    if (to && c.created_at > to) return false;
    return true;
  });

  const byDay: Record<string, number> = {};
  const byCampaign: Record<string, number> = {};
  const byPlacement: Record<string, number> = {};
  for (const c of filtered) {
    const day = (c.created_at || "").slice(0, 10);
    if (day) byDay[day] = (byDay[day] || 0) + 1;
    const cat = c.category_slug || "(none)";
    byCampaign[cat] = (byCampaign[cat] || 0) + 1;
    const pl = c.placement || "(none)";
    byPlacement[pl] = (byPlacement[pl] || 0) + 1;
  }

  const placementOptions = Array.from(new Set(clicks.map((c) => c.placement).filter(Boolean))) as string[];
  const dayRows = Object.entries(byDay).sort((a, b) => b[0].localeCompare(a[0])).slice(0, 14);
  const campaignRows = Object.entries(byCampaign).sort((a, b) => b[1] - a[1]);
  const placementRows = Object.entries(byPlacement).sort((a, b) => b[1] - a[1]);

  async function exportCsv() {
    setExporting(true);
    try {
      const res = await adminExportClicksCsv({
        data: {
          from: from ? new Date(from).toISOString() : null,
          to: to ? new Date(to + "T23:59:59").toISOString() : null,
          category_slug: filterCategory || null,
          placement: filterPlacement || null,
        },
      });
      const blob = new Blob([res.csv], { type: "text/csv;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `affiliate-clicks-${new Date().toISOString().slice(0, 10)}.csv`;
      a.click();
      URL.revokeObjectURL(url);
      toast.success(`Exported ${res.count} clicks`);
    } catch (e: any) {
      toast.error(e.message || "Export failed");
    } finally {
      setExporting(false);
    }
  }

  const fmt = (iso: string | null) => (iso ? new Date(iso).toLocaleString() : "—");
  const isLoading = status === "loading";
  const isError = status === "error";
  const isEmpty = status === "ready" && clicks.length === 0;

  return (
    <section className="mb-12">
      <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold">Affiliate clicks</h2>
          <p className="text-xs text-muted-foreground">
            {isLoading ? "Loading…" : `Showing ${filtered.length} of ${clicks.length} clicks`}
            {windowRange && (
              <> · window: {fmt(windowRange.from)} → {fmt(windowRange.to)} ({windowRange.days}d)</>
            )}
            {lastUpdated && <> · last updated: {fmt(lastUpdated)}</>}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" onClick={reload} disabled={isLoading}>
            {isLoading ? "Refreshing…" : "Refresh"}
          </Button>
          <Button variant="outline" onClick={seedSample} disabled={seeding || isLoading}>
            {seeding ? "Inserting…" : "Insert sample data"}
          </Button>
          <Button onClick={exportCsv} disabled={exporting}>
            {exporting ? "Exporting…" : "Export CSV"}
          </Button>
        </div>
      </div>

      {isError && (
        <Card className="mb-4 border-destructive/40 bg-destructive/5 p-4 text-sm">
          <p className="font-semibold text-destructive">Couldn't load affiliate clicks</p>
          <p className="mt-1 text-xs text-muted-foreground">{error}</p>
          <p className="mt-1 text-xs text-muted-foreground">
            This usually means the admin session expired, the server function failed, or RLS is blocking the read.
          </p>
          <Button size="sm" variant="outline" className="mt-3" onClick={reload}>Try again</Button>
        </Card>
      )}

      <Card className="mb-4 grid gap-3 p-4 md:grid-cols-4">
        <label className="flex flex-col gap-1 text-xs">
          <span className="text-muted-foreground">From</span>
          <Input type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
        </label>
        <label className="flex flex-col gap-1 text-xs">
          <span className="text-muted-foreground">To</span>
          <Input type="date" value={to} onChange={(e) => setTo(e.target.value)} />
        </label>
        <label className="flex flex-col gap-1 text-xs">
          <span className="text-muted-foreground">Campaign</span>
          <select className="h-9 rounded-md border border-input bg-transparent px-2 text-sm"
            value={filterCategory} onChange={(e) => setFilterCategory(e.target.value)}>
            <option value="">All</option>
            {campaigns.map((c) => (<option key={c.slug} value={c.slug}>/{c.slug}</option>))}
          </select>
        </label>
        <label className="flex flex-col gap-1 text-xs">
          <span className="text-muted-foreground">Placement</span>
          <select className="h-9 rounded-md border border-input bg-transparent px-2 text-sm"
            value={filterPlacement} onChange={(e) => setFilterPlacement(e.target.value)}>
            <option value="">All</option>
            {placementOptions.map((p) => (<option key={p} value={p}>{p}</option>))}
          </select>
        </label>
      </Card>

      {isLoading && clicks.length === 0 ? (
        <Card className="p-8 text-center text-sm text-muted-foreground">Loading clicks from the database…</Card>
      ) : isEmpty ? (
        <Card className="p-8 text-center text-sm text-muted-foreground">
          No affiliate clicks recorded yet in the last 30 days.
          <br />
          Use “Insert sample data” to verify the panel renders aggregates.
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-3">
          <Card className="p-4">
            <h3 className="mb-3 text-sm font-bold uppercase tracking-wider text-muted-foreground">By day</h3>
            {dayRows.length === 0 ? <p className="text-xs text-muted-foreground">No clicks match filters</p> : (
              <table className="w-full text-sm">
                <tbody>
                  {dayRows.map(([day, n]) => (
                    <tr key={day} className="border-b last:border-0"><td className="py-1.5 font-mono text-xs">{day}</td><td className="py-1.5 text-right font-bold">{n}</td></tr>
                  ))}
                </tbody>
              </table>
            )}
          </Card>
          <Card className="p-4">
            <h3 className="mb-3 text-sm font-bold uppercase tracking-wider text-muted-foreground">By campaign</h3>
            {campaignRows.length === 0 ? <p className="text-xs text-muted-foreground">No clicks match filters</p> : (
              <table className="w-full text-sm">
                <tbody>
                  {campaignRows.map(([cat, n]) => (
                    <tr key={cat} className="border-b last:border-0"><td className="truncate py-1.5 font-mono text-xs">{cat}</td><td className="py-1.5 text-right font-bold">{n}</td></tr>
                  ))}
                </tbody>
              </table>
            )}
          </Card>
          <Card className="p-4">
            <h3 className="mb-3 text-sm font-bold uppercase tracking-wider text-muted-foreground">By placement</h3>
            {placementRows.length === 0 ? <p className="text-xs text-muted-foreground">No clicks match filters</p> : (
              <table className="w-full text-sm">
                <tbody>
                  {placementRows.map(([pl, n]) => (
                    <tr key={pl} className="border-b last:border-0"><td className="truncate py-1.5 font-mono text-xs">{pl}</td><td className="py-1.5 text-right font-bold">{n}</td></tr>
                  ))}
                </tbody>
              </table>
            )}
          </Card>
        </div>
      )}
    </section>
  );
}
