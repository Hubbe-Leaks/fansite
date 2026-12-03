import type { MetadataRoute } from "next";
import { services } from "@/lib/services";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
    const base = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
    const { pinned, posts } = await services.posts.listFeed({});
    // Posts em teaser não entram antes da revelação.
    const visible = [...pinned, ...posts].filter((post) => !post.teaserUntil || new Date(post.teaserUntil).getTime() <= Date.now());

    return [
        { url: base, changeFrequency: "hourly", priority: 1 },
        { url: `${base}/calendar`, changeFrequency: "daily", priority: 0.8 },
        { url: `${base}/rules`, changeFrequency: "monthly" },
        { url: `${base}/privacy`, changeFrequency: "monthly" },
        { url: `${base}/anonymity`, changeFrequency: "monthly" },
        ...visible.map((post) => ({ url: `${base}/post/${post.slug}`, lastModified: post.publishedAt })),
    ];
}
