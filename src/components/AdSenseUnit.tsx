import { useEffect, useRef, useState } from "react";

declare global {
  interface Window {
    adsbygoogle?: unknown[];
  }
}

interface AdSenseUnitProps {
  client?: string;
  slot: string;
  format?: string;
  layoutKey?: string;
  responsive?: boolean;
  className?: string;
  style?: React.CSSProperties;
}

export function AdSenseUnit({
  client = "ca-pub-7549173594801158",
  slot,
  format = "auto",
  layoutKey,
  responsive = true,
  className,
  style,
}: AdSenseUnitProps) {
  const insRef = useRef<HTMLModElement | null>(null);
  const pushed = useRef(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (document.querySelector(`script[src*="pagead2.googlesyndication.com/pagead/js/adsbygoogle.js"]`)) return;

    const script = document.createElement("script");
    script.async = true;
    script.src = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${client}`;
    script.crossOrigin = "anonymous";
    document.head.appendChild(script);
  }, [client]);

  useEffect(() => {
    if (!mounted || pushed.current) return;
    try {
      (window.adsbygoogle = window.adsbygoogle || []).push({});
      pushed.current = true;
    } catch (err) {
      console.error("AdSense push failed", err);
    }
  }, [mounted]);

  if (!mounted) {
    return <div className={className} style={style} aria-hidden="true" />;
  }

  return (
    <ins
      ref={insRef}
      className={`adsbygoogle ${className ?? ""}`}
      style={{ display: "block", ...style }}
      data-ad-client={client}
      data-ad-slot={slot}
      data-ad-format={format}
      {...(layoutKey ? { "data-ad-layout-key": layoutKey } : {})}
      {...(format === "fluid" ? {} : { "data-full-width-responsive": responsive ? "true" : "false" })}
    />
  );
}

