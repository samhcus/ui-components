import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SandboxStage } from "@/components/playground/sandbox-stage";
import { SANDBOX_TOOLS, getTool, isToolId } from "@/lib/playground/tools";

type Params = { params: Promise<{ tool: string }> };

export function generateStaticParams() {
  return SANDBOX_TOOLS.map((t) => ({ tool: t.id }));
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { tool: id } = await params;
  const tool = getTool(id);
  if (!tool) return { title: "Sandbox" };
  return {
    title: tool.name,
    description: tool.tagline,
  };
}

export default async function SandboxToolPage({ params }: Params) {
  const { tool: id } = await params;
  if (!isToolId(id)) notFound();

  return (
    <main>
      <section className="mx-auto max-w-6xl px-6 pb-16 pt-12 max-md:px-4 max-md:pb-10 max-md:pt-8">
        <SandboxStage toolId={id} />
      </section>
    </main>
  );
}
