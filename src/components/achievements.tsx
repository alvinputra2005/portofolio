"use client";

import { messages } from "@/data/translations";

import Image from "next/image";
import Link from "next/link";
import { Award } from "lucide-react";
import { articleCopy, articleHref } from "@/lib/cms/articles";
import { useContent } from "./content-provider";
import { DocumentationGallery } from "./documentation-gallery";
import { Reveal } from "./reveal";
import { ArticleCardLink } from "./article-card-link";

export function Achievements({archive = false}: {archive?: boolean}) {
  const copy = messages.en;
  const { achievements } = useContent();

  return <section className="reference-experience reference-achievements" id={archive ? undefined : "pencapaian"} aria-labelledby={archive ? "article-page-title" : "achievements-title"}>
    <div className="container achievements-layout">
      {!archive && <Reveal>
        <h2 className="reference-experience-title" id="achievements-title"><mark>{copy.achievementsTitle}</mark></h2>
      </Reveal>}
      <div className="reference-experience-grid">
        {(archive ? achievements : achievements.slice(0, 3)).map((achievement, index) => <Reveal key={achievement.id} delay={Math.min(index, 2) * .08} className="reference-experience-column">
          <article className="achievement-card article-card" aria-labelledby={`${achievement.id}-title`}>
            <ArticleCardLink section="pencapaian" id={achievement.id} title={achievement.title}>
            <div className="reference-experience-meta">
              <div className={`reference-experience-logo${achievement.logo ? " has-image" : ""}`}>
                {achievement.logo ? <Image src={achievement.logo} alt={achievement.title} width={50} height={50} /> : <><Award size={24} strokeWidth={1.4} aria-hidden="true" /><span>{copy.experienceLogo}</span></>}
              </div>
              <div><h3 className="reference-experience-company" id={`${achievement.id}-title`}>{achievement.title}</h3><p className="reference-experience-period">{achievement.year} <span aria-hidden="true">·</span> {achievement.role}</p></div>
            </div>
            <DocumentationGallery layout="cover" photos={achievement.photos} summary={achievement.summary || achievement.description} label={`${copy.achievementsGallery}: ${achievement.title}`} photoLabel={`${copy.experiencePhoto} ${achievement.title}`} placeholder={copy.experiencePhotoComing} />
            </ArticleCardLink>
          </article>
        </Reveal>)}
      </div>
      {!archive && <div className="article-list-action"><Link className="button button-primary" href={articleHref("pencapaian")}>{articleCopy.en.allAchievements}</Link></div>}
    </div>
  </section>;
}
