import {notFound} from "next/navigation";
import {ArticleDetail} from "@/components/article-pages";
import {articleFromPublication, articleSections, isArticleSection} from "@/lib/cms/articles";
import {readPublications} from "@/lib/cms/queries";

export const dynamic = "force-dynamic";
type Props = {params: Promise<{section: string; id: string}>};

async function entry(params: Props["params"]) {
  const {section, id} = await params;
  if (!isArticleSection(section)) notFound();
  const rows = await readPublications();
  const row = rows.find(row => row.kind === articleSections[section].kind && row.id === id);
  if (!row) notFound();
  return {section, row, profile: rows.find(row => row.kind === "profile")};
}

export async function generateMetadata({params}: Props) {
  const {section, row} = await entry(params);
  const article = articleFromPublication(row, section, "en");
  return {
    title: `${article.title} | Alvin`,
    description: article.description,
    openGraph: {type: "article" as const, title: article.title, description: article.description},
  };
}

export default async function Page({params}: Props) {
  const props = await entry(params);
  return <ArticleDetail {...props} />;
}
