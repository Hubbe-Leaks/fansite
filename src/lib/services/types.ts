// Contratos da camada de dados. O front-end só conhece estas interfaces;
// para integrar o Supabase, basta criar outra implementação (veja docs/backend.md).
import type {
    Badge,
    CalendarDate,
    LikeStyle,
    Comment,
    CommentReport,
    ModerationLogEntry,
    NickColor,
    NickPaint,
    Post,
    PostCategory,
    Profile,
    ProfileImageKind,
    QueueItem,
    TrackingStatus,
    Viewer,
} from "@/types";

export interface FeedQuery {
    category?: PostCategory;
    search?: string;
}

export interface FeedResult {
    pinned: Post[];
    posts: Post[];
}

export interface PostService {
    listFeed(query: FeedQuery): Promise<FeedResult>;
    getBySlug(slug: string): Promise<Post | null>;
    /** Publicações que marcam esta ("Ver atualização"). */
    listUpdates(postId: string): Promise<Post[]>;
    listByAuthor(authorId: string): Promise<Post[]>;
    listComments(postId: string): Promise<Comment[]>;
    /**
     * Super curtida: curte (se ainda não curtiu), vira a "última curtida" com o estilo da pessoa
     * e gasta 1 das super curtidas do dia. Devolve quantas restam. Recusa sem saldo ou repetida.
     */
    superLike(postId: string, viewer: Viewer): Promise<{ remaining: number }>;
}

export interface CalendarService {
    listUpcoming(): Promise<CalendarDate[]>;
    /** Datas de um mês (month de 1 a 12), já sem as de posts em teaser. */
    listByMonth(year: number, month: number): Promise<CalendarDate[]>;
}

export interface ProfileService {
    getByNickname(nickname: string): Promise<Profile | null>;
    listAllBadges(): Promise<Badge[]>;
    /** Grava a cor do nick. A checagem de recompensa desbloqueada também acontece no banco. */
    updateNickColor(userId: string, color: NickColor, paint: NickPaint | null): Promise<void>;
    /** Grava a curtida personalizada. A checagem de recompensa também acontece no banco. */
    updateLikeStyle(userId: string, style: LikeStyle): Promise<void>;
    /**
     * Grava a foto ou o banner já processados (WebP, sem EXIF) e devolve a URL pública.
     * `null` remove a imagem. No Supabase: bucket `profile-media` (veja docs/backend.md).
     */
    updateProfileImage(userId: string, kind: ProfileImageKind, image: Buffer | null): Promise<string | null>;
}

export interface ModerationService {
    listQueue(): Promise<QueueItem[]>;
    listReports(): Promise<CommentReport[]>;
    listLog(): Promise<ModerationLogEntry[]>;
}

export interface AuthService {
    getViewer(): Promise<Viewer | null>;
}

export interface TrackingService {
    getStatus(code: string): Promise<TrackingStatus>;
}

export interface Services {
    posts: PostService;
    calendar: CalendarService;
    profiles: ProfileService;
    moderation: ModerationService;
    auth: AuthService;
    tracking: TrackingService;
}
