import { useState } from "react";
import { z } from "zod";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import { ArrowRight } from "lucide-react";

const schema = z.object({
  name: z.string().trim().min(1, "Name required").max(100),
  email: z.string().trim().email("Invalid email").max(255),
});

export function LeadCaptureForm({
  sourceSlug,
  ctaLabel = "Get Exclusive Access",
}: { sourceSlug: string; ctaLabel?: string }) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = schema.safeParse({ name, email });
    if (!parsed.success) {
      toast.error(parsed.error.issues[0].message);
      return;
    }
    setLoading(true);
    const { error } = await supabase.from("leads").insert({
      name: parsed.data.name,
      email: parsed.data.email,
      source_slug: sourceSlug,
    });
    setLoading(false);
    if (error) {
      toast.error("Failed to submit. Try again.");
      return;
    }
    toast.success("You're in. Check your inbox for verified savings.");
    setName("");
    setEmail("");
  };

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-3">
      <Input
        placeholder="Your full name"
        value={name}
        onChange={(e) => setName(e.target.value)}
        maxLength={100}
        required
        className="h-12 rounded-lg border-border bg-background/60"
      />
      <Input
        type="email"
        placeholder="you@email.com"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        maxLength={255}
        required
        className="h-12 rounded-lg border-border bg-background/60"
      />
      <Button
        type="submit"
        disabled={loading}
        className="group h-12 rounded-lg bg-primary text-primary-foreground transition-all hover:shadow-[var(--shadow-glow)]"
      >
        {loading ? "Submitting..." : ctaLabel}
        <ArrowRight className="ml-1 h-4 w-4 transition-transform group-hover:translate-x-1" />
      </Button>
      <p className="text-xs text-muted-foreground">
        No spam. Unsubscribe anytime. We respect your privacy.
      </p>
    </form>
  );
}
