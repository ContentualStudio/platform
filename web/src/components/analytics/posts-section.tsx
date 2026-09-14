"use client";

import * as React from "react";
import { PostsEmpty } from "@/components/analytics/posts-empty";
import { PostsTabs, type TabDef } from "@/components/analytics/posts-tabs";
import { RecentPostsTable } from "@/components/analytics/recent-posts-table";
import { SectionHeading } from "@/components/analytics/section-heading";
import { TopPostsTable } from "@/components/analytics/top-posts-table";
import { toTopPosts, type PostRow } from "@/components/analytics/data";

const TABS: TabDef[] = [
  { value: "recent", label: "Recent Posts" },
  { value: "top", label: "Top Posts" },
];

const ID_BASE = "posts";

function Panel({
  value,
  active,
  children,
}: {
  value: string;
  active: boolean;
  children: React.ReactNode;
}) {
  return (
    <div
      aria-labelledby={`${ID_BASE}-tab-${value}`}
      hidden={!active}
      id={`${ID_BASE}-panel-${value}`}
      role="tabpanel"
      tabIndex={0}
    >
      {children}
    </div>
  );
}

export function PostsSection({ posts }: { posts: PostRow[] }) {
  const [tab, setTab] = React.useState("recent");

  if (posts.length === 0) {
    return (
      <section className="mb-12">
        <SectionHeading
          subtitle="Your latest content performance."
          title="Recent Posts"
        />
        <PostsEmpty />
      </section>
    );
  }

  const topPosts = toTopPosts(posts);

  return (
    <section className="mb-12">
      <SectionHeading
        subtitle="Your latest content performance."
        title="Recent Posts"
      />
      <PostsTabs
        idBase={ID_BASE}
        onValueChange={setTab}
        tabs={TABS}
        value={tab}
      />

      <Panel active={tab === "recent"} value="recent">
        <RecentPostsTable posts={posts} />
      </Panel>

      <Panel active={tab === "top"} value="top">
        <TopPostsTable posts={topPosts} />
      </Panel>
    </section>
  );
}
