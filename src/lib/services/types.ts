// Contratos da camada de dados. O front-end só conhece estas interfaces;
// para integrar o Supabase, basta criar outra implementação (veja docs/backend.md).
import type {
    AppNotification,
    NotificationDetail,
    Badge,
    CalendarDate,
    CalendarDateType,
    LikeStyle,
    Comment,
    CommentReport,
    ModerationLogEntry,
    NickColor,
    NickPaint,
    Post,
    PostCategory,
    PostReport,
    MySubmission,
    Profile,
    ProfileImageKind,
    QueueItem,
    RejectionReason,
    TeamMember,
    TrackingStatus,
    Viewer,
    Role,
} from "@/types";
import type { ProcessedImage } from "@/lib/images";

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
    /** Publicações da pessoa logada que ainda não estão no feed: na fila, em revisão ou reprovadas. */
    listMySubmissions(): Promise<MySubmission[]>;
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
    /** Tema do perfil (recompensa suprema): fundo da página e cor dos blocos (#rrggbb ou null = padrão). Conferido no banco. */
    updateProfileTheme(userId: string, theme: { background: string | null; panel: string | null }): Promise<void>;
    /**
     * Grava a foto ou o banner já processados (WebP, sem EXIF) e devolve a URL pública.
     * `null` remove a imagem. No Supabase: bucket `profile-media` (veja docs/backend.md).
     */
    updateProfileImage(userId: string, kind: ProfileImageKind, image: Buffer | null): Promise<string | null>;
}

/** Dados de um post LEAK criado pela equipe. Datas em ISO; vazias = publicar agora / sem teaser / sem calendário. */
export interface LeakInput {
    title: string;
    body: string;
    category: PostCategory;
    publishAt: string | null;
    teaserUntil: string | null;
    calendar: { date: string; type: CalendarDateType; title: string } | null;
    /** Imagens já processadas; cada uma com a versão desfocada usada durante o teaser. */
    images: { original: ProcessedImage; blurred: Buffer }[];
}

/** Painel da equipe. No Supabase, cada ação é uma função do banco que confere o papel e grava o registro. */
export interface ModerationService {
    listQueue(): Promise<QueueItem[]>;
    listReports(): Promise<CommentReport[]>;
    listPostReports(): Promise<PostReport[]>;
    listLog(): Promise<ModerationLogEntry[]>;
    approve(postId: string, editedBody: string | null): Promise<void>;
    reject(postId: string, reason: RejectionReason): Promise<void>;
    /** Devolve à fila uma decisão recente (até 10 minutos) da mesma pessoa. */
    undo(postId: string): Promise<void>;
    /** `remove` = apagar o comentário; senão, restaurar. */
    resolveReport(commentId: string, remove: boolean): Promise<void>;
    /** Mantém a publicação e arquiva as denúncias pendentes dela. */
    dismissPostReports(postId: string): Promise<void>;
    /** Apaga a publicação de vez (só admin; o banco confere e registra no log). */
    deletePost(postId: string): Promise<void>;
    /** Cria o post LEAK e devolve o slug. */
    createLeak(input: LeakInput): Promise<string>;
}

export interface AuthService {
    getViewer(): Promise<Viewer | null>;
}

export interface TrackingService {
    getStatus(code: string): Promise<TrackingStatus>;
}

/** Ações de quem está logado. O usuário vem SEMPRE da sessão verificada, nunca de um parâmetro. */
export interface InteractionService {
    togglePostLike(postId: string, liked: boolean): Promise<void>;
    toggleCommentLike(commentId: string, liked: boolean): Promise<void>;
    addComment(postId: string, body: string, parentId: string | null): Promise<void>;
    reportComment(commentId: string): Promise<void>;
    reportPost(postId: string): Promise<void>;
    /**
     * Publicação com perfil: entra como "nova" e só aparece depois da aprovação da equipe.
     * As imagens chegam já processadas (WebP, sem EXIF) por toSafeWebp.
     */
    submitProfilePost(input: {
        body: string;
        category: PostCategory;
        /** Atualização: marca uma novidade/correção da publicação. */
        replyToId: string | null;
        /** "Repostar com comentário": cita a publicação. */
        quoteOfId: string | null;
        /** Opções da enquete já validadas (vazio = sem enquete). */
        pollOptions: string[];
        images: ProcessedImage[];
    }): Promise<void>;
    /** Vota numa opção (troca o voto se já votou) ou tira o voto (optionId null). */
    votePoll(postId: string, optionId: string | null): Promise<void>;
    /** Repostar (true) ou desfazer o repost (false). Não cria publicação nova. */
    toggleRepost(postId: string, reposted: boolean): Promise<void>;
}

/** Avisos da própria pessoa logada (a RLS só libera os dela). */
export interface NotificationService {
    list(limit?: number): Promise<AppNotification[]>;
    /** Um aviso da própria pessoa, com a publicação (null se não existir ou não for dela). */
    get(id: string): Promise<NotificationDetail | null>;
    unreadCount(): Promise<number>;
    markAllRead(): Promise<void>;
    markRead(id: string): Promise<void>;
    /** Apaga os avisos já lidos da própria pessoa. */
    clearRead(): Promise<void>;
}

/** Tela Equipe: só a conta oficial altera; o banco confere de novo (set_member_role). */
export interface TeamService {
    /** Conta oficial, admins e editores. */
    listStaff(): Promise<TeamMember[]>;
    /** Busca membros comuns pelo apelido (até 10). */
    search(query: string): Promise<TeamMember[]>;
    /** "admin" concede acesso ao painel; "member" retira. */
    setRole(profileId: string, role: Role): Promise<void>;
}

export interface Services {
    posts: PostService;
    interactions: InteractionService;
    calendar: CalendarService;
    profiles: ProfileService;
    moderation: ModerationService;
    auth: AuthService;
    tracking: TrackingService;
    notifications: NotificationService;
    team: TeamService;
}
