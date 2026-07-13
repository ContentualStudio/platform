import { PostThumb } from "@/components/analytics/post-thumb";
import { cn } from "@/lib/utils";
import { formatCount, type PostRow } from "@/components/analytics/data";

const COLS =
  "grid-cols-[28px_44px_1fr_64px_64px] md:grid-cols-[32px_48px_1fr_80px_80px_80px]";

export function TopPostsTable({ posts }: { posts: PostRow[] }) {
  return (
    <div className="rounded-[36px] bg-surface">
      <div
        className={`grid ${COLS} gap-3 border-b border-border px-4 py-3 text-xs font-semibold uppercase tracking-wide text-muted`}
      >
        <span>#</span>
        <span />
        <span>Post</span>
        <span>Views</span>
        <span>Likes</span>
        <span className="hidden md:block">Comments</span>
      </div>
      {posts.map((post, index) => (
        <div
          className={`grid ${COLS} items-center gap-3 border-b border-border px-4 py-4 transition-colors last:border-b-0 hover:bg-foreground/[0.02]`}
          key={post.title}
        >
          <span
            className={cn(
              "text-sm font-bold",
              index < 3 ? "text-accent" : "text-muted",
            )}
          >
            {index + 1}
          </span>
          <PostThumb />
          <span className="truncate text-sm font-medium text-foreground">
            {post.title}
          </span>
          <span className="text-sm text-muted-foreground">
            {formatCount(post.views)}
          </span>
          <span className="text-sm text-muted-foreground">
            {formatCount(post.likes)}
          </span>
          <span className="hidden text-sm text-muted-foreground md:block">
            {post.comments}
          </span>
        </div>
      ))}
    </div>
  );
}
