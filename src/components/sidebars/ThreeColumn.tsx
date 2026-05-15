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
      <div className="grid grid-cols-1 gap-8 min-[960px]:grid-cols-[180px_minmax(0,1fr)_260px] min-[960px]:gap-6 xl:grid-cols-[220px_minmax(0,1fr)_300px] xl:gap-10">
        <div className="order-2 min-[960px]:order-1">
          <LeftRail />
        </div>
        <main className="order-1 min-w-0 min-[960px]:order-2">{children}</main>
        <div className="order-3 min-[960px]:order-3">
          <RightRail isHome={isHome} />
        </div>
      </div>
    </div>
  );
}
