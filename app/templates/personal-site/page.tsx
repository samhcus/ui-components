import type { Metadata } from "next";
import { getSiteManifest } from "@/lib/site-template";
import { SiteTemplate } from "@/components/library/site-template";
import { SITE_PREVIEW_ORIGIN } from "@/lib/site-template-preview";
import "./template.css";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Personal site template · Samuel’s UI Library", description: "The complete samhc.us source, components, assets and runnable site download.", alternates: { canonical: "https://ui.samhc.us/templates/personal-site" } };
export default async function SiteTemplatePage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const query = await searchParams;
  const value = (key: string) => typeof query[key] === "string" ? query[key] as string : undefined;
  return <main className="library-page site-template" data-fullbleed><SiteTemplate manifest={await getSiteManifest()} previewOrigin={SITE_PREVIEW_ORIGIN} initialComponent={value("component")} initialFile={value("file")} initialQuery={value("q")} /></main>;
}
