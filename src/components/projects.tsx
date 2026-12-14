"use client";

import { messages } from "@/data/translations";

import Image from "next/image";
import { imageUrl } from "@/lib/image-url";
import Link from "next/link";
import { Monitor } from "lucide-react";
import { articleCopy, articleHref } from "@/lib/cms/articles";
import { projectCategoryLabel } from "@/lib/cms/model";
import { useContent } from "./content-provider";
import { DocumentationGallery } from "./documentation-gallery";
import { Reveal } from "./reveal";
import { ArticleCardLink } from "./article-card-link";

export function Projects({archive = false}: {archive?: boolean}) {
  const copy = messages.en;
  const { softwareProjects } = useContent();

  return <section className="reference-experience reference-projects" id={archive ? undefined : "proyek"} aria-labelledby={archive ? "article-page-title" : "projects-title"}>
    <div className="container projects-layout">
      {!archive && <Reveal><h2 className="reference-experience-title" id="projects-title"><mark>{copy.projectsTitle}</mark></h2></Reveal>}
      <div className="reference-experience-grid">
        {(archive ? softwareProjects : softwareProjects.slice(0, 3)).map((project, index) => <Reveal key={project.id} delay={Math.min(index, 2) * .08} className="reference-experience-column">
          <article data-project-id={project.id} className="project-showcase-card article-card" aria-labelledby={`${project.id}-title`}>
            <ArticleCardLink section="proyek" id={project.id} title={project.title}>
            <div className="reference-experience-meta reference-experience-meta--with-range">
              <div className={`reference-experience-logo${project.logo ? " has-image" : ""}`}>
                {project.logo ? <Image src={imageUrl(project.logo, 128)} alt={project.title} width={50} height={50} /> : <><Monitor size={24} strokeWidth={1.4} aria-hidden="true" /><span>{copy.experienceLogo}</span></>}
              </div>
              <div>
                <h3 className="reference-experience-company" id={`${project.id}-title`}>{project.title}</h3>
                <p className="reference-experience-period">{project.year && <>{project.year} <span aria-hidden="true">·</span> </>}{project.role}</p>
                {project.dateRange?.trim() && project.dateRange.trim() !== project.year?.trim() && <p className="reference-experience-date-range">{project.dateRange.trim()}</p>}
              </div>
            </div>
            <DocumentationGallery layout="cover" photos={project.photos} summary={project.summary || project.description} label={`${copy.projectsGallery}: ${projectCategoryLabel(project.category)}`} photoLabel={`${copy.experiencePhoto} ${project.title}`} placeholder={copy.experiencePhotoComing} />
            </ArticleCardLink>
            {project.url && <div className="project-links"><a href={project.url} target="_blank" rel="noreferrer">{copy.viewProject}</a></div>}
          </article>
        </Reveal>)}
      </div>
      {!archive && <div className="article-list-action"><Link className="button button-primary" href={articleHref("proyek")}>{articleCopy.en.allProjects}</Link></div>}
    </div>
  </section>;
}
