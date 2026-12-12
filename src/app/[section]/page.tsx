import {notFound} from "next/navigation";
import {ArticleArchive} from "@/components/article-pages";
import {articleSections, isArticleSection} from "@/lib/cms/articles";
import {readPublications} from "@/lib/cms/queries";

export const dynamic = "force-dynamic";
type Props = {params: Promise<{section: string}>};

export async function generateMetadata({params}: Props) {
  const {section} = await params;
  if (!isArticleSection(section)) notFound();
  return {title: `${articleSections[section].label.en} | Alvin`};
}

export default async function Page({params}: Props) {
  const {section} = await params;
  if (!isArticleSection(section)) notFound();
  const {kind} = articleSections[section];
  const rows = (await readPublications()).filter(row => row.kind === kind || row.kind === "profile");
  return <ArticleArchive section={section} rows={rows} />;
}
