import { ShieldCheck, ArrowRight, Mail } from "lucide-react";
import { LeadCaptureForm } from "@/components/LeadCaptureForm";

export function RightRail({ isHome = false }: { isHome?: boolean }) {
  return (
    <aside className="space-y-8">
      {/* Featured Deal */}
      <section className="border-2 border-foreground bg-background p-5 shadow-[4px_4px_0_0_var(--color-foreground)]">
        <div className="mb-3 flex items-center gap-2">
          <span className="inline-flex items-center gap-1 bg-primary px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-widest text-primary-foreground">
            <ShieldCheck className="h-3 w-3" /> Verified
          </span>
          <span className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Featured Deal</span>
        </div>
        <h3 className="font-display text-lg font-black leading-tight text-foreground">
          Top-rated picks across health, home & insurance — vetted by our editors.
        </h3>
        <p className="mt-2 text-xs text-muted-foreground">
          Hand-picked offers we'd actually use ourselves.
        </p>
        <a
          href="/"
          className="mt-4 inline-flex w-full items-center justify-center gap-2 border-2 border-foreground bg-primary px-3 py-2.5 text-xs font-extrabold uppercase tracking-wider text-primary-foreground transition-all hover:opacity-90"
        >
          See This Week's Picks <ArrowRight className="h-3.5 w-3.5" />
        </a>
      </section>

      {/* AdSense slot — homepage only */}
      {isHome && (
        <section
          id="adsense-300x250"
          aria-label="Advertisement"
          className="mx-auto flex h-[250px] w-[300px] items-center justify-center border border-dashed border-border bg-muted/30 text-[10px] font-bold uppercase tracking-widest text-muted-foreground"
        >
          {/* Google AdSense 300x250 placeholder */}
          Ad · 300 × 250
        </section>
      )}

      {/* Sticky Newsletter */}
      <section className="sticky top-24 border-2 border-foreground bg-secondary p-5 shadow-[4px_4px_0_0_var(--color-foreground)]">
        <div className="mb-3 flex items-center gap-2 border-b-2 border-foreground pb-2">
          <Mail className="h-4 w-4" />
          <h3 className="font-display text-xs font-extrabold uppercase tracking-widest">Join MoneyMe Weekly</h3>
        </div>
        <p className="mb-3 text-xs text-foreground/80">
          One short email. The best deals, vetted picks, and stories — every Friday.
        </p>
        <LeadCaptureForm sourceSlug="sidebar_newsletter" ctaLabel="Subscribe Free" />
      </section>
    </aside>
  );
}
