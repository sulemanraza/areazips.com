import type { ReactNode } from "react";

/** The map with the stats bar above it (ZIP map, distance, county). */
export function MapColumn({
  stats,
  children,
}: {
  stats: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="map-col">
      {stats}
      {children}
    </div>
  );
}
