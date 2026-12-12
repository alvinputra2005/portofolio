import {notFound} from "next/navigation";
import {requireAdmin} from "@/lib/admin/server";
import {ApiError} from "@/lib/neon/server";
import {ContentManager} from "@/components/admin/content-manager";
import {kinds} from "@/lib/cms/model";
import {readAdminEntries} from "@/lib/cms/admin-queries";
export default async function Page({params}:{params:Promise<{kind:string}>}) {
  const {kind} = await params;
  const contentKind = kinds.find(value => value === kind);
  if (!contentKind) notFound();
  await requireAdmin();

  const result = await readAdminEntries(contentKind).catch((error: unknown) => {
    if (!(error instanceof ApiError) || error.status !== 503) throw error;
    return {message: error.message};
  });

  if ("message" in result) {
    return (
      <section className="admin-setup" aria-labelledby="admin-content-unavailable">
        <h1 id="admin-content-unavailable">Content is unavailable</h1>
        <p role="alert">{result.message}</p>
        <form method="get">
          <button className="admin-button" type="submit">Try again</button>
        </form>
      </section>
    );
  }

  return <ContentManager key={contentKind} kind={contentKind} initialEntries={result.entries} initialMediaUrls={result.mediaUrls}/>;
}
