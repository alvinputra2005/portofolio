"use client";

import { messages } from "@/data/translations";

import { useRef } from "react";
import { portfolioCvUrl } from "@/data/portfolio";
import { useContent } from "./content-provider";
import { Reveal } from "./reveal";
import { AboutIdCard } from "./about-id-card";

export function About() {
  const copy = messages.en;
  const { profile } = useContent();
  const section = useRef<HTMLElement>(null);
  const metrics = [
    { value: profile.statistics.projects, label: copy.aboutProjects, second: copy.aboutProjectsSecond },
    { value: profile.statistics.competitions, label: copy.aboutCompetitions, second: copy.aboutCompetitionsSecond },
    { value: profile.statistics.experience === null ? null : new Intl.NumberFormat("en").format(profile.statistics.experience), label: copy.aboutExperience, second: copy.aboutExperienceSecond },
  ];

  return <section ref={section} className="reference-about" id="tentang" aria-labelledby="about-title">
    <div className="container about-layout">
      {profile.aboutPortrait && <AboutIdCard src={profile.aboutPortrait} alt={`${copy.portraitAlt} ${profile.name}`} section={section} />}
      <Reveal delay={.1} className="reference-about-copy">
        <p className="reference-about-badge"><mark>{copy.aboutBadge}</mark></p>
        <h2 id="about-title">{copy.aboutQuestion} {profile.name}?</h2>
        <div className="reference-about-description">{profile.about.map(paragraph => <p key={paragraph}>{paragraph}</p>)}</div>
        <dl className="reference-about-stats" aria-label={copy.aboutStatsLabel}>
          {metrics.map(metric => <div key={metric.label}>
            <dt>{metric.label}<br />{metric.second}</dt><dd>{metric.value ?? "—"}</dd>
          </div>)}
        </dl>
        {metrics.some(metric => metric.value === null) && <p className="reference-about-stats-note">{copy.aboutStatsComing}</p>}
        <div className="reference-about-actions">
          <a className="profile-pill about-cv" href={profile.cvUrl || portfolioCvUrl} download>{copy.downloadCv}</a>
        </div>
      </Reveal>
    </div>
  </section>;
}
