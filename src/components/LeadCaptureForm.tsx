import { useState } from "react";
import { z } from "zod";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";

const schema = z.object({
  name: z.string().trim().min(1, "Name required").max(100),
  email: z.string().trim().email("Invalid email").max(255),
});

export function LeadCaptureForm({ sourceSlug }: { sourceSlug: string }) {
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
    toast.success("Thanks! We'll be in touch.");
    setName("");
    setEmail("");
  };

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-3 max-w-md">
      <Input
        placeholder="Your name"
        value={name}
        onChange={(e) => setName(e.target.value)}
        maxLength={100}
        required
      />
      <Input
        type="email"
        placeholder="Email address"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        maxLength={255}
        required
      />
      <Button type="submit" disabled={loading}>
        {loading ? "Submitting..." : "Get Started"}
      </Button>
    </form>
  );
}
