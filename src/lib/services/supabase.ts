import "server-only";
import { createClient } from "@supabase/supabase-js";
import { unstable_cache } from "next/cache";
import { cache } from "react";
import { randomUUID } from "node:crypto";
import { hashTrackingCode, normalizeTrackingCode } from "@/lib/anonymous";
import { CATEGORIES } from "@/lib/constants";
import { arrangeFeed, matchesFeedAuthors, TRENDING_MIN_POSTS, TRENDING_WINDOW_DAYS } from "@/lib/feed";
import { slugify } from "@/lib/format";
import { siteUrl } from "@/lib/seo";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { supabaseEnv } from "@/lib/supabase/env";
import { createSupabaseServerClient, getVerifiedUserId } from "@/lib/supabase/server";
import type {
    RejectionReason,
    Sanction,
    SanctionMember,
    SanctionReason,
    SanctionType,
    MySubmission,
    QuotedPostSummary,
    AppNotification,
    Badge,
    BadgeTier,
    CalendarDate,
    CalendarDateType,
    Comment,
    LikeStyle,
    NickColor,
    NickPaint,
    Post,
    PostCategory,
    ModerationLogEntry,
    Profile,
    PublicAuthor,
    QueueItem,
    Role,
    TeamMember,
    Viewer,
} from "@/types";
import type { Database } from "@/types/supabase";
import type { Services } from "./types";

type PostRow = Database["public"]["Views"]["public_posts"]["Row"];
type ProfileRow = Database["public"]["Views"]["public_profiles"]["Row"];
type Client = Awaited<ReturnType<typeof createSupabaseServerClient>>;

const POST_COLUMNS =
    "id, slug, title, body, category, is_anonymous, is_leak, is_pinned, teaser_until, reply_to_id, published_at, author_id, author_nickname, author_nick_color, author_nick_color_from, author_nick_color_to, author_avatar_path, author_role, author_deleted, like_count, comment_count, update_count, quote_of_id, repost_count, reposted_at, reposted_by, activity_at";
const PROFILE_COLUMNS =
    "id, nickname, nick_color, nick_color_from, nick_color_to, avatar_path, banner_path, like_style, role, created_at, hubbe_nickname, hubbe_motto, hubbe_verified, is_suspended, profile_bg, profile_panel_bg, profile_bg_path";
const FEED_LIMIT = 50;
const PROFILE_IMAGE_COLUMNS = { avatar: "avatar_path", banner: "banner_path", background: "profile_bg_path" } as const;
const TRENDING_FETCH_LIMIT = 100;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Id vindo do navegador: só segue para o banco se for um UUID válido. */
function assertUuid(value: string, label = "Item") {
    if (!UUID.test(value)) {
        throw new Error(`${label} inválido.`);
    }
}

/** URL pública de um arquivo do Storage (buckets públicos de leitura). */
function storageUrl(bucket: string, path: string | null | undefined): string | null {
    return path ? `${supabaseEnv().url}/storage/v1/object/public/${bucket}/${path}` : null;
}

/** Busca por apelido sem diferenciar maiúsculas, tratando `_` e `%` como texto (não curinga). */
function escapeLike(value: string): string {
    return value.replace(/[\\%_]/g, "\\$&");
}

/**
 * Erros do banco: as mensagens escritas por nós (raise exception, código P0001) são seguras para mostrar.
 * Qualquer outro erro vira uma mensagem genérica, sem detalhes internos.
 */
function friendlyError(error: { code?: string; message: string }, fallback: string): Error {
    if (error.code === "P0001") {
        return new Error(error.message);
    }
    console.error("[supabase]", error.code, error.message);
    return new Error(fallback);
}

const NOTIFICATION_KINDS: AppNotification["kind"][] = [
    "post_approved",
    "post_rejected",
    "queue_new",
    "sanction",
    "sanction_revoked",
    "post_like",
    "comment_like",
    "post_comment",
    "comment_reply",
    "repost",
    "quote",
    "mention",
];
const SOCIAL_KINDS: AppNotification["kind"][] = ["post_like", "comment_like", "post_comment", "comment_reply", "repost", "quote", "mention"];
const SANCTION_TYPES: SanctionType[] = ["notice", "warning", "suspension", "ban"];

/**
 * Converte uma linha de notifications no aviso do site; o payload muda conforme o tipo (publicação, fila, punição ou social).
 * Nos avisos sociais o apelido de quem fez a ação vem de `actorNicknames`, para mostrar sempre o apelido atual.
 */
function notificationOf(
    row: { id: string; kind: string; payload: unknown; read_at: string | null; created_at: string },
    postTitle: string | null,
    actorNicknames: Map<string, string> = new Map(),
): AppNotification {
    const payload = (row.payload ?? {}) as {
        slug?: unknown;
        reason?: unknown;
        count?: unknown;
        type?: unknown;
        details?: unknown;
        until?: unknown;
        actor_id?: unknown;
        comment_id?: unknown;
        excerpt?: unknown;
        has_gif?: unknown;
        source?: unknown;
    };
    const kind = NOTIFICATION_KINDS.includes(row.kind as AppNotification["kind"]) ? (row.kind as AppNotification["kind"]) : "other";
    const isSanction = kind === "sanction" || kind === "sanction_revoked";
    const isSocial = SOCIAL_KINDS.includes(kind);
    const sanctionType = SANCTION_TYPES.includes(payload.type as SanctionType) ? (payload.type as SanctionType) : null;
    return {
        id: row.id,
        kind: isSanction && !sanctionType ? "other" : kind,
        postSlug: (kind === "post_approved" || isSocial) && typeof payload.slug === "string" ? payload.slug : null,
        actorNickname: isSocial && typeof payload.actor_id === "string" ? (actorNicknames.get(payload.actor_id) ?? null) : null,
        commentId: isSocial && typeof payload.comment_id === "string" ? payload.comment_id : null,
        excerpt: isSocial && typeof payload.excerpt === "string" && payload.excerpt.trim() ? payload.excerpt : null,
        hasGif: payload.has_gif === true,
        mentionSource: kind === "mention" ? (payload.source === "comment" ? "comment" : "post") : null,
        count: typeof payload.count === "number" ? payload.count : null,
        postTitle,
        reason: kind === "post_rejected" ? ((payload.reason ?? null) as AppNotification["reason"]) : null,
        sanction:
            isSanction && sanctionType
                ? {
                      type: sanctionType,
                      reason: typeof payload.reason === "string" ? (payload.reason as SanctionReason) : null,
                      details: typeof payload.details === "string" ? payload.details : "",
                      until: typeof payload.until === "string" ? payload.until : null,
                  }
                : null,
        createdAt: row.created_at,
        isRead: row.read_at !== null,
    };
}

function paintOf(color: string | null, from: string | null, to: string | null): NickPaint | null {
    return from && (color === "custom" || color === "glow" || color === "gradient") ? { from, to } : null;
}

function authorOf(row: PostRow): PublicAuthor | null {
    if (row.is_anonymous) {
        return null;
    }
    if (row.author_deleted || !row.author_id) {
        return { id: "deleted", nickname: "Conta excluída", nickColor: "default", role: "member", isDeleted: true };
    }
    return {
        id: row.author_id,
        nickname: row.author_nickname ?? "",
        nickColor: (row.author_nick_color ?? "default") as NickColor,
        nickPaint: paintOf(row.author_nick_color, row.author_nick_color_from, row.author_nick_color_to),
        avatarUrl: storageUrl("profile-media", row.author_avatar_path),
        role: (row.author_role ?? "member") as Role,
    };
}

function authorFromProfile(row: ProfileRow | undefined): PublicAuthor {
    if (!row?.id) {
        return { id: "deleted", nickname: "Conta excluída", nickColor: "default", role: "member", isDeleted: true };
    }
    return {
        id: row.id,
        nickname: row.nickname ?? "",
        nickColor: (row.nick_color ?? "default") as NickColor,
        nickPaint: paintOf(row.nick_color, row.nick_color_from, row.nick_color_to),
        avatarUrl: storageUrl("profile-media", row.avatar_path),
        role: (row.role ?? "member") as Role,
    };
}

async function profilesById(supabase: Client, ids: string[]): Promise<Map<string, ProfileRow>> {
    const unique = [...new Set(ids.filter(Boolean))];
    if (unique.length === 0) {
        return new Map();
    }
    const { data } = await supabase.from("public_profiles").select(PROFILE_COLUMNS).in("id", unique);
    return new Map((data ?? []).map((row) => [row.id as string, row]));
}

/** Resumo das publicações citadas (atualização ou "repostar com comentário"), por id. Só as públicas aparecem. */
async function quotedSummaries(supabase: Client, ids: (string | null | undefined)[]): Promise<Map<string, QuotedPostSummary>> {
    const unique = [...new Set(ids.filter((id): id is string => Boolean(id)))];
    if (unique.length === 0) {
        return new Map();
    }
    const { data } = await supabase.from("public_posts").select("id, slug, title, body, author_nickname, is_anonymous").in("id", unique);
    return new Map(
        (data ?? [])
            .filter((row) => row.id && row.slug)
            .map((row) => [
                row.id as string,
                {
                    id: row.id as string,
                    slug: row.slug as string,
                    authorLabel: row.is_anonymous ? "Anônimo" : `@${row.author_nickname ?? ""}`,
                    excerpt: (row.title ?? row.body ?? "").slice(0, 90),
                },
            ]),
    );
}

/** Completa as linhas de public_posts com imagens, publicações citadas, última curtida, "eu curti" e "eu repostei". */
async function hydratePosts(supabase: Client, rows: PostRow[]): Promise<Post[]> {
    const posts = rows.filter((row) => row.id && row.slug);
    if (posts.length === 0) {
        return [];
    }
    const ids = posts.map((row) => row.id as string);
    const viewer = await getVerifiedUserId();

    const [images, lastLikes, quoted, mine, myReposts, pollOptions, myVotes] = await Promise.all([
        supabase.from("public_post_images").select("post_id, path, width, height, alt, position").in("post_id", ids).order("position"),
        supabase.from("post_last_like").select("post_id, user_id, style").in("post_id", ids),
        quotedSummaries(supabase, posts.flatMap((row) => [row.reply_to_id, row.quote_of_id])),
        viewer ? supabase.from("post_likes").select("post_id").eq("user_id", viewer.id).in("post_id", ids) : Promise.resolve({ data: [] as { post_id: string }[] }),
        viewer ? supabase.from("reposts").select("post_id").eq("user_id", viewer.id).in("post_id", ids) : Promise.resolve({ data: [] as { post_id: string }[] }),
        supabase.from("public_poll_options").select("id, post_id, position, label, vote_count").in("post_id", ids).order("position"),
        viewer
            ? supabase.from("poll_votes").select("post_id, option_id").eq("user_id", viewer.id).in("post_id", ids)
            : Promise.resolve({ data: [] as { post_id: string; option_id: string }[] }),
    ]);

    const likers = await profilesById(supabase, (lastLikes.data ?? []).map((like) => like.user_id ?? ""));
    const likedByMe = new Set((mine.data ?? []).map((like) => like.post_id));
    const repostedByMe = new Set((myReposts.data ?? []).map((repost) => repost.post_id));
    const myVoteByPost = new Map((myVotes.data ?? []).map((vote) => [vote.post_id, vote.option_id]));
    const pollOf = (id: string) => {
        const options = (pollOptions.data ?? [])
            .filter((option) => option.post_id === id && option.id)
            .map((option) => ({ id: option.id as string, label: option.label ?? "", votes: Number(option.vote_count ?? 0) }));
        return options.length > 0
            ? { options, totalVotes: options.reduce((sum, option) => sum + option.votes, 0), viewerVoteId: myVoteByPost.get(id) ?? null }
            : null;
    };

    return posts.map((row): Post => {
        const id = row.id as string;
        const last = (lastLikes.data ?? []).find((like) => like.post_id === id);
        const liker = last?.user_id ? likers.get(last.user_id) : undefined;
        return {
            id,
            slug: row.slug as string,
            title: row.title,
            body: row.body ?? "",
            category: row.category as PostCategory,
            images: (images.data ?? [])
                .filter((image) => image.post_id === id && image.path)
                .map((image, index) => ({
                    id: `${id}-${index}`,
                    url: `/api/post-images/${image.path}`,
                    width: image.width ?? 1,
                    height: image.height ?? 1,
                    alt: image.alt ?? "",
                })),
            author: authorOf(row),
            isLeak: Boolean(row.is_leak),
            isPinned: Boolean(row.is_pinned),
            publishedAt: row.published_at ?? new Date().toISOString(),
            teaserUntil: row.teaser_until,
            replyTo: (row.reply_to_id && quoted.get(row.reply_to_id)) || null,
            quoteOf: (row.quote_of_id && quoted.get(row.quote_of_id)) || null,
            poll: pollOf(id),
            updateCount: Number(row.update_count ?? 0),
            repostCount: Number(row.repost_count ?? 0),
            viewerHasReposted: repostedByMe.has(id),
            repostedBy: row.reposted_by && row.reposted_at && row.reposted_at > (row.published_at ?? "") ? row.reposted_by : null,
            likeCount: Number(row.like_count ?? 0),
            commentCount: Number(row.comment_count ?? 0),
            lastLike: liker?.nickname ? { nickname: liker.nickname, style: (last?.style ?? "default") as LikeStyle } : null,
            viewerHasLiked: likedByMe.has(id),
        };
    });
}

export const supabaseServices: Services = {
    posts: {
        async listFeed({ category, search, sort = "recent", authors = [], onlyPolls = false }) {
            const supabase = await createSupabaseServerClient();
            let rows: PostRow[];
            if (search) {
                const { data, error } = await supabase.rpc("search_posts", { term: search.slice(0, 100) });
                if (error) {
                    throw friendlyError(error, "Não foi possível buscar agora.");
                }
                rows = (data ?? []).filter((row) => !category || row.category === category);
            } else {
                const pollIds = onlyPolls
                    ? [...new Set(((await supabase.from("poll_options").select("post_id")).data ?? []).map((option) => option.post_id))]
                    : null;
                const feedQuery = (window: { since: string; limit: number } | null) => {
                    let query = supabase.from("public_posts").select(POST_COLUMNS);
                    query = window
                        ? query.gte("published_at", window.since).order("published_at", { ascending: false }).limit(window.limit)
                        : query.order("activity_at", { ascending: false }).limit(FEED_LIMIT);
                    if (category) {
                        query = query.eq("category", category);
                    }
                    if (authors.length === 1 && authors[0] === "team") {
                        query = query.in("author_role", ["editor", "admin"]);
                    } else if (authors.length === 1 && authors[0] === "anonymous") {
                        query = query.eq("is_anonymous", true);
                    } else if (authors.length > 1) {
                        query = query.or("is_anonymous.eq.true,author_role.in.(editor,admin)");
                    }
                    if (sort === "pinned") {
                        query = query.eq("is_pinned", true);
                    }
                    if (pollIds) {
                        query = query.in("id", pollIds);
                    }
                    return query;
                };
                const since = new Date(Date.now() - TRENDING_WINDOW_DAYS * 24 * 60 * 60 * 1000).toISOString();
                const { data, error } = await feedQuery(sort === "trending" ? { since, limit: TRENDING_FETCH_LIMIT } : null);
                if (error) {
                    throw friendlyError(error, "Não foi possível carregar o feed.");
                }
                rows = (data ?? []) as PostRow[];
                if (sort === "trending" && rows.length < TRENDING_MIN_POSTS) {
                    const { data: older } = await feedQuery(null);
                    const seen = new Set(rows.map((row) => row.id));
                    rows = [...rows, ...((older ?? []) as PostRow[]).filter((row) => !seen.has(row.id))];
                }
            }
            const posts = (await hydratePosts(supabase, rows)).filter((post) => matchesFeedAuthors(post, authors) && (!onlyPolls || post.poll !== null));
            return arrangeFeed(posts, sort);
        },
        async countByCategory() {
            return cachedCategoryCounts();
        },
        async getBySlug(slug) {
            const supabase = await createSupabaseServerClient();
            const { data } = await supabase.from("public_posts").select(POST_COLUMNS).eq("slug", slug.slice(0, 200)).maybeSingle();
            return data ? ((await hydratePosts(supabase, [data as PostRow]))[0] ?? null) : null;
        },
        async listUpdates(postId) {
            if (!UUID.test(postId)) {
                return [];
            }
            const supabase = await createSupabaseServerClient();
            const { data } = await supabase.from("public_posts").select(POST_COLUMNS).eq("reply_to_id", postId).order("published_at", { ascending: false });
            return hydratePosts(supabase, (data ?? []) as PostRow[]);
        },
        async listByAuthor(authorId) {
            if (!UUID.test(authorId)) {
                return [];
            }
            const supabase = await createSupabaseServerClient();
            const [own, reposts, profile] = await Promise.all([
                supabase.from("public_posts").select(POST_COLUMNS).eq("author_id", authorId).order("published_at", { ascending: false }).limit(FEED_LIMIT),
                supabase.from("reposts").select("post_id, created_at").eq("user_id", authorId).order("created_at", { ascending: false }).limit(FEED_LIMIT),
                supabase.from("public_profiles").select("nickname").eq("id", authorId).maybeSingle(),
            ]);
            const repostedAt = new Map((reposts.data ?? []).map((repost) => [repost.post_id, repost.created_at]));
            const ownRows = (own.data ?? []) as PostRow[];
            const ownIds = new Set(ownRows.map((row) => row.id));
            const repostIds = [...repostedAt.keys()].filter((id) => !ownIds.has(id));
            const { data: repostRows } =
                repostIds.length > 0 ? await supabase.from("public_posts").select(POST_COLUMNS).in("id", repostIds) : { data: [] };
            const posts = await hydratePosts(supabase, [...ownRows, ...((repostRows ?? []) as PostRow[])]);
            const nickname = profile.data?.nickname ?? null;
            return posts
                .map((post) => {
                    const at = ownIds.has(post.id) ? post.publishedAt : (repostedAt.get(post.id) ?? post.publishedAt);
                    return { post: { ...post, repostedBy: ownIds.has(post.id) ? null : nickname }, at };
                })
                .sort((a, b) => b.at.localeCompare(a.at))
                .slice(0, FEED_LIMIT)
                .map((item) => item.post);
        },
        async listMySubmissions() {
            const user = await getVerifiedUserId();
            if (!user) {
                return [];
            }
            const supabase = await createSupabaseServerClient();
            const { data, error } = await supabase
                .from("posts")
                .select("id, title, body, status, submitted_at, rejection_reason")
                .eq("author_id", user.id)
                .eq("is_anonymous", false)
                .in("status", ["new", "in_review", "rejected"])
                .order("submitted_at", { ascending: false })
                .limit(20);
            if (error) {
                throw friendlyError(error, "Não foi possível carregar suas publicações em análise.");
            }
            return (data ?? []).map((row) => ({
                id: row.id,
                excerpt: (row.title ?? row.body).slice(0, 140),
                status: row.status as MySubmission["status"],
                submittedAt: row.submitted_at,
                rejectionReason: (row.rejection_reason as RejectionReason | null) ?? null,
            }));
        },
        async listComments(postId) {
            if (!UUID.test(postId)) {
                return [];
            }
            const supabase = await createSupabaseServerClient();
            const { data: rows } = await supabase
                .from("comments")
                .select("id, post_id, parent_id, author_id, body, created_at, is_hidden, gif_slug, gif_url, gif_still_url, gif_width, gif_height, gif_title")
                .eq("post_id", postId)
                .is("removed_at", null)
                .order("created_at")
                .limit(500);
            const comments = rows ?? [];
            if (comments.length === 0) {
                return [];
            }
            const ids = comments.map((comment) => comment.id);
            const viewer = await getVerifiedUserId();
            const [authors, likes] = await Promise.all([
                profilesById(supabase, comments.map((comment) => comment.author_id ?? "")),
                supabase.from("comment_likes").select("comment_id, user_id").in("comment_id", ids),
            ]);
            const toComment = (row: (typeof comments)[number]): Comment => {
                const commentLikes = (likes.data ?? []).filter((like) => like.comment_id === row.id);
                return {
                    id: row.id,
                    postId: row.post_id,
                    parentId: row.parent_id,
                    author: authorFromProfile(row.author_id ? authors.get(row.author_id) : undefined),
                    body: row.body,
                    gif:
                        row.gif_url && row.gif_still_url && row.gif_slug && row.gif_width && row.gif_height
                            ? { slug: row.gif_slug, url: row.gif_url, stillUrl: row.gif_still_url, width: row.gif_width, height: row.gif_height, title: row.gif_title ?? "" }
                            : null,
                    createdAt: row.created_at,
                    likeCount: commentLikes.length,
                    viewerHasLiked: Boolean(viewer && commentLikes.some((like) => like.user_id === viewer.id)),
                    isHidden: row.is_hidden,
                    replies: [],
                };
            };
            const top = comments.filter((row) => !row.parent_id).map(toComment);
            const byId = new Map(top.map((comment) => [comment.id, comment]));
            for (const row of comments.filter((item) => item.parent_id)) {
                byId.get(row.parent_id as string)?.replies.push(toComment(row));
            }
            return top.reverse();
        },
        async superLike(postId) {
            assertUuid(postId, "Publicação");
            const supabase = await createSupabaseServerClient();
            const { data, error } = await supabase.rpc("give_super_like", { target_post: postId });
            if (error) {
                throw friendlyError(error, "Não foi possível dar a super curtida agora.");
            }
            return { remaining: Number(data ?? 0) };
        },
    },
    interactions: {
        async togglePostLike(postId, liked) {
            assertUuid(postId, "Publicação");
            const user = await requireUser();
            const supabase = await createSupabaseServerClient();
            const { error } = liked
                ? await supabase.from("post_likes").insert({ post_id: postId, user_id: user.id })
                : await supabase.from("post_likes").delete().eq("post_id", postId).eq("user_id", user.id);
            if (error && error.code !== "23505") {
                throw friendlyError(error, "Não foi possível curtir agora.");
            }
        },
        async votePoll(postId, optionId) {
            assertUuid(postId, "Publicação");
            const user = await requireUser();
            const supabase = await createSupabaseServerClient();
            if (optionId === null) {
                const { error } = await supabase.from("poll_votes").delete().eq("post_id", postId).eq("user_id", user.id);
                if (error) {
                    throw friendlyError(error, "Não foi possível tirar o voto agora.");
                }
                return;
            }
            assertUuid(optionId, "Opção");
            const { error } = await supabase
                .from("poll_votes")
                .upsert({ post_id: postId, option_id: optionId, user_id: user.id }, { onConflict: "post_id,user_id" });
            if (error) {
                throw friendlyError(error, "Não foi possível votar agora.");
            }
        },
        async toggleRepost(postId, reposted) {
            assertUuid(postId, "Publicação");
            const user = await requireUser();
            const supabase = await createSupabaseServerClient();
            const { error } = reposted
                ? await supabase.from("reposts").insert({ post_id: postId, user_id: user.id })
                : await supabase.from("reposts").delete().eq("post_id", postId).eq("user_id", user.id);
            if (error && error.code !== "23505") {
                throw friendlyError(error, "Não foi possível repostar agora.");
            }
        },
        async toggleCommentLike(commentId, liked) {
            assertUuid(commentId, "Comentário");
            const user = await requireUser();
            const supabase = await createSupabaseServerClient();
            const { error } = liked
                ? await supabase.from("comment_likes").insert({ comment_id: commentId, user_id: user.id })
                : await supabase.from("comment_likes").delete().eq("comment_id", commentId).eq("user_id", user.id);
            if (error && error.code !== "23505") {
                throw friendlyError(error, "Não foi possível curtir agora.");
            }
        },
        async addComment(postId, body, parentId, gif) {
            assertUuid(postId, "Publicação");
            if (parentId) {
                assertUuid(parentId, "Comentário");
            }
            const user = await requireUser();
            const supabase = await createSupabaseServerClient();
            const { error } = await supabase.from("comments").insert({
                post_id: postId,
                parent_id: parentId,
                author_id: user.id,
                body: body.slice(0, 1000),
                gif_slug: gif?.slug ?? null,
                gif_url: gif?.url ?? null,
                gif_still_url: gif?.stillUrl ?? null,
                gif_width: gif?.width ?? null,
                gif_height: gif?.height ?? null,
                gif_title: gif ? gif.title.slice(0, 200) : null,
            });
            if (error) {
                throw friendlyError(error, "Não foi possível comentar agora.");
            }
        },
        async reportComment(commentId) {
            assertUuid(commentId, "Comentário");
            const user = await requireUser();
            const supabase = await createSupabaseServerClient();
            const { error } = await supabase.from("comment_reports").insert({ comment_id: commentId, reporter_id: user.id });
            if (error?.code === "23505") {
                throw new Error("Você já denunciou este comentário.");
            }
            if (error) {
                throw friendlyError(error, "Não foi possível enviar a denúncia agora.");
            }
        },
        async reportPost(postId) {
            assertUuid(postId, "Publicação");
            const user = await requireUser();
            const supabase = await createSupabaseServerClient();
            const { error } = await supabase.from("post_reports").insert({ post_id: postId, reporter_id: user.id });
            if (error?.code === "23505") {
                throw new Error("Você já denunciou esta publicação.");
            }
            if (error) {
                throw friendlyError(error, "Não foi possível enviar a denúncia agora.");
            }
        },
        async submitProfilePost({ body, category, replyToId, quoteOfId, pollOptions, images, publishDirectly }) {
            const user = await requireUser();
            const supabase = await createSupabaseServerClient();

            for (const referenceId of [replyToId, quoteOfId]) {
                if (!referenceId) {
                    continue;
                }
                assertUuid(referenceId, "Publicação marcada");
                const { data } = await supabase.from("public_posts").select("id").eq("id", referenceId).maybeSingle();
                if (!data) {
                    throw new Error("A publicação que você quer marcar não está disponível.");
                }
            }
            const replyTo = replyToId || null;
            const quoteOf = replyTo ? null : quoteOfId || null;

            const slug = `${slugify(body).slice(0, 60) || "publicacao"}-${randomUUID().slice(0, 6)}`;
            const { data: post, error } = await supabase
                .from("posts")
                .insert({ slug, body: body.slice(0, 2000), category, is_anonymous: false, author_id: user.id, status: "new", reply_to_id: replyTo, quote_of_id: quoteOf })
                .select("id, slug")
                .single();
            if (error || !post) {
                throw friendlyError(error ?? { message: "sem retorno" }, "Não foi possível enviar a publicação agora.");
            }
            if (pollOptions.length > 0) {
                const { error: pollError } = await supabase
                    .from("poll_options")
                    .insert(pollOptions.map((label, position) => ({ post_id: post.id, position, label })));
                if (pollError) {
                    await createSupabaseAdminClient().from("posts").delete().eq("id", post.id);
                    throw friendlyError(pollError, "Não foi possível salvar a enquete. Tente de novo.");
                }
            }
            const publish = async () => {
                if (!publishDirectly) {
                    return { slug: post.slug, isPublished: false };
                }
                const { error: publishError } = await supabase.rpc("publish_staff_post", { p_post: post.id });
                if (publishError) {
                    console.error("[posts] staff direct publish", publishError);
                    return { slug: post.slug, isPublished: false };
                }
                return { slug: post.slug, isPublished: true };
            };
            if (images.length === 0) {
                return publish();
            }

            const admin = createSupabaseAdminClient();
            const uploaded: string[] = [];
            try {
                for (const image of images) {
                    const path = `${post.id}/${randomUUID()}.webp`;
                    const { error: uploadError } = await admin.storage
                        .from("post-images")
                        .upload(path, image.data, { contentType: "image/webp", cacheControl: "3600", upsert: false });
                    if (uploadError) {
                        throw uploadError;
                    }
                    uploaded.push(path);
                }
                const { error: rowsError } = await supabase.from("post_images").insert(
                    images.map((image, index) => ({
                        post_id: post.id,
                        storage_path: uploaded[index],
                        width: image.width,
                        height: image.height,
                        alt: `Imagem ${index + 1} de ${images.length} enviada com a publicação`,
                        position: index,
                    })),
                );
                if (rowsError) {
                    throw rowsError;
                }
            } catch (failure) {
                if (uploaded.length > 0) {
                    await admin.storage.from("post-images").remove(uploaded);
                }
                await admin.from("posts").delete().eq("id", post.id).eq("author_id", user.id).eq("status", "new");
                console.error("[storage] post images", failure);
                throw new Error("Não foi possível enviar as imagens agora. Tente de novo.");
            }
            return publish();
        },
    },
    calendar: {
        async listUpcoming() {
            const supabase = await createSupabaseServerClient();
            const { data } = await supabase.from("public_calendar_dates").select("id, date, type, title, post_slug").order("date").limit(100);
            return toCalendar(data);
        },
        async listByMonth(year, month) {
            const supabase = await createSupabaseServerClient();
            const start = `${year}-${String(month).padStart(2, "0")}-01`;
            const end = new Date(Date.UTC(year, month, 1)).toISOString().slice(0, 10);
            const { data } = await supabase
                .from("public_calendar_dates")
                .select("id, date, type, title, post_slug")
                .gte("date", start)
                .lt("date", end)
                .order("date");
            return toCalendar(data);
        },
    },
    profiles: {
        async suggestMentions(prefix) {
            const term = prefix.trim().replace(/^@/, "");
            if (!/^[A-Za-z0-9._-]{1,20}$/.test(term)) {
                return [];
            }
            const supabase = await createSupabaseServerClient();
            const { data } = await supabase
                .from("public_profiles")
                .select(PROFILE_COLUMNS)
                .ilike("nickname", `${escapeLike(term)}%`)
                .order("nickname")
                .limit(6);
            return (data ?? []).map((row) => authorFromProfile(row));
        },
        async getByNickname(nickname) {
            if (!/^[A-Za-z0-9._-]{3,20}$/.test(nickname)) {
                return null;
            }
            const supabase = await createSupabaseServerClient();
            const { data: row } = await supabase.from("public_profiles").select(PROFILE_COLUMNS).ilike("nickname", escapeLike(nickname)).maybeSingle();
            if (!row?.id) {
                return null;
            }
            const viewer = await getVerifiedUserId();
            const [badges, comments, likes, rewards] = await Promise.all([
                supabase.from("user_badges").select("badge_id, display_order, badges(id, name, description, tier)").eq("user_id", row.id).is("revoked_at", null),
                supabase.from("comments").select("id", { count: "exact", head: true }).eq("author_id", row.id),
                supabase.from("post_likes").select("post_id", { count: "exact", head: true }).eq("user_id", row.id),
                viewer?.id === row.id ? supabase.from("user_rewards").select("reward_id") : Promise.resolve({ data: [] as { reward_id: string }[] }),
            ]);
            const rewardIds = new Set((rewards.data ?? []).map((reward) => reward.reward_id));
            return {
                id: row.id,
                nickname: row.nickname ?? "",
                nickColor: (row.nick_color ?? "default") as NickColor,
                nickPaint: paintOf(row.nick_color, row.nick_color_from, row.nick_color_to),
                rewards: {
                    solidColor: rewardIds.has("color_custom"),
                    glowColor: rewardIds.has("color_glow"),
                    gradientColor: rewardIds.has("color_gradient"),
                    profileBackground: rewardIds.has("profile_background"),
                },
                avatarUrl: storageUrl("profile-media", row.avatar_path),
                bannerUrl: storageUrl("profile-media", row.banner_path),
                likeStyle: (row.like_style ?? "default") as LikeStyle,
                role: (row.role ?? "member") as Role,
                joinedAt: row.created_at ?? new Date().toISOString(),
                commentCount: comments.count ?? 0,
                likeCount: likes.count ?? 0,
                badges: (badges.data ?? []).flatMap((item) => (item.badges ? [{ ...toBadge(item.badges), displayOrder: item.display_order }] : [])),
                hubbe: row.hubbe_nickname ? { nickname: row.hubbe_nickname, motto: row.hubbe_motto ?? "", isVerified: Boolean(row.hubbe_verified) } : null,
                isSuspended: Boolean(row.is_suspended),
                profileBg: row.profile_bg ?? null,
                profilePanelBg: row.profile_panel_bg ?? null,
                profileBgImageUrl: storageUrl("profile-media", row.profile_bg_path),
            } satisfies Profile;
        },
        async listAllBadges() {
            const supabase = await createSupabaseServerClient();
            const { data } = await supabase.from("badges").select("id, name, description, tier");
            return (data ?? []).map(toBadge);
        },
        async updateNickColor(userId, color, paint) {
            const user = await requireUser();
            if (user.id !== userId) {
                throw new Error("Você só pode alterar o próprio perfil.");
            }
            const supabase = await createSupabaseServerClient();
            const { error } = await supabase
                .from("profiles")
                .update({ nick_color: color, nick_color_from: paint?.from ?? null, nick_color_to: paint?.to ?? null })
                .eq("id", user.id);
            if (error) {
                throw friendlyError(error, "Não foi possível salvar a cor agora.");
            }
        },
        async updateProfileTheme(userId, theme) {
            const user = await requireUser();
            if (user.id !== userId) {
                throw new Error("Você só pode alterar o próprio perfil.");
            }
            const supabase = await createSupabaseServerClient();
            const { error } = await supabase.from("profiles").update({ profile_bg: theme.background, profile_panel_bg: theme.panel }).eq("id", user.id);
            if (error) {
                throw friendlyError(error, "Não foi possível salvar o fundo agora.");
            }
        },
        async updateBadgeOrder(userId, badgeIds) {
            const user = await requireUser();
            if (user.id !== userId) {
                throw new Error("Você só pode alterar o próprio perfil.");
            }
            const supabase = await createSupabaseServerClient();
            const { error } = await supabase.rpc("set_badge_order", { p_badges: badgeIds });
            if (error) {
                throw friendlyError(error, "Não foi possível salvar a ordem dos emblemas agora.");
            }
        },
        async updateLikeStyle(userId, style) {
            const user = await requireUser();
            if (user.id !== userId) {
                throw new Error("Você só pode alterar o próprio perfil.");
            }
            const supabase = await createSupabaseServerClient();
            const { error } = await supabase.from("profiles").update({ like_style: style }).eq("id", user.id);
            if (error) {
                throw friendlyError(error, "Não foi possível salvar a curtida agora.");
            }
        },
        async updateProfileImage(userId, kind, image) {
            const user = await requireUser();
            if (user.id !== userId) {
                throw new Error("Você só pode alterar o próprio perfil.");
            }
            const supabase = await createSupabaseServerClient();
            const column = PROFILE_IMAGE_COLUMNS[kind];
            const { data: current } = await supabase.from("profiles").select("avatar_path, banner_path, profile_bg_path").eq("id", user.id).single();
            const oldPath = current?.[column] ?? null;
            const admin = createSupabaseAdminClient();

            const newPath = image ? `${user.id}/${kind}-${randomUUID()}.webp` : null;
            if (image && newPath) {
                const { error } = await admin.storage
                    .from("profile-media")
                    .upload(newPath, image, { contentType: "image/webp", cacheControl: "31536000", upsert: false });
                if (error) {
                    console.error("[storage] profile", error.message);
                    throw new Error("Não foi possível salvar a imagem agora.");
                }
            }
            const changes = { [column]: newPath } as { avatar_path?: string | null; banner_path?: string | null; profile_bg_path?: string | null };
            const { error } = await supabase.from("profiles").update(changes).eq("id", user.id);
            if (error) {
                if (newPath) {
                    await admin.storage.from("profile-media").remove([newPath]);
                }
                throw friendlyError(error, "Não foi possível salvar a imagem agora.");
            }
            if (oldPath) {
                await admin.storage.from("profile-media").remove([oldPath]);
            }
            return storageUrl("profile-media", newPath);
        },
    },
    auth: {
        // Em cache durante a requisição: layout, página e ações leem a mesma pessoa sem repetir as consultas.
        getViewer: cache(async (): Promise<Viewer | null> => {
            const user = await getVerifiedUserId();
            if (!user) {
                return null;
            }
            const supabase = await createSupabaseServerClient();
            const [profile, rewards, superLeft] = await Promise.all([
                supabase
                    .from("profiles")
                    .select("id, nickname, nick_color, nick_color_from, nick_color_to, avatar_path, like_style, role, is_owner, banned_at, suspended_until")
                    .eq("id", user.id)
                    .maybeSingle(),
                supabase.from("user_rewards").select("reward_id").eq("user_id", user.id),
                supabase.rpc("super_likes_left"),
            ]);
            const row = profile.data;
            if (!row || row.banned_at) {
                return null;
            }
            const rewardIds = new Set((rewards.data ?? []).map((reward) => reward.reward_id));
            return {
                id: row.id,
                nickname: row.nickname,
                email: user.email ?? "",
                nickColor: row.nick_color as NickColor,
                nickPaint: paintOf(row.nick_color, row.nick_color_from, row.nick_color_to),
                avatarUrl: storageUrl("profile-media", row.avatar_path),
                rewards: {
                    solidColor: rewardIds.has("color_custom"),
                    glowColor: rewardIds.has("color_glow"),
                    gradientColor: rewardIds.has("color_gradient"),
                    profileBackground: rewardIds.has("profile_background"),
                },
                likeStyle: row.like_style as LikeStyle,
                superLikesLeft: Number(superLeft.data ?? 0),
                role: row.role as Role,
                isOwner: row.is_owner,
                suspendedUntil: row.suspended_until && new Date(row.suspended_until).getTime() > Date.now() ? row.suspended_until : null,
            };
        }),
    },
    moderation: {
        // Leituras com a sessão da equipe: a RLS só libera fila, denúncias e registro para editores e admins.
        async listQueue() {
            const supabase = await createSupabaseServerClient();
            const { data: rows, error } = await supabase
                .from("posts")
                .select("id, title, body, category, status, submitted_at, is_anonymous, author_id, reply_to_id, quote_of_id")
                .in("status", ["new", "in_review"])
                .order("submitted_at")
                .limit(100);
            if (error) {
                throw friendlyError(error, "Não foi possível carregar a fila.");
            }
            const posts = rows ?? [];
            if (posts.length === 0) {
                return [];
            }
            const ids = posts.map((post) => post.id);
            const [images, authors, quoted, polls] = await Promise.all([
                supabase.from("post_images").select("post_id, storage_path, width, height, alt, position").in("post_id", ids).order("position"),
                supabase
                    .from("profiles")
                    .select("id, nickname")
                    .in("id", posts.filter((post) => !post.is_anonymous && post.author_id).map((post) => post.author_id as string)),
                quotedSummaries(supabase, posts.flatMap((post) => [post.reply_to_id, post.quote_of_id])),
                supabase.from("poll_options").select("post_id, position, label").in("post_id", ids).order("position"),
            ]);
            const nickById = new Map((authors.data ?? []).map((author) => [author.id, author.nickname]));
            return posts.map((post) => {
                return {
                    id: post.id,
                    title: post.title,
                    body: post.body,
                    category: post.category as PostCategory,
                    images: (images.data ?? [])
                        .filter((image) => image.post_id === post.id)
                        .map((image, index) => ({
                            id: `${post.id}-${index}`,
                            url: `/api/post-images/${image.storage_path}`,
                            width: image.width,
                            height: image.height,
                            alt: image.alt,
                        })),
                    authorNickname: post.is_anonymous ? null : (nickById.get(post.author_id ?? "") ?? "Conta excluída"),
                    status: post.status as QueueItem["status"],
                    submittedAt: post.submitted_at,
                    replyTo: (post.reply_to_id && quoted.get(post.reply_to_id)) || null,
                    quoteOf: (post.quote_of_id && quoted.get(post.quote_of_id)) || null,
                    pollOptions: (polls.data ?? []).filter((option) => option.post_id === post.id).map((option) => option.label),
                };
            });
        },
        async listReports() {
            const supabase = await createSupabaseServerClient();
            const { data: reports, error } = await supabase.from("comment_reports").select("comment_id").is("resolved_at", null).limit(500);
            if (error) {
                throw friendlyError(error, "Não foi possível carregar as denúncias.");
            }
            const counts = new Map<string, number>();
            for (const report of reports ?? []) {
                counts.set(report.comment_id, (counts.get(report.comment_id) ?? 0) + 1);
            }
            if (counts.size === 0) {
                return [];
            }
            const { data: comments } = await supabase
                .from("comments")
                .select("id, body, author_id, post_id, is_hidden")
                .in("id", [...counts.keys()]);
            const list = comments ?? [];
            const [authors, posts] = await Promise.all([
                supabase.from("profiles").select("id, nickname").in("id", list.map((comment) => comment.author_id ?? "").filter(Boolean)),
                supabase.from("posts").select("id, slug").in("id", list.map((comment) => comment.post_id)),
            ]);
            const nickById = new Map((authors.data ?? []).map((author) => [author.id, author.nickname]));
            const slugById = new Map((posts.data ?? []).map((post) => [post.id, post.slug]));
            return list
                .map((comment) => ({
                    id: comment.id,
                    commentId: comment.id,
                    commentBody: comment.body,
                    commentAuthor: nickById.get(comment.author_id ?? "") ?? "Conta excluída",
                    postSlug: slugById.get(comment.post_id) ?? "",
                    reportCount: counts.get(comment.id) ?? 0,
                    isHidden: comment.is_hidden,
                }))
                .sort((a, b) => b.reportCount - a.reportCount);
        },
        async listPostReports() {
            const supabase = await createSupabaseServerClient();
            const { data: reports, error } = await supabase.from("post_reports").select("post_id").is("resolved_at", null).limit(500);
            if (error) {
                throw friendlyError(error, "Não foi possível carregar as denúncias.");
            }
            const counts = new Map<string, number>();
            for (const report of reports ?? []) {
                counts.set(report.post_id, (counts.get(report.post_id) ?? 0) + 1);
            }
            if (counts.size === 0) {
                return [];
            }
            const { data: posts } = await supabase.from("posts").select("id, slug, title, body, author_id").in("id", [...counts.keys()]);
            const list = posts ?? [];
            const authorIds = list.map((post) => post.author_id).filter((id): id is string => Boolean(id));
            const { data: authors } = authorIds.length > 0 ? await supabase.from("profiles").select("id, nickname").in("id", authorIds) : { data: [] };
            const nickById = new Map((authors ?? []).map((author) => [author.id, author.nickname]));
            return list
                .map((post) => ({
                    postId: post.id,
                    postSlug: post.slug,
                    postExcerpt: (post.title ?? post.body ?? "").slice(0, 140),
                    postAuthor: post.author_id ? (nickById.get(post.author_id) ?? "Conta excluída") : null,
                    reportCount: counts.get(post.id) ?? 0,
                }))
                .sort((a, b) => b.reportCount - a.reportCount);
        },
        async counts(viewerId, logSince) {
            const supabase = await createSupabaseServerClient();
            const [queue, postReports, commentReports, log] = await Promise.all([
                supabase.from("posts").select("id", { count: "exact", head: true }).in("status", ["new", "in_review"]),
                supabase.from("post_reports").select("post_id").is("resolved_at", null).limit(1000),
                supabase.from("comment_reports").select("comment_id").is("resolved_at", null).limit(1000),
                supabase.from("moderation_log").select("id", { count: "exact", head: true }).gt("created_at", logSince).neq("actor_id", viewerId),
            ]);
            return {
                queue: queue.count ?? 0,
                reports: new Set((postReports.data ?? []).map((row) => row.post_id)).size + new Set((commentReports.data ?? []).map((row) => row.comment_id)).size,
                log: log.count ?? 0,
            };
        },
        async listLog() {
            const supabase = await createSupabaseServerClient();
            const { data: rows, error } = await supabase
                .from("moderation_log")
                .select("id, actor_id, action, target_label, created_at")
                .order("created_at", { ascending: false })
                .limit(100);
            if (error) {
                throw friendlyError(error, "Não foi possível carregar o registro.");
            }
            const actorIds = [...new Set((rows ?? []).map((row) => row.actor_id).filter((id): id is string => Boolean(id)))];
            const { data: actors } = actorIds.length > 0 ? await supabase.from("profiles").select("id, nickname").in("id", actorIds) : { data: [] };
            const nickById = new Map((actors ?? []).map((actor) => [actor.id, actor.nickname]));
            return (rows ?? []).map((row) => ({
                id: String(row.id),
                actorNickname: nickById.get(row.actor_id ?? "") ?? "Conta excluída",
                action: row.action as ModerationLogEntry["action"],
                targetLabel: row.target_label,
                createdAt: row.created_at,
            }));
        },
        async approve(postId, editedBody) {
            assertUuid(postId, "Publicação");
            await callModeration("moderate_post", { p_post: postId, p_decision: "approve", p_body: editedBody ?? undefined }, "Não foi possível aprovar agora.");
        },
        async reject(postId, reason) {
            assertUuid(postId, "Publicação");
            await callModeration("moderate_post", { p_post: postId, p_decision: "reject", p_reason: reason }, "Não foi possível reprovar agora.");
        },
        async undo(postId) {
            assertUuid(postId, "Publicação");
            await callModeration("undo_moderation", { p_post: postId }, "Não foi possível desfazer agora.");
        },
        async resolveReport(commentId, remove) {
            assertUuid(commentId, "Comentário");
            await callModeration("resolve_comment_reports", { p_comment: commentId, p_remove: remove }, "Não foi possível resolver a denúncia agora.");
        },
        async dismissPostReports(postId) {
            assertUuid(postId, "Publicação");
            await callModeration("dismiss_post_reports", { p_post: postId }, "Não foi possível resolver a denúncia agora.");
        },
        async deletePost(postId) {
            assertUuid(postId, "Publicação");
            await callModeration("delete_post", { p_post: postId }, "Não foi possível apagar a publicação agora.");
        },
        async createLeak(input) {
            const supabase = await createSupabaseServerClient();
            const base = slugify(input.title).slice(0, 60) || "leak";
            const { data, error } = await supabase.rpc("create_leak_post", {
                p_slug: `${base}-${randomUUID().slice(0, 6)}`,
                p_title: input.title,
                p_body: input.body,
                p_category: input.category,
                p_publish_at: input.publishAt ?? undefined,
                p_teaser_until: input.teaserUntil ?? undefined,
                p_calendar_date: input.calendar?.date,
                p_calendar_type: input.calendar?.type,
                p_calendar_title: input.calendar?.title,
            });
            if (error) {
                throw friendlyError(error, "Não foi possível criar o post LEAK agora.");
            }
            const slug = String(data);
            if (input.images.length === 0) {
                return slug;
            }

            const admin = createSupabaseAdminClient();
            const { data: post } = await admin.from("posts").select("id").eq("slug", slug).single();
            if (!post) {
                throw new Error("Post criado, mas não foi possível anexar as imagens.");
            }
            const uploaded: string[] = [];
            try {
                const rows = [];
                for (const [index, image] of input.images.entries()) {
                    const name = randomUUID();
                    const original = `${post.id}/${name}.webp`;
                    const blurred = `${post.id}/${name}-blur.webp`;
                    for (const [path, data] of [
                        [original, image.original.data],
                        [blurred, image.blurred],
                    ] as const) {
                        const { error: uploadError } = await admin.storage
                            .from("post-images")
                            .upload(path, data, { contentType: "image/webp", cacheControl: "3600", upsert: false });
                        if (uploadError) {
                            throw uploadError;
                        }
                        uploaded.push(path);
                    }
                    rows.push({
                        post_id: post.id,
                        storage_path: original,
                        blur_path: blurred,
                        width: image.original.width,
                        height: image.original.height,
                        alt: `Imagem ${index + 1} de ${input.images.length} do leak`,
                        position: index,
                    });
                }
                const { error: rowsError } = await admin.from("post_images").insert(rows);
                if (rowsError) {
                    throw rowsError;
                }
            } catch (failure) {
                if (uploaded.length > 0) {
                    await admin.storage.from("post-images").remove(uploaded);
                }
                await admin.from("posts").delete().eq("id", post.id);
                console.error("[storage] leak images", failure);
                throw new Error("Não foi possível enviar as imagens do leak. Nada foi publicado; tente de novo.");
            }
            return slug;
        },
    },
    notifications: {
        async list(limit = 50) {
            const supabase = await createSupabaseServerClient();
            const { data } = await supabase
                .from("notifications")
                .select("id, kind, payload, read_at, created_at")
                .order("created_at", { ascending: false })
                .limit(Math.min(Math.max(limit, 1), 50));
            const rows = data ?? [];
            const slugs = [...new Set(rows.map((row) => (row.payload as { slug?: unknown } | null)?.slug).filter((slug): slug is string => typeof slug === "string"))];
            const { data: posts } = slugs.length > 0 ? await supabase.from("posts").select("slug, title, body").in("slug", slugs) : { data: [] };
            const titleBySlug = new Map((posts ?? []).map((post) => [post.slug, post.title ?? post.body.slice(0, 80)]));
            const actorIds = rows.map((row) => (row.payload as { actor_id?: unknown } | null)?.actor_id).filter((id): id is string => typeof id === "string");
            const actors = await profilesById(supabase, actorIds);
            const actorNicknames = new Map([...actors].map(([id, profile]) => [id, profile.nickname ?? ""]));
            return rows.map((row) => {
                const slug = (row.payload as { slug?: unknown } | null)?.slug;
                return notificationOf(row, typeof slug === "string" ? (titleBySlug.get(slug) ?? null) : null, actorNicknames);
            });
        },
        async get(id) {
            if (!UUID.test(id)) {
                return null;
            }
            const supabase = await createSupabaseServerClient();
            const { data: row } = await supabase.from("notifications").select("id, kind, payload, read_at, created_at").eq("id", id).maybeSingle();
            if (!row) {
                return null;
            }
            const payload = (row.payload ?? {}) as { slug?: string; post_id?: string; reason?: string | null; count?: number };
            const { data: post } =
                typeof payload.post_id === "string" && UUID.test(payload.post_id)
                    ? await supabase.from("posts").select("title, body, category, submitted_at, slug").eq("id", payload.post_id).maybeSingle()
                    : { data: null };
            return {
                notification: notificationOf(row, post ? (post.title ?? post.body.slice(0, 80)) : null),
                post: post ? { title: post.title, body: post.body, category: post.category as PostCategory, submittedAt: post.submitted_at } : null,
            };
        },
        async unreadCount() {
            const user = await getVerifiedUserId();
            if (!user) {
                return 0;
            }
            const supabase = await createSupabaseServerClient();
            const { count } = await supabase
                .from("notifications")
                .select("id", { count: "exact", head: true })
                .eq("user_id", user.id)
                .is("read_at", null);
            return count ?? 0;
        },
        async markAllRead() {
            const user = await requireUser();
            const supabase = await createSupabaseServerClient();
            await supabase.from("notifications").update({ read_at: new Date().toISOString() }).eq("user_id", user.id).is("read_at", null);
        },
        async markRead(id) {
            assertUuid(id, "Aviso");
            const user = await requireUser();
            const supabase = await createSupabaseServerClient();
            await supabase.from("notifications").update({ read_at: new Date().toISOString() }).eq("id", id).eq("user_id", user.id).is("read_at", null);
        },
        async clearRead() {
            const user = await requireUser();
            const supabase = await createSupabaseServerClient();
            const { error } = await supabase.from("notifications").delete().eq("user_id", user.id).not("read_at", "is", null);
            if (error) {
                throw friendlyError(error, "Não foi possível limpar os avisos agora.");
            }
        },
    },
    faq: {
        async sendFeedback(faqId, helpful, voterKey) {
            const { error } = await createSupabaseAdminClient()
                .from("faq_feedback")
                .upsert({ faq_id: faqId, voter_key: voterKey, helpful, updated_at: new Date().toISOString() }, { onConflict: "faq_id,voter_key" });
            if (error) {
                throw friendlyError(error, "Não foi possível enviar sua resposta agora.");
            }
        },
    },
    tracking: {
        /**
         * Consulta pelo código. Usa a service role porque a publicação anônima não tem dono para a RLS conferir;
         * a busca é só pelo HMAC do código e devolve apenas status, motivo e link, nunca dados do post.
         */
        async getStatus(input) {
            const code = normalizeTrackingCode(input);
            if (!code) {
                return { code: input.trim().slice(0, 20).toUpperCase(), status: "not_found" };
            }
            const admin = createSupabaseAdminClient();
            const { data } = await admin
                .from("posts")
                .select("slug, status, rejection_reason")
                .eq("tracking_code_hash", hashTrackingCode(code))
                .eq("is_anonymous", true)
                .maybeSingle();
            if (!data) {
                return { code, status: "not_found" };
            }
            if (data.status === "rejected") {
                return { code, status: "rejected", reason: data.rejection_reason ?? undefined };
            }
            if (data.status === "approved") {
                const { data: visible } = await admin.from("public_posts").select("slug").eq("slug", data.slug).maybeSingle();
                return visible ? { code, status: "approved", postSlug: data.slug } : { code, status: "pending" };
            }
            return { code, status: "pending" };
        },
    },
    team: {
        // Leituras com a sessão: a RLS libera os perfis completos só para a equipe. A troca de papel é feita por
        // set_member_role, que recusa quem não é a conta oficial (a tela também confere antes).
        async listStaff() {
            const supabase = await createSupabaseServerClient();
            const { data, error } = await supabase
                .from("profiles")
                .select(TEAM_COLUMNS)
                .or("role.in.(editor,admin),is_owner.eq.true")
                .is("banned_at", null)
                .order("nickname");
            if (error) {
                throw friendlyError(error, "Não foi possível carregar a equipe agora.");
            }
            return (data ?? []).map(toTeamMember).sort((a, b) => Number(b.isOwner) - Number(a.isOwner));
        },
        async search(query) {
            const term = query.trim().replace(/^@/, "");
            if (term.length < 2) {
                return [];
            }
            const supabase = await createSupabaseServerClient();
            const pattern = `%${escapeLike(term)}%`;
            const { data, error } = await supabase
                .from("profiles")
                .select(TEAM_COLUMNS)
                .eq("role", "member")
                .eq("is_owner", false)
                .is("banned_at", null)
                .ilike("nickname", pattern)
                .order("nickname")
                .limit(10);
            if (error) {
                throw friendlyError(error, "Não foi possível buscar agora.");
            }
            return (data ?? []).map(toTeamMember);
        },
        async setRole(profileId, role) {
            const supabase = await createSupabaseServerClient();
            const { error } = await supabase.rpc("set_member_role", { p_profile_id: profileId, p_role: role });
            if (error) {
                throw friendlyError(error, "Não foi possível mudar o acesso agora.");
            }
        },
    },
    account: {
        // Trocas sensíveis (e-mail, senha, exclusão) conferem a senha atual antes. A exclusão usa a service role só para
        // apagar o próprio usuário; o banco põe "Conta excluída" no conteúdo e a fila do Storage apaga foto e banner.
        async nicknameChangesLeft(userId) {
            const supabase = await createSupabaseServerClient();
            const { data } = await supabase.from("profiles").select("nickname_changes_left").eq("id", userId).maybeSingle();
            return data?.nickname_changes_left ?? 0;
        },
        async changeEmail(currentEmail, password, newEmail) {
            const supabase = await createSupabaseServerClient();
            await confirmPassword(supabase, currentEmail, password);
            const { error } = await supabase.auth.updateUser({ email: newEmail }, { emailRedirectTo: `${siteUrl()}/auth/confirm` });
            if (error) {
                if (error.code === "email_exists") {
                    throw new Error("Esse e-mail já tem conta no Leaks.");
                }
                if (error.status === 429) {
                    throw new Error("Muitas tentativas seguidas. Espere alguns minutos e tente de novo.");
                }
                throw friendlyError(error, "Não foi possível trocar o e-mail agora.");
            }
        },
        async changeNickname(userId, nickname) {
            const supabase = await createSupabaseServerClient();
            const { error } = await supabase.from("profiles").update({ nickname }).eq("id", userId);
            if (error) {
                if (error.code === "23505") {
                    throw new Error("Esse apelido já está em uso. Escolha outro.");
                }
                throw friendlyError(error, "Não foi possível trocar o apelido agora.");
            }
        },
        async changePassword(currentEmail, currentPassword, newPassword) {
            const supabase = await createSupabaseServerClient();
            await confirmPassword(supabase, currentEmail, currentPassword);
            const { error } = await supabase.auth.updateUser({ password: newPassword });
            if (error) {
                throw passwordError(error);
            }
        },
        async exportData(userId) {
            const supabase = await createSupabaseServerClient();
            const admin = createSupabaseAdminClient();
            const own = async (table: string, column: string, client: typeof supabase = supabase) => {
                const { data } = await client.from(table as "posts").select("*").eq(column as "id", userId);
                return data ?? [];
            };
            const [profile, posts, comments, postLikes, commentLikes, reposts, pollVotes, badges, rewards, notifications, sanctions, commentReports, postReports] =
                await Promise.all([
                    own("profiles", "id"),
                    own("posts", "author_id"),
                    own("comments", "author_id"),
                    own("post_likes", "user_id"),
                    own("comment_likes", "user_id"),
                    own("reposts", "user_id"),
                    own("poll_votes", "user_id"),
                    own("user_badges", "user_id", admin),
                    own("user_rewards", "user_id"),
                    own("notifications", "user_id"),
                    own("sanctions", "user_id"),
                    own("comment_reports", "reporter_id", admin),
                    own("post_reports", "reporter_id", admin),
                ]);
            return {
                geradoEm: new Date().toISOString(),
                aviso: "Cópia dos dados da sua conta no Leaks (LGPD). Publicações anônimas não aparecem porque nunca foram ligadas à conta.",
                perfil: profile[0] ?? null,
                publicacoes: posts,
                comentarios: comments,
                curtidasEmPublicacoes: postLikes,
                curtidasEmComentarios: commentLikes,
                reposts,
                votosEmEnquetes: pollVotes,
                insignias: badges,
                recompensas: rewards,
                avisos: notifications,
                punicoes: sanctions,
                denunciasEnviadas: { comentarios: commentReports, publicacoes: postReports },
            };
        },
        async deleteAccount(userId, email, password) {
            const supabase = await createSupabaseServerClient();
            await confirmPassword(supabase, email, password);
            const { data: profile } = await supabase.from("profiles").select("role, is_owner").eq("id", userId).maybeSingle();
            if (profile?.is_owner) {
                throw new Error("A conta oficial Leaks não pode ser excluída.");
            }
            const { error } = await createSupabaseAdminClient().auth.admin.deleteUser(userId);
            if (error) {
                throw friendlyError(error, "Não foi possível excluir a conta agora.");
            }
            await supabase.auth.signOut({ scope: "local" });
        },
        async requestPasswordReset(email) {
            const supabase = await createSupabaseServerClient();
            const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: `${siteUrl()}/auth/recovery` });
            if (error && error.status === 429) {
                throw new Error("Muitas tentativas seguidas. Espere alguns minutos e tente de novo.");
            }
            if (error) {
                console.error("[supabase] reset", error.code);
            }
        },
        async resetPassword(newPassword) {
            const supabase = await createSupabaseServerClient();
            const { error } = await supabase.auth.updateUser({ password: newPassword });
            if (error) {
                throw passwordError(error);
            }
        },
    },
    sanctions: {
        // Leituras com a sessão: a RLS mostra punições só para a equipe (e para a própria pessoa). Escritas só pelas
        // funções apply_sanction e revoke_sanction, que conferem papel e permissões no banco.
        async searchMembers(query) {
            const term = query.trim().replace(/^@/, "");
            if (term.length < 2) {
                return [];
            }
            const supabase = await createSupabaseServerClient();
            const { data, error } = await supabase
                .from("profiles")
                .select(SANCTION_MEMBER_COLUMNS)
                .ilike("nickname", `%${escapeLike(term)}%`)
                .order("nickname")
                .limit(10);
            if (error) {
                throw friendlyError(error, "Não foi possível buscar agora.");
            }
            return (data ?? []).map(toSanctionMember);
        },
        async getMember(profileId) {
            if (!UUID.test(profileId)) {
                return null;
            }
            const supabase = await createSupabaseServerClient();
            const { data } = await supabase.from("profiles").select(SANCTION_MEMBER_COLUMNS).eq("id", profileId).maybeSingle();
            return data ? toSanctionMember(data) : null;
        },
        async listForMember(profileId) {
            if (!UUID.test(profileId)) {
                return [];
            }
            const supabase = await createSupabaseServerClient();
            const { data, error } = await supabase.from("sanctions").select(SANCTION_COLUMNS).eq("user_id", profileId).order("created_at", { ascending: false });
            if (error) {
                throw friendlyError(error, "Não foi possível carregar o histórico.");
            }
            return withSanctionNames(supabase, data ?? []);
        },
        async listRecent() {
            const supabase = await createSupabaseServerClient();
            const { data, error } = await supabase.from("sanctions").select(SANCTION_COLUMNS).order("created_at", { ascending: false }).limit(30);
            if (error) {
                throw friendlyError(error, "Não foi possível carregar as punições.");
            }
            return withSanctionNames(supabase, data ?? []);
        },
        async apply(input) {
            assertUuid(input.userId, "Conta");
            const supabase = await createSupabaseServerClient();
            const { error } = await supabase.rpc("apply_sanction", {
                p_user: input.userId,
                p_type: input.type,
                p_reason: input.reason,
                p_details: input.details,
                p_days: input.type === "suspension" ? (input.days ?? 0) : 0,
            });
            if (error) {
                throw friendlyError(error, "Não foi possível aplicar a punição agora.");
            }
        },
        async revoke(sanctionId) {
            assertUuid(sanctionId, "Punição");
            const supabase = await createSupabaseServerClient();
            const { error } = await supabase.rpc("revoke_sanction", { p_sanction: sanctionId });
            if (error) {
                throw friendlyError(error, "Não foi possível desfazer a punição agora.");
            }
        },
    },
};

const TEAM_COLUMNS = "id, nickname, nick_color, nick_color_from, nick_color_to, avatar_path, role, is_owner";

function toTeamMember(row: {
    id: string;
    nickname: string;
    nick_color: string;
    nick_color_from: string | null;
    nick_color_to: string | null;
    avatar_path: string | null;
    role: string;
    is_owner: boolean;
}): TeamMember {
    return {
        id: row.id,
        nickname: row.nickname,
        nickColor: row.nick_color as NickColor,
        nickPaint: paintOf(row.nick_color, row.nick_color_from, row.nick_color_to),
        avatarUrl: storageUrl("profile-media", row.avatar_path),
        role: row.role as Role,
        isOwner: row.is_owner,
    };
}

/** Chama uma função de moderação do banco com a sessão da equipe (ela mesma confere o papel). */
async function callModeration(
    fn: "moderate_post" | "undo_moderation" | "resolve_comment_reports" | "dismiss_post_reports" | "delete_post",
    args: Record<string, unknown>,
    fallback: string,
) {
    const supabase = await createSupabaseServerClient();
    const { error } = await supabase.rpc(fn as "moderate_post", args as never);
    if (error) {
        throw friendlyError(error, fallback);
    }
}

async function requireUser() {
    const user = await getVerifiedUserId();
    if (!user) {
        throw new Error("Entre na sua conta para continuar.");
    }
    return user;
}

function toBadge(row: { id: string; name: string; description: string; tier: string }): Badge {
    const tier: BadgeTier = row.tier === "rare" ? "rare" : row.tier === "gold" ? "gold" : row.tier === "silver" ? "silver" : "bronze";
    return { id: row.id, name: row.name, description: row.description, tier };
}

function toCalendar(rows: { id: string | null; date: string | null; type: string | null; title: string | null; post_slug: string | null }[] | null): CalendarDate[] {
    return (rows ?? [])
        .filter((row) => row.id && row.date)
        .map((row) => ({
            id: row.id as string,
            date: `${row.date}T15:00:00.000Z`,
            type: row.type as CalendarDateType,
            title: row.title ?? "",
            postSlug: row.post_slug ?? "",
        }));
}

const SANCTION_MEMBER_COLUMNS = `${TEAM_COLUMNS}, suspended_until, banned_at`;
const SANCTION_COLUMNS = "id, user_id, type, reason_code, reason, issued_by, created_at, expires_at, revoked_at";

function toSanctionMember(row: Parameters<typeof toTeamMember>[0] & { suspended_until: string | null; banned_at: string | null }): SanctionMember {
    return {
        ...toTeamMember(row),
        suspendedUntil: row.suspended_until && new Date(row.suspended_until).getTime() > Date.now() ? row.suspended_until : null,
        bannedAt: row.banned_at,
    };
}

/** Completa as punições com o apelido de quem recebeu e de quem aplicou (uma consulta só para os dois). */
async function withSanctionNames(
    supabase: Awaited<ReturnType<typeof createSupabaseServerClient>>,
    rows: {
        id: string;
        user_id: string;
        type: string;
        reason_code: string;
        reason: string;
        issued_by: string | null;
        created_at: string;
        expires_at: string | null;
        revoked_at: string | null;
    }[],
): Promise<Sanction[]> {
    const ids = [...new Set(rows.flatMap((row) => [row.user_id, row.issued_by]).filter((id): id is string => Boolean(id)))];
    const { data: people } = ids.length > 0 ? await supabase.from("profiles").select("id, nickname").in("id", ids) : { data: [] };
    const nickById = new Map((people ?? []).map((person) => [person.id, person.nickname]));
    return rows.map((row) => ({
        id: row.id,
        userId: row.user_id,
        nickname: nickById.get(row.user_id) ?? "Conta excluída",
        type: row.type as SanctionType,
        reason: row.reason_code as SanctionReason,
        details: row.reason,
        issuedBy: row.issued_by ? (nickById.get(row.issued_by) ?? "Conta excluída") : "Sistema",
        createdAt: row.created_at,
        expiresAt: row.expires_at,
        revokedAt: row.revoked_at,
    }));
}

/** Confere a senha atual entrando de novo com ela; recusa com mensagem clara se estiver errada. */
async function confirmPassword(supabase: Awaited<ReturnType<typeof createSupabaseServerClient>>, email: string, password: string) {
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) {
        if (error.status === 429) {
            throw new Error("Muitas tentativas seguidas. Espere alguns minutos e tente de novo.");
        }
        throw new Error("Senha atual incorreta.");
    }
}

/** Traduz os erros do Supabase ao gravar uma senha nova. */
function passwordError(error: { code?: string; status?: number; message: string }): Error {
    if (error.code === "same_password") {
        return new Error("A nova senha precisa ser diferente da atual.");
    }
    if (error.code === "weak_password") {
        return new Error("Senha fraca. Use uma senha mais longa e difícil de adivinhar.");
    }
    if (error.code === "reauthentication_needed") {
        return new Error("Por segurança, entre de novo na sua conta e tente outra vez.");
    }
    return friendlyError(error, "Não foi possível trocar a senha agora.");
}

/**
 * Contagem de publicações por categoria, igual para todo mundo: usa um cliente sem sessão (só dados públicos)
 * e fica em cache por 60 segundos, em vez de 7 consultas a cada visita ao feed.
 */
const cachedCategoryCounts = unstable_cache(
    async (): Promise<Record<PostCategory | "all" | "polls", number>> => {
        const { url, anonKey } = supabaseEnv();
        const publicClient = createClient<Database>(url, anonKey, { auth: { persistSession: false, autoRefreshToken: false } });
        const count = async (category?: (typeof CATEGORIES)[number]) => {
            let query = publicClient.from("public_posts").select("id", { count: "exact", head: true });
            if (category) {
                query = query.eq("category", category);
            }
            const { count: total } = await query;
            return total ?? 0;
        };
        const [all, pollRows, ...perCategory] = await Promise.all([
            count(),
            publicClient.from("poll_options").select("post_id").then(({ data }) => data ?? []),
            ...CATEGORIES.map((category) => count(category)),
        ]);
        const polls = new Set(pollRows.map((row) => row.post_id)).size;
        return {
            ...(Object.fromEntries(CATEGORIES.map((category, index) => [category, perCategory[index]])) as Record<(typeof CATEGORIES)[number], number>),
            all,
            polls,
        };
    },
    ["feed-category-counts"],
    { revalidate: 60 },
);
