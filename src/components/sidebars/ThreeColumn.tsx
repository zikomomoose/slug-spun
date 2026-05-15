import { LeftRail } from "./LeftRail";
import { RightRail } from "./RightRail";

/**
 * 3-column layout wrapper.
 * - Desktop (lg+): [220px] [main] [300px]
 * - Mobile/tablet: main first, then left rail, then right rail (stacked below).
 *   Sidebars NEVER replace or hide the main content on mobile — pre-lander integrity.
 */
export function ThreeColumn({
  children,
  isHome = false,
}: {
  children: React.ReactNode;
  isHome?: boolean;
}) {
  return (
    <div className="container mx-auto px-4 py-10 md:py-14">
      <div className="grid grid-cols-1 gap-8 md:grid-cols-[200px_minmax(0,1fr)] md:gap-8 xl:grid-cols-[220px_minmax(0,1fr)_300px] xl:gap-10">
        <div className="order-2 md:order-1">
          <LeftRail />
        </div>
        <main className="order-1 min-w-0 md:order-2">{children}</main>
        <div className="order-3 md:col-span-2 xl:order-3 xl:col-span-1">
          <RightRail isHome={isHome} />
        </div>
      </div>
    </div>
  );
}
