import Link from "next/link";
import Image from "next/image";
import { ArrowRight } from "@phosphor-icons/react/dist/ssr";
import { Reveal } from "@/components/reveal";
import { posts, KIND_LABEL, formatDate, type WritingPost } from "@/lib/writing";

function PostCard({ post }: { post: WritingPost }) {
  const cta = post.kind === "photo" ? "View" : "Read";
  const date = formatDate(post.date);

  return (
    <Link
      href={`/writing/${post.slug}`}
      className="group block overflow-hidden rounded-2xl border border-border transition-colors duration-200 [@media(hover:hover)]:hover:border-foreground/20"
    >
      {post.kind === "photo" && post.cover && (
        <div className="relative aspect-[16/9] overflow-hidden bg-muted">
          <Image
            src={post.cover}
            alt={post.title}
            fill
            sizes="(max-width: 768px) 100vw, 672px"
            className="object-cover transition-transform duration-300 group-hover:scale-[1.02]"
          />
        </div>
      )}
      <div className="p-6">
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1 rounded-md bg-foreground/[0.05] px-2 py-0.5 text-[10.5px] font-medium text-muted-foreground">
            {KIND_LABEL[post.kind]}
          </span>
          {date && <span className="text-[11px] text-muted-foreground/50">{date}</span>}
        </div>
        <h2 className="mt-3 text-lg font-semibold tracking-tight text-foreground">
          {post.title}
        </h2>
        <p className="mt-1.5 text-[13.5px] leading-relaxed text-muted-foreground">
          {post.summary}
        </p>
        <span className="mt-4 inline-flex items-center gap-1.5 text-[13px] font-medium text-foreground">
          {cta}
          <ArrowRight
            size={13}
            weight="bold"
            className="transition-transform duration-200 group-hover:translate-x-0.5"
          />
        </span>
      </div>
    </Link>
  );
}

export function WritingFeed() {
  return (
    <section className="px-6 pb-20 pt-[104px]">
      <div className="mx-auto max-w-2xl">
        <Reveal>
          <div>
            <h1 className="text-2xl font-semibold tracking-tight text-foreground">Writing</h1>
            <p className="mt-2 text-[15px] leading-relaxed text-muted-foreground">
              Notes, photos, and the occasional long-read, shipped in the open.
            </p>
          </div>
        </Reveal>

        <div className="mt-8 flex flex-col gap-3">
          {posts.map((post, i) => (
            <Reveal key={post.slug} index={Math.min(i, 4)}>
              <PostCard post={post} />
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
