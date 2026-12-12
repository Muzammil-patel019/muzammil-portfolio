"use client";
import { ArrowUpRight } from "@/components/ArrowUpRight";
import { useState } from "react";
import type { Resume } from "@/lib/resume";

export function Projects({
  projects,
  compact = false,
}: {
  projects: Resume["projects"];
  compact?: boolean;
}) {
  const [filter, setFilter] = useState("All work");
  const visible = projects.filter((p) => filter === "All work" || p.type === filter);
  const Heading = compact ? "h3" : "h2";

  return (
    <>
      <div className="work-filters" role="group" aria-label="Filter projects">
        {["All work", "Desktop", "Web"].map((f) => (
          <button key={f} type="button" aria-pressed={filter === f} onClick={() => setFilter(f)}>
            {f}
          </button>
        ))}
        <span className="filter-status" role="status">
          {visible.length} {visible.length === 1 ? "project" : "projects"}
        </span>
      </div>
      <div className="experience-grid">
        {visible.map((p) => (
          <article key={p.id} id={`project-${p.id}`} className="project-entry">
            <div className="project-info">
              <p className="meta">{p.client} / {p.type}</p>
              <Heading>{p.name}</Heading>
              <p className="project-period">{p.dates}</p>
            </div>
            <div className="project-body">
              {compact ? (
                <p>{p.bullets[0]}</p>
              ) : (
                <ul>{p.bullets.map((b, i) => <li key={i}>{b}</li>)}</ul>
              )}
              {p.tools.length > 0 && <p className="project-tools">{p.tools.join(" · ")}</p>}
              {compact && (
                <a className="text-link" href={`/projects#project-${p.id}`} aria-label={`View ${p.name} details`}>
                  View project <ArrowUpRight />
                </a>
              )}
            </div>
          </article>
        ))}
        {visible.length === 0 && <p>No {filter.toLowerCase()} projects. Select All work to see every project.</p>}
      </div>
    </>
  );
}
