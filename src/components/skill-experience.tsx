"use client";

import { messages } from "@/data/translations";

import Image from "next/image";
import { Code2, PenTool, Server } from "lucide-react";
import { useContent } from "./content-provider";
import { Reveal } from "./reveal";
import { TechStack } from "./tech-stack";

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
  const icons = { design: PenTool, frontend: Code2, backend: Server };

  return <section className="reference-experience skill-experience-section" id="tech-stack" aria-labelledby="skills-title">
    <div className="container skills-layout">
      <Reveal><h2 className="reference-experience-title" id="skills-title"><mark>{copy.skillsTitle}</mark></h2></Reveal>
      <TechStack />
      <div className="reference-experience-grid skill-experience-grid">
        {skillGroups.map((group, index) => {
          const Icon = icons[group.icon] || Code2;
          return <Reveal key={group.id} delay={index * .08} className="reference-experience-column">
            <article className="skill-experience-card" aria-labelledby={`skills-${group.id}`}>
              <div className="skill-card-heading"><span className="skill-card-icon"><Icon size={25} strokeWidth={1.6} aria-hidden="true" /></span><h3 id={`skills-${group.id}`}>{group.title}</h3></div>
              <p className="skill-card-description">{group.description}</p>
              {group.skills.some(skill => skill.months !== undefined) && <p className="skill-duration-label">{copy.skillsDuration}</p>}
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
