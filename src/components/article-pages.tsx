import { messages } from "@/data/translations";

import Image from "next/image";
import Link from "next/link";
import {ArrowLeft, ArrowUpRight} from "lucide-react";
import {articleCopy, articleFromPublication, articleHref, articleSections, type ArticleSection} from "@/lib/cms/articles";
import type {Publication} from "@/lib/cms/model";
import {Achievements} from "./achievements";
import {ArticleCover} from "./article-cover";
import {ContentProvider} from "./content-provider";
import {Experience} from "./experience";
import {PortfolioPhoto} from "./portfolio-photo";
import {Projects} from "./projects";
import {SiteHeader} from "./site-header";
import {imageUrl} from "@/lib/image-url";

const sectionCards = {pengalaman: Experience, proyek: Projects, pencapaian: Achievements};

function ArticleFrame({section, rows, children}: {section: ArticleSection; rows: Publication[]; children: React.ReactNode}) {
  const copy = messages.en;
  return <ContentProvider rows={rows}>
    <a href="#main" className="skip-link">{copy.skip}</a>
    <SiteHeader activeSection={`#${section}`} homeLinks />
    <main id="main" className="article-page">{children}</main>
  </ContentProvider>;
}

export function ArticleArchive({section, rows}: {section: ArticleSection; rows: Publication[]}) {
  const copy = articleCopy.en;
  const label = articleSections[section].label.en;
  const Cards = sectionCards[section];
  const hasEntries = rows.some(row => row.kind === articleSections[section].kind);

  return <ArticleFrame section={section} rows={rows}>
    <header className="container article-archive-heading">
      <Link className="button button-primary article-back" href={`/#${section}`}><ArrowLeft size={16} aria-hidden="true" />{copy.home}</Link>
      <h1 id="article-page-title">{label}</h1>
    </header>
    {hasEntries ? <Cards archive /> : <p className="container article-archive-empty">{copy.empty}</p>}
  </ArticleFrame>;
}

function ArticleBody({text}: {text: string}) {
  const blocks: {type: "paragraph" | "list"; lines: string[]}[] = [];
  let current: (typeof blocks)[number] | undefined;

  for (const line of text.split(/\r?\n/)) {
    if (!line.trim()) {
      current = undefined;
      continue;
    }

    const marker = /^[-–—•*][ \t\u00a0]+(.+)$/.exec(line.trim());
    const type = marker ? "list" : "paragraph";
    if (!current || current.type !== type) {
      current = {type, lines: []};
      blocks.push(current);
    }
    current.lines.push(marker?.[1] ?? line);
  }

  return blocks.map(({type, lines}, index) => type === "list"
    ? <ul className="article-bullets" key={index}>
      {lines.map((item, itemIndex) => <li key={itemIndex}>{item}</li>)}
    </ul>
    : <p key={index}>{lines.join("\n")}</p>);
}

export function ArticleDetail({section, row, profile}: {section: ArticleSection; row: Publication; profile?: Publication}) {
  const copy = articleCopy.en;
  const label = articleSections[section].label.en;
  const article = articleFromPublication(row, section, "en");
  const [cover, ...gallery] = article.photos;
  const hasFacts = article.facts.length > 0 || article.links.length > 0;
  const hasIntroCopy = Boolean(article.description || hasFacts);
  return <ArticleFrame section={section} rows={profile ? [profile] : []}>
    <article className="container article-detail" aria-labelledby="article-page-title">
      <nav className="article-breadcrumb" aria-label={copy.breadcrumb}>
        <Link href={`/#${section}`}>{copy.home}</Link>
        <span aria-hidden="true">/</span>
        <Link href={articleHref(section)}>{label}</Link>
      </nav>
      <h1 className="article-title" id="article-page-title">{article.title}</h1>
      {(cover || hasIntroCopy) && <div className={`article-intro${cover && hasIntroCopy ? " article-intro--with-cover" : ""}`}>
        {cover && <ArticleCover src={cover} title={article.title} caption={article.caption} />}
        {hasIntroCopy && <div className="article-intro-copy">
          {hasFacts && <aside className="article-facts">
            <div className="article-facts-heading">
              {article.logo && <Image className="article-logo" src={imageUrl(article.logo, 128)} alt="" width={40} height={40} />}
              <h2>{copy.facts}</h2>
            </div>
            <dl>{article.facts.map(([field, value]) => <div key={field}><dt>{field}</dt><dd>{value}</dd></div>)}</dl>
            {article.links.map(link => <a key={link.label} href={link.href} target="_blank" rel="noreferrer">{link.label}<ArrowUpRight size={16} aria-hidden="true" /></a>)}
          </aside>}
          {article.description && <section className="article-overview"><h2>{copy.summary}</h2><ArticleBody text={article.description} /></section>}
        </div>}
      </div>}
      {(article.sections.length > 0 || gallery.length > 0) && <div className="article-story">
        {article.sections.map(item => <section key={item.id}><h2>{item.title}</h2><ArticleBody text={item.content} /></section>)}
        {gallery.length > 0 && <section>
          <h2>{copy.gallery}</h2>
          <div className="article-gallery">{gallery.map((photo, index) => <div key={photo}>
            <PortfolioPhoto src={photo} alt={`${copy.gallery} ${index + 2}: ${article.title}`} sizes="(max-width: 480px) 90vw, (max-width: 1100px) 45vw, 500px" intrinsic />
          </div>)}</div>
        </section>}
      </div>}
      <Link className="button button-primary article-back article-detail-back" href={articleHref(section)}><ArrowLeft size={16} aria-hidden="true" />{copy.backToList}</Link>
    </article>
  </ArticleFrame>;
}
