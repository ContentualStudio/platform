import { PostThumb } from "@/components/analytics/post-thumb";
import { formatCount, type PostRow } from "@/components/analytics/data";

// Comments + date are lower priority and hide below md to avoid horizontal
// scroll on small screens.
const COLS =
  "grid-cols-[44px_1fr_64px_64px] md:grid-cols-[48px_1fr_80px_80px_80px_100px]";

export function RecentPostsTable({ posts }: { posts: PostRow[] }) {
  return (
    <div className="rounded-[36px] bg-surface">
      <div
        className={`grid ${COLS} gap-3 border-b border-border px-4 py-3 text-xs font-semibold uppercase tracking-wide text-muted`}
      >
        <span />
        <span>Post</span>
        <span>Views</span>
        <span>Likes</span>
        <span className="hidden md:block">Comments</span>
        <span className="hidden md:block">Date</span>
      </div>
      {posts.map((post) => (
        <div
          className={`grid ${COLS} items-center gap-3 border-b border-border px-4 py-4 transition-colors last:border-b-0 hover:bg-foreground/[0.02]`}
          key={post.title}
        >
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
          <span className="hidden text-sm text-muted-foreground md:block">
            {post.date}
          </span>
        </div>
      ))}
    </div>
  );
}
