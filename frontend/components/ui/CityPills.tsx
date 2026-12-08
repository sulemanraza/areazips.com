import Link from "next/link";
import { LAUNCH_CITIES, cityPath, stateAbbr } from "@/lib/us/locations";

/**
 * Links to the launch city pages as pills ("Houston, TX"), with an optional
 * h3 above them (left out where the section's h2 already says it).
 */
export function CityPills({ title }: { title?: string }) {
  return (
    <>
      {title ? <h3 className="cities-title">{title}</h3> : null}
      <ul className="cities">
        {LAUNCH_CITIES.map((c) => (
          <li key={`${c.state}-${c.slug}`}>
            <Link prefetch={false} href={cityPath(c)}>
              {c.name}, {stateAbbr(c.state)}
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}
