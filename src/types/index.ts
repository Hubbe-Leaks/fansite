export type Role = "member" | "editor" | "admin";

export type PostCategory = "event" | "controversy" | "bug" | "rare" | "featured_room" | "other";

export type PostStatus = "new" | "in_review" | "approved" | "rejected" | "scheduled";

export type PublishMode = "profile" | "anonymous";

export type RejectionReason = "personal_data" | "offense" | "spam" | "off_topic" | "illegible_image";

export type BadgeTier = "bronze" | "silver" | "gold" | "rare";

export type CalendarDateType = "rare" | "launch" | "event" | "meeting";

export type NickColor = "default" | "blue" | "mint" | "special" | "staff" | "custom" | "glow" | "gradient";

export interface NickPaint {
    from: string;
    to: string | null;
}

export interface NickRewards {
    solidColor: boolean;
    glowColor: boolean;
    gradientColor: boolean;
    profileBackground: boolean;
}

export type LikeStyle = "default" | "blue_heart" | "leak_magnifier" | "animated" | "founder";

export interface PublicAuthor {
    id: string;
    nickname: string;
    nickColor: NickColor;
    nickPaint?: NickPaint | null;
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
    publishedAt: string;
    teaserUntil: string | null;
    replyTo: QuotedPostSummary | null;
    quoteOf: QuotedPostSummary | null;
    poll: PostPoll | null;
    updateCount: number;
    repostCount: number;
    viewerHasReposted: boolean;
    repostedBy: string | null;
    likeCount: number;
    commentCount: number;
    lastLike: { nickname: string; style: LikeStyle } | null;
    viewerHasLiked: boolean;
}

/** GIF anexado a um comentário: o arquivo animado e a imagem parada (para pausar), ambos da CDN do KLIPY. */
export interface CommentGif {
    slug: string;
    url: string;
    stillUrl: string;
    width: number;
    height: number;
    title: string;
}

/** Item da busca de GIFs: miniatura para a grade, GIF para o comentário e imagem parada. */
export interface GifResult {
    slug: string;
    title: string;
    preview: { url: string; width: number; height: number };
    media: { url: string; width: number; height: number };
    stillUrl: string;
}

export interface Comment {
    id: string;
    postId: string;
    parentId: string | null;
    author: PublicAuthor;
    body: string;
    gif?: CommentGif | null;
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
    /** Posição escolhida pela dona do perfil (1 = primeiro); null = ordem padrão por nível. */
    displayOrder?: number | null;
}

export interface Profile {
    id: string;
    nickname: string;
    nickColor: NickColor;
    nickPaint: NickPaint | null;
    rewards: NickRewards;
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
    profileBg: string | null;
    profilePanelBg: string | null;
    /** Recompensa suprema: imagem de fundo da página do perfil (null = só a cor). */
    profileBgImageUrl: string | null;
}

export interface Viewer {
    id: string;
    nickname: string;
    email: string;
    nickColor: NickColor;
    nickPaint: NickPaint | null;
    avatarUrl: string | null;
    rewards: NickRewards;
    likeStyle: LikeStyle;
    superLikesLeft: number;
    role: Role;
    isOwner: boolean;
    /** Até quando a conta está suspensa (só leitura); null se não está. */
    suspendedUntil: string | null;
}

export interface TeamMember {
    id: string;
    nickname: string;
    nickColor: NickColor;
    nickPaint: NickPaint | null;
    avatarUrl: string | null;
    role: Role;
    isOwner: boolean;
}

export type ProfileImageKind = "avatar" | "banner" | "background";

export interface CalendarDate {
    id: string;
    date: string;
    type: CalendarDateType;
    title: string;
    postSlug: string;
}

export interface MySubmission {
    id: string;
    excerpt: string;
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
    authorNickname: string | null;
    status: PostStatus;
    submittedAt: string;
    replyTo: QuotedPostSummary | null;
    quoteOf: QuotedPostSummary | null;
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

export interface PostReport {
    postId: string;
    postSlug: string;
    postExcerpt: string;
    postAuthor: string | null;
    reportCount: number;
}

export interface PanelCounts {
    queue: number;
    reports: number;
    log: number;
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
        | "noticed"
        | "warned"
        | "suspended"
        | "banned"
        | "sanction_revoked"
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
    trackingCode?: string;
    slug?: string;
    isPublished?: boolean;
    error?: string;
}

export interface AppNotification {
    id: string;
    kind:
        | "post_approved"
        | "post_rejected"
        | "queue_new"
        | "sanction"
        | "sanction_revoked"
        | "post_like"
        | "comment_like"
        | "post_comment"
        | "comment_reply"
        | "repost"
        | "quote"
        | "mention"
        | "other";
    postSlug: string | null;
    /** Avisos sociais: quem fez a ação (null = publicação anônima ou conta excluída). */
    actorNickname: string | null;
    /** Comentário de onde veio o aviso (para abrir a publicação já nele). */
    commentId: string | null;
    /** Trecho do comentário ou da publicação que gerou o aviso. */
    excerpt: string | null;
    hasGif: boolean;
    /** Marcação: se foi numa publicação ou num comentário. */
    mentionSource: "post" | "comment" | null;
    /** Avisos da fila: quantas publicações novas chegaram desde a última vez que a pessoa leu. */
    count: number | null;
    postTitle: string | null;
    reason: RejectionReason | null;
    /** Avisos de punição: tipo, motivo, detalhe e até quando vale. */
    sanction: { type: SanctionType; reason: SanctionReason | null; details: string; until: string | null } | null;
    createdAt: string;
    isRead: boolean;
}

export type SanctionType = "notice" | "warning" | "suspension" | "ban";
export type SanctionReason = "personal_data" | "offense" | "scam" | "spam" | "inappropriate" | "exploit" | "farm" | "other";

export interface Sanction {
    id: string;
    userId: string;
    /** Apelido de quem recebeu (usado na lista de punições recentes). */
    nickname: string;
    type: SanctionType;
    reason: SanctionReason;
    details: string;
    issuedBy: string;
    createdAt: string;
    /** Advertência: quando deixa de contar; suspensão: quando acaba. */
    expiresAt: string | null;
    revokedAt: string | null;
}

export interface SanctionMember {
    id: string;
    nickname: string;
    nickColor: NickColor;
    nickPaint: NickPaint | null;
    avatarUrl: string | null;
    role: Role;
    isOwner: boolean;
    suspendedUntil: string | null;
    bannedAt: string | null;
}

export interface SanctionInput {
    userId: string;
    type: SanctionType;
    reason: SanctionReason;
    details: string;
    /** Só para suspensão: 3 ou 7. */
    days: number | null;
}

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
