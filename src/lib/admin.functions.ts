import { createServerFn } from "@tanstack/react-start";
import { supabaseAdmin } from "@/integrations/supabase/client.server";

function checkPassword(password: string) {
  const expected = process.env.ADMIN_PASSWORD;
  if (!expected) throw new Error("Admin password not configured");
  if (password !== expected) throw new Error("Invalid password");
}

export const adminLogin = createServerFn({ method: "POST" })
  .inputValidator((d: { password: string }) => d)
  .handler(async ({ data }) => {
    checkPassword(data.password);
    return { ok: true };
  });

export const adminListData = createServerFn({ method: "POST" })
  .inputValidator((d: { password: string }) => d)
  .handler(async ({ data }) => {
    checkPassword(data.password);
    const [campaigns, leads] = await Promise.all([
      supabaseAdmin.from("campaigns").select("*").order("slug"),
      supabaseAdmin.from("leads").select("*").order("created_at", { ascending: false }).limit(200),
    ]);
    if (campaigns.error) throw campaigns.error;
    if (leads.error) throw leads.error;
    return { campaigns: campaigns.data, leads: leads.data };
  });

export const adminUpsertCampaign = createServerFn({ method: "POST" })
  .inputValidator((d: { password: string; campaign: Record<string, any> }) => d)
  .handler(async ({ data }) => {
    checkPassword(data.password);
    const { error } = await supabaseAdmin.from("campaigns").upsert(data.campaign, { onConflict: "slug" });
    if (error) throw error;
    return { ok: true };
  });

export const adminDeleteCampaign = createServerFn({ method: "POST" })
  .inputValidator((d: { password: string; slug: string }) => d)
  .handler(async ({ data }) => {
    checkPassword(data.password);
    const { error } = await supabaseAdmin.from("campaigns").delete().eq("slug", data.slug);
    if (error) throw error;
    return { ok: true };
  });
