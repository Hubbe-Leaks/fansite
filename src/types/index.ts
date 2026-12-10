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

/** Recompensas desbloqueadas pela conta. */
export interface NickRewards {
    solidColor: boolean;
    glowColor: boolean;
    gradientColor: boolean;
    /** Recompensa suprema (coleção completa de insígnias): cor de fundo da página de perfil. */
    profileBackground: boolean;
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

export interface PostPoll {
    options: { id: string; label: string; votes: number }[];
    totalVotes: number;
    /** Opção em que a pessoa logada votou (null = ainda não votou). */
    viewerVoteId: string | null;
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
    /** "Repostar com comentário": a publicação citada. */
    quoteOf: QuotedPostSummary | null;
    poll: PostPoll | null;
    updateCount: number;
    repostCount: number;
    viewerHasReposted: boolean;
    /** Quem repostou e trouxe esta publicação para o topo do feed (ou do perfil). null = publicação original. */
    repostedBy: string | null;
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
    /** Cor de fundo da página de perfil (#rrggbb), recompensa suprema. null = fundo padrão. */
    profileBg: string | null;
    /** Cor dos blocos (cards) do perfil, recompensa suprema. null = padrão do tema. */
    profilePanelBg: string | null;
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

/** Publicação da própria pessoa que ainda não está no feed (só ela vê, no perfil). */
export interface MySubmission {
    id: string;
    excerpt: string;
    /** "new" = na fila; "in_review" = alguém da equipe está revisando; "rejected" = reprovada. */
    status: "new" | "in_review" | "rejected";
    submittedAt: string;
    rejectionReason: RejectionReason | null;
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
    quoteOf: QuotedPostSummary | null;
    /** Opções da enquete (vazio = sem enquete). A equipe revisa o texto delas também. */
    pollOptions: string[];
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

/** Publicação denunciada (um item por publicação, com todas as denúncias pendentes dela). */
export interface PostReport {
    postId: string;
    postSlug: string;
    /** Título ou começo do texto. */
    postExcerpt: string;
    /** Apelido do autor; null = anônimo. */
    postAuthor: string | null;
    reportCount: number;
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
        | "access_revoked"
        | "post_deleted"
        | "post_reports_dismissed";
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
