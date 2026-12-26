import type { Metadata } from "next";
import { instagramHandle, latestPosts } from "@/lib/instagram";
import { InstagramGlyph, InstagramGrid } from "@/components/instagram-grid";
import { Breadcrumbs, PageHeader } from "@/components/ui";
import { appUrl } from "@/lib/env";

export const revalidate = 600;
export const metadata: Metadata = { title: "I’m a Runner on Instagram", description: "Latest running shoe launches, genuine price drops and practical running tips for Indian runners from I’m a Runner on Instagram.", alternates: { canonical: "/instagram" } };

export default async function InstagramPage() {
  const [posts, handle] = [await latestPosts(48), instagramHandle()];
  return (
    <div className="container-x py-10">
      <Breadcrumbs base={appUrl()} items={[{ name: "Instagram" }]} />
      <PageHeader eyebrow="On Instagram" title="Fresh from the feed." subtitle="Shoe drops, genuine deals and running tips — posted on Instagram, collected here. Tap a shoe tag to see its full specs and prices." />
      {handle && <a href={`https://www.instagram.com/${handle}/`} target="_blank" rel="noopener noreferrer" className="btn-dark mb-8 inline-flex"><InstagramGlyph /> Follow @{handle}</a>}
      {posts.length ? <InstagramGrid posts={posts} /> : <p className="card p-10 text-center text-muted">No posts yet — check back soon.</p>}
    </div>
  );
}
