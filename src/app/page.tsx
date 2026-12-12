import { Portfolio } from "@/components/portfolio";
import { ContentProvider } from "@/components/content-provider";
import { readPublications } from "@/lib/cms/queries";
import { contentFromRows } from "@/lib/cms/content";

export const revalidate = 60;
export async function generateMetadata() {
  const {settings}=contentFromRows(await readPublications(),"en");
  return {title:settings.title,description:settings.description,openGraph:{title:settings.title,description:settings.description}};
}

export default async function Home() {
  return <ContentProvider rows={await readPublications()}><Portfolio /></ContentProvider>;
}
