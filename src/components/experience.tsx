"use client";

import { messages } from "@/data/translations";

import Image from "next/image";
import Link from "next/link";
import { Building2 } from "lucide-react";
import { articleCopy, articleHref } from "@/lib/cms/articles";
import { useContent } from "./content-provider";
import { Reveal } from "./reveal";
import { DocumentationGallery } from "./documentation-gallery";
import { ArticleCardLink } from "./article-card-link";

export function Experience({archive = false}: {archive?: boolean}) {
  const copy = messages.en;
  const { experiences } = useContent();

  return <section className="experience-section reference-experience" id={archive ? undefined : "pengalaman"} aria-labelledby={archive ? "article-page-title" : "experience-title"}>
    <div className="container experience-layout">
      {!archive && <Reveal><h2 className="reference-experience-title" id="experience-title"><mark>{copy.experienceTitle}</mark></h2></Reveal>}
      <div className="reference-experience-grid">
        {experiences.map((experience, index) => <Reveal key={experience.id} delay={index * .08} className="reference-experience-column">
          <article className="reference-experience-card article-card" aria-labelledby={`${experience.id}-title`}>
            <ArticleCardLink section="pengalaman" id={experience.id} title={experience.role}>
            <div className="reference-experience-meta reference-experience-meta--with-range">
              <div className={`reference-experience-logo${experience.logo ? " has-image" : ""}`}>
                {experience.logo ? <Image src={experience.logo} alt={experience.company} width={50} height={50} /> : <><Building2 size={24} strokeWidth={1.4} aria-hidden="true" /><span>{copy.experienceLogo}</span></>}
              </div>
              <div>
                <p className="reference-experience-company">{experience.company}</p>
                <p className="reference-experience-period">{experience.period} <span aria-hidden="true">·</span> <span className="reference-experience-role" id={`${experience.id}-title`}>{experience.role}</span></p>
                {experience.dateRange && <p className="reference-experience-date-range">{experience.dateRange}</p>}
              </div>
            </div>
            <DocumentationGallery layout="single" summary={experience.summary || experience.description} cropY={experience.cropY} photos={experience.photos} label={`${copy.experienceGallery}: ${experience.type}`} photoLabel={`${copy.experiencePhoto} ${experience.type}`} placeholder={copy.experiencePhotoComing} />
            </ArticleCardLink>
          </article>
        </Reveal>)}
      </div>
      {!archive && experiences.some(experience => experience.isPlaceholder) && <p className="reference-experience-note">{copy.experienceDetailsComing}</p>}
      {!archive && <div className="article-list-action"><Link className="button button-primary" href={articleHref("pengalaman")}>{articleCopy.en.allExperience}</Link></div>}
    </div>
  </section>;
}
