import {notFound} from "next/navigation";
import {requireAdmin} from "@/lib/admin/server";
import {getEntry} from "@/lib/cms/store";
import {MockupEditor} from "@/components/admin/mockup-editor";

export default async function Page({params}: {params: Promise<{id: string}>}) {
  await requireAdmin();
  const project = await getEntry((await params).id);
  if (project?.kind !== "project") notFound();
  return <MockupEditor project={project}/>;
}
