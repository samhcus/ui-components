import { ProjectsGrid } from "@/components/projects-grid";
import { WritingSection } from "@/components/writing-section";
import { DesignSection } from "@/components/design-section";
import { ReadingSection } from "@/components/reading-section";

// The homepage changes with every site release. Keep its HTML fresh so a
// completed deployment is visible immediately instead of behind a year-long
// prerender cache.
export const revalidate = 0;

export default function Home() {
  return (
    <main className="overflow-x-clip">
      <ReadingSection />
      <WritingSection />
      <DesignSection />
      <ProjectsGrid />
    </main>
  );
}
