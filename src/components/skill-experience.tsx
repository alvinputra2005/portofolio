"use client";

import { messages } from "@/data/translations";

import Image from "next/image";
import { useContent } from "./content-provider";
import { Reveal } from "./reveal";
import { TechStack } from "./tech-stack";

function SkillCategoryIcon({ kind }: { kind: string }) {
  return <svg width="25" height="25" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    {kind === "design" ? <>
      <path fillRule="evenodd" d="M3 2.5 17 6l2 9-5 5-9-2L1.5 4l7.1 7.1a3 3 0 1 0 1.5-1.5L3 2.5ZM11 11a1 1 0 1 1 0 2 1 1 0 0 1 0-2Z" clipRule="evenodd" />
      <path d="m15.4 21.4 6-6a1.4 1.4 0 0 0-2-2l-6 6a1.4 1.4 0 0 0 2 2Z" />
    </> : kind === "backend" ? <>
      <path fillRule="evenodd" d="M4 2a2 2 0 0 0-2 2v5a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V4a2 2 0 0 0-2-2H4Zm1 3a1.5 1.5 0 1 1 0 3 1.5 1.5 0 0 1 0-3Zm6 1h8v1h-8V6ZM4 13a2 2 0 0 0-2 2v5a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-5a2 2 0 0 0-2-2H4Zm1 3a1.5 1.5 0 1 1 0 3 1.5 1.5 0 0 1 0-3Zm6 1h8v1h-8v-1Z" clipRule="evenodd" />
    </> : <path d="M6 5 0 12l6 7 2-2-4.3-5L8 7 6 5Zm12 0-2 2 4.3 5-4.3 5 2 2 6-7-6-7ZM13 2 8.5 22h2.8l4.5-20H13Z" />}
  </svg>;
}

function duration(months: number) {
  const years = Math.floor(months / 12);
  const remaining = months % 12;
  return [
    years ? `${years} ${years === 1 ? "year" : "years"}` : "",
    remaining ? `${remaining} ${remaining === 1 ? "month" : "months"}` : "",
  ].filter(Boolean).join(" ");
}

export function SkillExperience() {
  const copy = messages.en;
  const {skillGroups}=useContent();
  const maxMonths = skillGroups.reduce(
    (max, group) => group.skills.reduce((longest, skill) => Math.max(longest, skill.months ?? 0), max),
    1,
  );

  return <section className="reference-experience skill-experience-section" id="tech-stack" aria-labelledby="skills-title">
    <div className="container skills-layout">
      <Reveal><h2 className="reference-experience-title" id="skills-title"><mark>{copy.skillsTitle}</mark></h2></Reveal>
      <TechStack />
      <div className="reference-experience-grid skill-experience-grid">
        {skillGroups.map((group, index) => {
          return <Reveal key={group.id} delay={index * .08} className="reference-experience-column">
            <article className="skill-experience-card" aria-labelledby={`skills-${group.id}`}>
              <div className="skill-card-heading"><span className="skill-card-icon"><SkillCategoryIcon kind={group.icon} /></span><h3 id={`skills-${group.id}`}>{group.title}</h3></div>
              <ul className="skill-experience-list">
                {group.skills.map(skill => <li key={skill.name} data-months={skill.months}>
                  <div className="skill-experience-row">{skill.icon && <Image src={skill.icon} width={26} height={26} alt="" unoptimized />}<span>{skill.name}</span>{skill.months !== undefined && <span className="skill-duration">{duration(skill.months)}</span>}</div>
                  {skill.months !== undefined && <div className="skill-duration-track" aria-hidden="true"><span style={{ width: `${skill.months / maxMonths * 100}%` }} /></div>}
                </li>)}
              </ul>
            </article>
          </Reveal>;
        })}
      </div>
    </div>
  </section>;
}
