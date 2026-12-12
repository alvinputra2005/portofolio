import Link from "next/link";
import {articleCopy, articleHref, type ArticleSection} from "@/lib/cms/articles";

export function ArticleCardLink({section, id, title, children}: {section: ArticleSection; id: string; title: string; children: React.ReactNode}) {
  const label = articleCopy.en.viewDetails;
  return <Link className="article-card-link" href={articleHref(section, id)} prefetch={false} aria-label={`${label}: ${title}`}>
    {children}
    <span className="article-card-action button-primary" aria-hidden="true">{label}</span>
  </Link>;
}
