import { CrisisGovernance } from "@/components/writing/crisis-governance";
import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import { ArrowLeft } from "@phosphor-icons/react/dist/ssr";
import { Reveal } from "@/components/reveal";
import readingStyles from "@/components/writing/reading-surface.module.css";
import { ILoveMyCats } from "@/components/writing/i-love-my-cats";
import { HumanInTheLoop } from "@/components/writing/human-in-the-loop";
import { posts, getPost } from "@/lib/writing";

/** Rich post bodies, wired by slug. Everything is free, in full. */
const BODY: Record<string, React.ComponentType> = {
  "crisis-governance-necropolitics": CrisisGovernance,
  "chi-chi-woto": ILoveMyCats,
  "human-in-the-loop": HumanInTheLoop,
};

export function generateStaticParams() {
  return posts.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const post = getPost(slug);
  if (!post) return {};
  // The root layout's title template already appends " · samhc.us".
  return { title: post.title, description: post.summary };
}

export default async function PostPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const post = getPost(slug);
  if (!post) notFound();

  const Body = BODY[post.slug];

  return (
    <main className={readingStyles.surface}>
      <article className="px-6 pb-20 pt-16">
        <div className="mx-auto max-w-2xl">
          <Reveal>
            <div>
              <Link
                href="/#writing"
                className="inline-flex items-center gap-1.5 text-[13px] text-muted-foreground transition-colors duration-150 [@media(hover:hover)]:hover:text-foreground"
              >
                <ArrowLeft size={13} weight="bold" /> Writing
              </Link>
            </div>
          </Reveal>

          {Body ? (
            <Reveal index={1}>
              <div className="prose-mad mt-8">
                <Body />
              </div>
            </Reveal>
          ) : post.kind === "photo" && post.cover ? (
            <Reveal index={1}>
              <figure className="mt-8">
                <div className="overflow-hidden rounded-2xl border border-border">
                  <Image
                    src={post.cover}
                    alt={post.title}
                    width={1280}
                    height={720}
                    className="h-auto w-full object-cover"
                  />
                </div>
                <figcaption className="mt-3 text-[13.5px] leading-relaxed text-muted-foreground">
                  {post.summary}
                </figcaption>
              </figure>
            </Reveal>
          ) : post.body ? (
            <Reveal index={1}>
              <div className="prose-mad mt-8">
                {post.body.map((p, i) => (
                  <p key={i}>{p}</p>
                ))}
              </div>
            </Reveal>
          ) : null}
        </div>
      </article>
    </main>
  );
}
