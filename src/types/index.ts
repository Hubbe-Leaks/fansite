// Tipos de domínio do Leaks. Espelham o schema em supabase/migrations/0001_init.sql.

export type Role = "member" | "editor" | "admin";

export type PostCategory = "event" | "controversy" | "bug" | "rare" | "featured_room" | "other";

export type PostStatus = "new" | "in_review" | "approved" | "rejected" | "scheduled";

export type PublishMode = "profile" | "anonymous";

export type RejectionReason = "personal_data" | "offense" | "spam" | "off_topic" | "illegible_image";

export type BadgeTier = "bronze" | "silver" | "gold";

export type CalendarDateType = "rare" | "launch" | "event" | "meeting";

/**
 * Três níveis de nick colorido (as cores escolhidas ficam em NickPaint):
 * 1. "custom"   = cor sólida ("Cor do nick livre");
 * 2. "glow"     = cor sólida com brilho na mesma cor ("Nick brilhante");
 * 3. "gradient" = duas cores em degradê, com brilho ("Nick gradiente", recompensa máxima).
 */
export type NickColor = "default" | "blue" | "mint" | "special" | "staff" | "custom" | "glow" | "gradient";

/** Cores escolhidas (hex #RRGGBB). `to` só existe no gradiente. */
export interface NickPaint {
    from: string;
    to: string | null;
}

/** Recompensas de cor desbloqueadas pela conta. */
export interface NickRewards {
    solidColor: boolean;
    glowColor: boolean;
    gradientColor: boolean;
}

export type LikeStyle = "default" | "blue_heart" | "leak_magnifier" | "animated" | "founder";

/** Autor público. Publicações anônimas têm `author: null` — o dado não existe. */
export interface PublicAuthor {
    id: string;
    nickname: string;
    nickColor: NickColor;
    nickPaint?: NickPaint | null;
    /** Foto de perfil (WebP quadrado). Sem foto, o avatar mostra a inicial. */
    avatarUrl?: string | null;
    role: Role;
    isDeleted?: boolean;
}

export interface PostImage {
    id: string;
    url: string;
    width: number;
    height: number;
    alt: string;
}

export interface QuotedPostSummary {
    id: string;
    slug: string;
    authorLabel: string;
    excerpt: string;
}

export interface Post {
    id: string;
    slug: string;
    title: string | null;
    body: string;
    category: PostCategory;
    images: PostImage[];
    author: PublicAuthor | null;
    isLeak: boolean;
    isPinned: boolean;
    /** Anônimas exibem o horário da aprovação, nunca o do envio. */
    publishedAt: string;
    teaserUntil: string | null;
    replyTo: QuotedPostSummary | null;
    updateCount: number;
    likeCount: number;
    commentCount: number;
    lastLike: { nickname: string; style: LikeStyle } | null;
    viewerHasLiked: boolean;
}

export interface Comment {
    id: string;
    postId: string;
    parentId: string | null;
    author: PublicAuthor;
    body: string;
    createdAt: string;
    likeCount: number;
    viewerHasLiked: boolean;
    isHidden: boolean;
    replies: Comment[];
}

export interface Badge {
    id: string;
    name: string;
    description: string;
    tier: BadgeTier;
}

export interface Profile {
    id: string;
    nickname: string;
    nickColor: NickColor;
    nickPaint: NickPaint | null;
    rewards: NickRewards;
    /** Foto e banner são livres para qualquer conta (não dependem de insígnia). */
    avatarUrl: string | null;
    bannerUrl: string | null;
    likeStyle: LikeStyle;
    role: Role;
    joinedAt: string;
    commentCount: number;
    likeCount: number;
    badges: Badge[];
    hubbe: { nickname: string; motto: string; isVerified: boolean } | null;
    isSuspended: boolean;
}

export interface Viewer {
    id: string;
    nickname: string;
    email: string;
    nickColor: NickColor;
    nickPaint: NickPaint | null;
    avatarUrl: string | null;
    rewards: NickRewards;
    /** Estilo usado nas super curtidas ("default" = sem super curtida). */
    likeStyle: LikeStyle;
    /** Super curtidas que ainda restam hoje (limite diário). */
    superLikesLeft: number;
    role: Role;
    /** Conta oficial Leaks: a única que concede acesso à equipe e publica posts LEAK. */
    isOwner: boolean;
}

/** Pessoa da equipe (ou candidata) na tela Equipe do painel. */
export interface TeamMember {
    id: string;
    nickname: string;
    nickColor: NickColor;
    nickPaint: NickPaint | null;
    avatarUrl: string | null;
    role: Role;
    isOwner: boolean;
}

/** Imagens do perfil que a pessoa pode trocar. */
export type ProfileImageKind = "avatar" | "banner";

export interface CalendarDate {
    id: string;
    date: string;
    type: CalendarDateType;
    title: string;
    postSlug: string;
}

export interface QueueItem {
    id: string;
    title: string | null;
    body: string;
    category: PostCategory;
    images: PostImage[];
    /** Apelido ou null (Anônimo). A fila nunca sabe quem enviou um anônimo. */
    authorNickname: string | null;
    status: PostStatus;
    submittedAt: string;
    replyTo: QuotedPostSummary | null;
}

export interface CommentReport {
    id: string;
    commentId: string;
    commentBody: string;
    commentAuthor: string;
    postSlug: string;
    reportCount: number;
    isHidden: boolean;
}

export interface ModerationLogEntry {
    id: string;
    actorNickname: string;
    action:
        | "approved"
        | "approved_with_edits"
        | "rejected"
        | "reopened"
        | "deleted"
        | "restored"
        | "warned"
        | "suspended"
        | "banned"
        | "scheduled"
        | "access_granted"
        | "access_revoked";
    targetLabel: string;
    createdAt: string;
}

export interface NewPostInput {
    body: string;
    title?: string;
    category: PostCategory;
    images: File[];
    mode: PublishMode;
    replyToId?: string;
}

export interface SubmitResult {
    ok: boolean;
    /** Código de acompanhamento (só para anônimas), ex.: HL-7Q2K. */
    trackingCode?: string;
    error?: string;
}

/** Aviso para a pessoa (ex.: "sua publicação foi aprovada"). */
export interface AppNotification {
    id: string;
    kind: "post_approved" | "post_rejected" | "other";
    postSlug: string | null;
    /** Título (ou começo do texto) da publicação do aviso. */
    postTitle: string | null;
    reason: RejectionReason | null;
    createdAt: string;
    isRead: boolean;
}

/** Aviso aberto em detalhe, com a publicação a que ele se refere (só a própria pessoa vê). */
export interface NotificationDetail {
    notification: AppNotification;
    post: { title: string | null; body: string; category: PostCategory; submittedAt: string } | null;
}

export interface TrackingStatus {
    code: string;
    status: "pending" | "approved" | "rejected" | "not_found";
    reason?: RejectionReason;
    postSlug?: string;
}
