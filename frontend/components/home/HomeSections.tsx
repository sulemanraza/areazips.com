import Link from "next/link";
import { Icon } from "@/components/ui/Icon";
import { LAUNCH_CITIES, cityPath, stateAbbr } from "@/lib/us/locations";
import { FEATURES, TOOL_LINKS, USE_CASES } from "./content";

/** Six feature cards. */
export function Features() {
  return (
    <section className="sec" aria-labelledby="features-title">
      <span className="eyebrow">Built for real territory work</span>
      <h2 id="features-title">What you can do with AreaZips</h2>
      <p className="sec-intro">
        We built AreaZips around the everyday jobs of marketing, delivery and
        sales teams.
      </p>
      <div className="feats">
        {FEATURES.map((f) => (
          <div className="card feat" key={f.title}>
            <span className="tile">
              <Icon name={f.icon} />
            </span>
            <h3>{f.title}</h3>
            <p>{f.text}</p>
          </div>
        ))}
      </div>
    </section>
  );
}

/** Five use-case cards. */
export function UseCases() {
  return (
    <section className="sec" aria-labelledby="jobs-title">
      <span className="eyebrow">Use cases</span>
      <h2 id="jobs-title">One radius, many jobs</h2>
      <ul className="jobs">
        {USE_CASES.map((u) => (
          <li key={u.title}>
            <h3>{u.title}</h3>
            <p>{u.text}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** Links to the other tools and the launch city pages. */
export function ToolLinks() {
  return (
    <section className="sec" aria-labelledby="tools-title">
      <span className="eyebrow">More free tools</span>
      <h2 id="tools-title">Everything ZIP, in one place</h2>
      <div className="tool-links">
        {TOOL_LINKS.map((t) => (
          <Link className="card" href={t.href} key={t.href}>
            <b>{t.title}</b>
            <span>{t.text}</span>
          </Link>
        ))}
      </div>
      <h3 className="cities-title">ZIP code maps for popular cities</h3>
      <ul className="cities">
        {LAUNCH_CITIES.map((c) => (
          <li key={`${c.state}-${c.slug}`}>
            <Link href={cityPath(c)}>
              {c.name}, {stateAbbr(c.state)}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
