import "server-only";
import { randomUUID } from "node:crypto";
import { hashTrackingCode, normalizeTrackingCode } from "@/lib/anonymous";
import { slugify } from "@/lib/format";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { supabaseEnv } from "@/lib/supabase/env";
import { createSupabaseServerClient, getVerifiedUserId } from "@/lib/supabase/server";
import type {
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

// Implementação real com o Supabase. Toda leitura/escrita usa o cliente COM a sessão de quem navega
// (chave anon + RLS). A service role não é usada aqui.

type PostRow = Database["public"]["Views"]["public_posts"]["Row"];
type ProfileRow = Database["public"]["Views"]["public_profiles"]["Row"];
type Client = Awaited<ReturnType<typeof createSupabaseServerClient>>;

const POST_COLUMNS =
    "id, slug, title, body, category, is_anonymous, is_leak, is_pinned, teaser_until, reply_to_id, published_at, author_id, author_nickname, author_nick_color, author_nick_color_from, author_nick_color_to, author_avatar_path, author_role, author_deleted, like_count, comment_count, update_count";
const PROFILE_COLUMNS =
    "id, nickname, nick_color, nick_color_from, nick_color_to, avatar_path, banner_path, like_style, role, created_at, hubbe_nickname, hubbe_motto, hubbe_verified, is_suspended";
const FEED_LIMIT = 50;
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

/** Completa as linhas de public_posts com imagens, resposta marcada, última curtida e "eu curti". */
async function hydratePosts(supabase: Client, rows: PostRow[]): Promise<Post[]> {
    const posts = rows.filter((row) => row.id && row.slug);
    if (posts.length === 0) {
        return [];
    }
    const ids = posts.map((row) => row.id as string);
    const replyIds = [...new Set(posts.map((row) => row.reply_to_id).filter((id): id is string => Boolean(id)))];
    const viewer = await getVerifiedUserId();

    const [images, lastLikes, replies, mine] = await Promise.all([
        // View que já escolhe o caminho: desfocado durante o teaser, original depois da revelação.
        supabase.from("public_post_images").select("post_id, path, width, height, alt, position").in("post_id", ids).order("position"),
        supabase.from("post_last_like").select("post_id, user_id, style").in("post_id", ids),
        replyIds.length > 0
            ? supabase.from("public_posts").select("id, slug, title, body, author_nickname, is_anonymous").in("id", replyIds)
            : Promise.resolve({ data: [] as { id: string | null; slug: string | null; title: string | null; body: string | null; author_nickname: string | null; is_anonymous: boolean | null }[] }),
        viewer ? supabase.from("post_likes").select("post_id").eq("user_id", viewer.id).in("post_id", ids) : Promise.resolve({ data: [] as { post_id: string }[] }),
    ]);

    const likers = await profilesById(supabase, (lastLikes.data ?? []).map((like) => like.user_id ?? ""));
    const likedByMe = new Set((mine.data ?? []).map((like) => like.post_id));
    const replyById = new Map((replies.data ?? []).map((reply) => [reply.id, reply]));

    return posts.map((row): Post => {
        const id = row.id as string;
        const last = (lastLikes.data ?? []).find((like) => like.post_id === id);
        const liker = last?.user_id ? likers.get(last.user_id) : undefined;
        const reply = row.reply_to_id ? replyById.get(row.reply_to_id) : undefined;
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
                    // Bucket privado: a rota confere se o post é público antes de entregar a imagem.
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
            replyTo:
                reply && reply.slug
                    ? {
                          id: reply.id as string,
                          slug: reply.slug,
                          authorLabel: reply.is_anonymous ? "Anônimo" : `@${reply.author_nickname ?? ""}`,
                          excerpt: (reply.title ?? reply.body ?? "").slice(0, 90),
                      }
                    : null,
            updateCount: Number(row.update_count ?? 0),
            likeCount: Number(row.like_count ?? 0),
            commentCount: Number(row.comment_count ?? 0),
            lastLike: liker?.nickname ? { nickname: liker.nickname, style: (last?.style ?? "default") as LikeStyle } : null,
            viewerHasLiked: likedByMe.has(id),
        };
    });
}

export const supabaseServices: Services = {
    posts: {
        async listFeed({ category, search }) {
            const supabase = await createSupabaseServerClient();
            let rows: PostRow[];
            if (search) {
                const { data, error } = await supabase.rpc("search_posts", { term: search.slice(0, 100) });
                if (error) {
                    throw friendlyError(error, "Não foi possível buscar agora.");
                }
                rows = (data ?? []).filter((row) => !category || row.category === category);
            } else {
                let query = supabase.from("public_posts").select(POST_COLUMNS).order("published_at", { ascending: false }).limit(FEED_LIMIT);
                if (category) {
                    query = query.eq("category", category);
                }
                const { data, error } = await query;
                if (error) {
                    throw friendlyError(error, "Não foi possível carregar o feed.");
                }
                rows = (data ?? []) as PostRow[];
            }
            const posts = await hydratePosts(supabase, rows);
            return { pinned: posts.filter((post) => post.isPinned), posts: posts.filter((post) => !post.isPinned) };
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
            const { data } = await supabase
                .from("public_posts")
                .select(POST_COLUMNS)
                .eq("author_id", authorId)
                .order("published_at", { ascending: false })
                .limit(FEED_LIMIT);
            return hydratePosts(supabase, (data ?? []) as PostRow[]);
        },
        async listComments(postId) {
            if (!UUID.test(postId)) {
                return [];
            }
            const supabase = await createSupabaseServerClient();
            const { data: rows } = await supabase
                .from("comments")
                .select("id, post_id, parent_id, author_id, body, created_at, is_hidden")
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
                    createdAt: row.created_at,
                    likeCount: commentLikes.length,
                    viewerHasLiked: Boolean(viewer && commentLikes.some((like) => like.user_id === viewer.id)),
                    isHidden: row.is_hidden,
                    replies: [],
                };
            };
            // Árvore de 1 nível: respostas ficam dentro do comentário principal.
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
            // 23505 = já curtido (clique duplo): não é erro para quem usa.
            if (error && error.code !== "23505") {
                throw friendlyError(error, "Não foi possível curtir agora.");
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
        async addComment(postId, body, parentId) {
            assertUuid(postId, "Publicação");
            if (parentId) {
                assertUuid(parentId, "Comentário");
            }
            const user = await requireUser();
            const supabase = await createSupabaseServerClient();
            const { error } = await supabase.from("comments").insert({ post_id: postId, parent_id: parentId, author_id: user.id, body: body.slice(0, 1000) });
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
        async submitProfilePost({ body, category, replyToId, images }) {
            const user = await requireUser();
            const supabase = await createSupabaseServerClient();

            // Atualização só pode marcar um post público.
            let replyTo: string | null = null;
            if (replyToId) {
                assertUuid(replyToId, "Publicação marcada");
                const { data } = await supabase.from("public_posts").select("id").eq("id", replyToId).maybeSingle();
                if (!data) {
                    throw new Error("A publicação que você quer marcar não está disponível.");
                }
                replyTo = replyToId;
            }

            const slug = `${slugify(body).slice(0, 60) || "publicacao"}-${randomUUID().slice(0, 6)}`;
            // Insert com a sessão: a RLS garante autor = quem está logado e status "new".
            const { data: post, error } = await supabase
                .from("posts")
                .insert({ slug, body: body.slice(0, 2000), category, is_anonymous: false, author_id: user.id, status: "new", reply_to_id: replyTo })
                .select("id")
                .single();
            if (error || !post) {
                throw friendlyError(error ?? { message: "sem retorno" }, "Não foi possível enviar a publicação agora.");
            }
            if (images.length === 0) {
                return;
            }

            // Arquivos: só o servidor grava (service role), em caminho gerado aqui: <post_id>/<uuid>.webp.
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
                // Linhas com a sessão do autor: a RLS confere dono, status "new" e a pasta do post.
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
                // Sem meio-termo: se as imagens falharem, apaga arquivos e o post para a pessoa tentar de novo.
                if (uploaded.length > 0) {
                    await admin.storage.from("post-images").remove(uploaded);
                }
                await admin.from("posts").delete().eq("id", post.id).eq("author_id", user.id).eq("status", "new");
                console.error("[storage] post images", failure);
                throw new Error("Não foi possível enviar as imagens agora. Tente de novo.");
            }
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
                supabase.from("user_badges").select("badge_id, badges(id, name, description, tier)").eq("user_id", row.id).is("revoked_at", null),
                supabase.from("comments").select("id", { count: "exact", head: true }).eq("author_id", row.id),
                supabase.from("post_likes").select("post_id", { count: "exact", head: true }).eq("user_id", row.id),
                // Recompensas só são visíveis para a própria pessoa (RLS).
                viewer?.id === row.id ? supabase.from("user_rewards").select("reward_id") : Promise.resolve({ data: [] as { reward_id: string }[] }),
            ]);
            const rewardIds = new Set((rewards.data ?? []).map((reward) => reward.reward_id));
            return {
                id: row.id,
                nickname: row.nickname ?? "",
                nickColor: (row.nick_color ?? "default") as NickColor,
                nickPaint: paintOf(row.nick_color, row.nick_color_from, row.nick_color_to),
                rewards: { solidColor: rewardIds.has("color_custom"), glowColor: rewardIds.has("color_glow"), gradientColor: rewardIds.has("color_gradient") },
                avatarUrl: storageUrl("profile-media", row.avatar_path),
                bannerUrl: storageUrl("profile-media", row.banner_path),
                likeStyle: (row.like_style ?? "default") as LikeStyle,
                role: (row.role ?? "member") as Role,
                joinedAt: row.created_at ?? new Date().toISOString(),
                commentCount: comments.count ?? 0,
                likeCount: likes.count ?? 0,
                badges: (badges.data ?? []).flatMap((item) => (item.badges ? [toBadge(item.badges)] : [])),
                hubbe: row.hubbe_nickname ? { nickname: row.hubbe_nickname, motto: row.hubbe_motto ?? "", isVerified: Boolean(row.hubbe_verified) } : null,
                isSuspended: Boolean(row.is_suspended),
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
            const column = kind === "avatar" ? "avatar_path" : "banner_path";
            const { data: current } = await supabase.from("profiles").select("avatar_path, banner_path").eq("id", user.id).single();
            const oldPath = current?.[column] ?? null;
            const admin = createSupabaseAdminClient();

            // Nome novo a cada envio (cache pode ser eterno) dentro da pasta da pessoa.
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
            // Caminho gravado com a sessão: a RLS (só o dono) e a checagem do banco (pasta da própria conta) validam.
            const changes = kind === "avatar" ? { avatar_path: newPath } : { banner_path: newPath };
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
        async getViewer(): Promise<Viewer | null> {
            const user = await getVerifiedUserId();
            if (!user) {
                return null;
            }
            const supabase = await createSupabaseServerClient();
            const [profile, rewards, superLeft] = await Promise.all([
                // A própria linha de profiles é legível pelo dono (RLS); ninguém mais vê e-mail ou punições.
                supabase
                    .from("profiles")
                    .select("id, nickname, nick_color, nick_color_from, nick_color_to, avatar_path, like_style, role, is_owner, banned_at")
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
                rewards: { solidColor: rewardIds.has("color_custom"), glowColor: rewardIds.has("color_glow"), gradientColor: rewardIds.has("color_gradient") },
                likeStyle: row.like_style as LikeStyle,
                superLikesLeft: Number(superLeft.data ?? 0),
                role: row.role as Role,
                isOwner: row.is_owner,
            };
        },
    },
    moderation: {
        // Leituras com a sessão da equipe: a RLS só libera fila, denúncias e registro para editores e admins.
        async listQueue() {
            const supabase = await createSupabaseServerClient();
            const { data: rows, error } = await supabase
                .from("posts")
                .select("id, title, body, category, status, submitted_at, is_anonymous, author_id, reply_to_id")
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
            const replyIds = [...new Set(posts.map((post) => post.reply_to_id).filter((id): id is string => Boolean(id)))];
            const [images, authors, replies] = await Promise.all([
                supabase.from("post_images").select("post_id, storage_path, width, height, alt, position").in("post_id", ids).order("position"),
                // Só autores de posts COM perfil: anônimos não têm author_id para buscar.
                supabase
                    .from("profiles")
                    .select("id, nickname")
                    .in("id", posts.filter((post) => !post.is_anonymous && post.author_id).map((post) => post.author_id as string)),
                replyIds.length > 0
                    ? supabase.from("public_posts").select("id, slug, title, body, author_nickname, is_anonymous").in("id", replyIds)
                    : Promise.resolve({ data: [] as { id: string | null; slug: string | null; title: string | null; body: string | null; author_nickname: string | null; is_anonymous: boolean | null }[] }),
            ]);
            const nickById = new Map((authors.data ?? []).map((author) => [author.id, author.nickname]));
            const replyById = new Map((replies.data ?? []).map((reply) => [reply.id, reply]));
            return posts.map((post) => {
                const reply = post.reply_to_id ? replyById.get(post.reply_to_id) : undefined;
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
                    replyTo:
                        reply && reply.slug
                            ? {
                                  id: reply.id as string,
                                  slug: reply.slug,
                                  authorLabel: reply.is_anonymous ? "Anônimo" : `@${reply.author_nickname ?? ""}`,
                                  excerpt: (reply.title ?? reply.body ?? "").slice(0, 90),
                              }
                            : null,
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
                    // Um item por comentário (todas as denúncias dele juntas).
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

            // O banco já conferiu que é da equipe (create_leak_post). Os arquivos só o servidor grava.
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
            // Títulos das publicações da própria pessoa (a RLS libera só os posts dela).
            const slugs = [...new Set(rows.map((row) => (row.payload as { slug?: unknown } | null)?.slug).filter((slug): slug is string => typeof slug === "string"))];
            const { data: posts } = slugs.length > 0 ? await supabase.from("posts").select("slug, title, body").in("slug", slugs) : { data: [] };
            const titleBySlug = new Map((posts ?? []).map((post) => [post.slug, post.title ?? post.body.slice(0, 80)]));
            return rows.map((row) => {
                const payload = (row.payload ?? {}) as { slug?: string; reason?: string | null };
                const kind = row.kind === "post_approved" || row.kind === "post_rejected" ? row.kind : "other";
                return {
                    id: row.id,
                    kind,
                    // Link só para publicação aprovada (as outras não são públicas).
                    postSlug: kind === "post_approved" && typeof payload.slug === "string" ? payload.slug : null,
                    postTitle: typeof payload.slug === "string" ? (titleBySlug.get(payload.slug) ?? null) : null,
                    reason: (payload.reason ?? null) as AppNotification["reason"],
                    createdAt: row.created_at,
                    isRead: row.read_at !== null,
                };
            });
        },
        async get(id) {
            if (!UUID.test(id)) {
                return null;
            }
            const supabase = await createSupabaseServerClient();
            // RLS: só o dono lê o aviso e os próprios posts.
            const { data: row } = await supabase.from("notifications").select("id, kind, payload, read_at, created_at").eq("id", id).maybeSingle();
            if (!row) {
                return null;
            }
            const payload = (row.payload ?? {}) as { slug?: string; post_id?: string; reason?: string | null };
            const { data: post } =
                typeof payload.post_id === "string" && UUID.test(payload.post_id)
                    ? await supabase.from("posts").select("title, body, category, submitted_at, slug").eq("id", payload.post_id).maybeSingle()
                    : { data: null };
            const kind = row.kind === "post_approved" || row.kind === "post_rejected" ? row.kind : "other";
            return {
                notification: {
                    id: row.id,
                    kind,
                    postSlug: kind === "post_approved" && typeof payload.slug === "string" ? payload.slug : null,
                    postTitle: post ? (post.title ?? post.body.slice(0, 80)) : null,
                    reason: (payload.reason ?? null) as AppNotification["reason"],
                    createdAt: row.created_at,
                    isRead: row.read_at !== null,
                },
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
            // A RLS só deixa apagar avisos próprios e já lidos.
            const { error } = await supabase.from("notifications").delete().eq("user_id", user.id).not("read_at", "is", null);
            if (error) {
                throw friendlyError(error, "Não foi possível limpar os avisos agora.");
            }
        },
    },
    tracking: {
        /**
         * Consulta pelo código. Usa a service role porque a publicação anônima não tem dono para a RLS conferir;
         * a busca é só pelo HMAC do código e devolve apenas status, motivo e link — nunca dados do post.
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
                // Link só quando o post já está público.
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
            // Busca "contém o texto digitado", com curingas do ILIKE tratados como texto.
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
    fn: "moderate_post" | "undo_moderation" | "resolve_comment_reports",
    args: Record<string, unknown>,
    fallback: string,
) {
    const supabase = await createSupabaseServerClient();
    // O tipo exato dos argumentos é conferido pelo banco; aqui só repassamos.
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
    const tier: BadgeTier = row.tier === "gold" ? "gold" : row.tier === "silver" ? "silver" : "bronze";
    return { id: row.id, name: row.name, description: row.description, tier };
}

function toCalendar(rows: { id: string | null; date: string | null; type: string | null; title: string | null; post_slug: string | null }[] | null): CalendarDate[] {
    return (rows ?? [])
        .filter((row) => row.id && row.date)
        .map((row) => ({
            id: row.id as string,
            // Data sem hora: meio-dia em Brasília, para não "voltar um dia" ao formatar.
            date: `${row.date}T15:00:00.000Z`,
            type: row.type as CalendarDateType,
            title: row.title ?? "",
            postSlug: row.post_slug ?? "",
        }));
}
