import {requireAdmin} from "@/lib/admin/server";
import {MediaLibrary} from "@/components/admin/media-library";
export default async function Page(){await requireAdmin();return <><MediaLibrary/></>;}
