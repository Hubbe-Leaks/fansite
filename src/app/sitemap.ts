import type { MetadataRoute } from "next";
import { CATEGORIES } from "@/lib/constants";
import { siteUrl } from "@/lib/seo";
import { services } from "@/lib/services";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
    const base = siteUrl();
    const { pinned, posts } = await services.posts.listFeed({});
    // Posts em teaser não entram antes da revelação.
    const visible = [...pinned, ...posts].filter((post) => !post.teaserUntil || new Date(post.teaserUntil).getTime() <= Date.now());
    const latest = visible.reduce<string | undefined>((max, post) => (!max || post.publishedAt > max ? post.publishedAt : max), undefined);

    // Perfis entram só quando têm publicação com perfil (página com conteúdo próprio).
    const authors = new Map<string, string>();
    for (const post of visible) {
        if (post.author && !post.author.isDeleted) {
            const current = authors.get(post.author.nickname);
            if (!current || post.publishedAt > current) {
                authors.set(post.author.nickname, post.publishedAt);
            }
        }
    }

    return [
        { url: base, lastModified: latest, changeFrequency: "hourly", priority: 1 },
        ...CATEGORIES.map((category) => ({
            url: `${base}/?category=${category}`,
            lastModified: visible.find((post) => post.category === category)?.publishedAt,
            changeFrequency: "daily" as const,
            priority: 0.7,
        })),
        { url: `${base}/calendar`, changeFrequency: "daily", priority: 0.8 },
        ...visible.map((post) => ({
            url: `${base}/post/${post.slug}`,
            lastModified: post.publishedAt,
            changeFrequency: "weekly" as const,
            priority: 0.6,
            images: post.images.map((image) => (image.url.startsWith("http") ? image.url : `${base}${image.url}`)),
        })),
        ...[...authors].map(([nickname, lastModified]) => ({
            url: `${base}/profile/${encodeURIComponent(nickname)}`,
            lastModified,
            changeFrequency: "weekly" as const,
            priority: 0.4,
        })),
        { url: `${base}/signup`, changeFrequency: "yearly", priority: 0.3 },
        { url: `${base}/rules`, changeFrequency: "monthly", priority: 0.3 },
        { url: `${base}/anonymity`, changeFrequency: "monthly", priority: 0.3 },
        { url: `${base}/privacy`, changeFrequency: "yearly", priority: 0.2 },
    ];
}
