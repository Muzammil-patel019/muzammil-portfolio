import { ArrowUpRight } from "@/components/ArrowUpRight";
import { groupSkills } from "@/lib/resume-layout";
import { DownloadResume } from "@/components/DownloadResume";
import { Header } from "@/components/Header";
import { WorkShowcase } from "@/components/WorkShowcase";
import { PortfolioIntro } from "@/components/PortfolioIntro";
import { Projects } from "@/components/Projects";
import { publicResume } from "@/lib/server";
export const dynamic = "force-dynamic";
export default async function Home() {
  const r = await publicResume();
  return (
    <>
      <Header name={r.name} />
      <main id="main" className="profile-home">
        <section className="hero">
          <div className="hero-copy">
            <p className="eyebrow">
              <span>{r.title}</span>{r.location && <span>{r.location}</span>}
            </p>
            <h1>
              Good software.
              <br />
              <em>Bad day<svg viewBox="0 0 300 20" preserveAspectRatio="none" aria-hidden="true">
                <path d="M4 16Q105 -2 296 7Q143 7 5 20Z" fill="currentColor" />
              </svg></em>
              <br />
              for bugs<span className="headline-dot">.</span>
            </h1>
            <p className="intro">{r.summary}</p>
            <div className="hero-actions">
              <a className="button" href="/resume">
                Read my resume <ArrowUpRight />
              </a>
              <DownloadResume resume={r} secondary />
              <a className="text-link" href="#experience">
                Explore my experience <span aria-hidden="true">↓</span>
              </a>
            </div>
          </div>
          <WorkShowcase projects={r.projects} />
        </section>
        <PortfolioIntro />
        <section className="section" id="experience">
          <div className="section-heading">
            <p className="eyebrow">01 / Experience</p>
            <h2>Healthcare <em>automation.</em></h2>
          </div>
          {r.employer && (
            <div className="employer">
              <h3>{r.employer}</h3>
              <p>{[r.title, r.employmentDates].filter(Boolean).join(" · ")}</p>
            </div>
          )}
          <Projects projects={r.projects} compact />
        </section>
        {r.skills.length > 0 && (
          <section className="section" id="skills">
            <div className="section-heading">
              <p className="eyebrow">02 / Toolkit</p>
              <h2>Technical <em>skills.</em></h2>
            </div>
            <dl className="profile-skills">
              {groupSkills(r.skills).map(({ label, skills }) => (
                <div key={label}>
                  <dt>{label}</dt>
                  <dd>{skills.join(" · ")}</dd>
                </div>
              ))}
            </dl>
          </section>
        )}
        <section id="contact" className="section">
          <div className="section-heading">
            <p className="eyebrow">{r.skills.length ? "03" : "02"} / Contact</p>
            <h2>Let’s <em>connect.</em></h2>
          </div>
          <div className="profile-contact">
            <a className="email" href={`mailto:${r.email}`}>
              <span>{r.email}</span><ArrowUpRight />
            </a>
            <div className="social-links">
              <a href="https://github.com/Muzammil-patel019">GitHub <ArrowUpRight /></a>
              <a href={r.linkedin || "https://www.linkedin.com/in/muzammil-patel-375381224/"}>LinkedIn <ArrowUpRight /></a>
            </div>
          </div>
        </section>
      </main>
      <footer className="profile-footer">
        <span>{r.name} · {r.location}</span>
        <a href="#main">Back to top ↑</a>
        <a href="/login">Owner login</a>
      </footer>
    </>
  );
}
