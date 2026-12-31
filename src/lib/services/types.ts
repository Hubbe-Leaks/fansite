import type {
    Sanction,
    SanctionInput,
    SanctionMember,
    AppNotification,
    PublicAuthor,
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
    PanelCounts,
    MySubmission,
    Profile,
    ProfileImageKind,
    QueueItem,
    RejectionReason,
    TeamMember,
    TrackingStatus,
    Viewer,
    Role,
    CommentGif,
} from "@/types";
import type { FeedAuthor, FeedSort } from "@/lib/feed";
import type { ProcessedImage } from "@/lib/images";

export interface FeedQuery {
    category?: PostCategory;
    search?: string;
    sort?: FeedSort;
    /** Vazio = todos os autores. */
    authors?: FeedAuthor[];
    /** Só publicações com enquete. */
    onlyPolls?: boolean;
}

export interface FeedResult {
    pinned: Post[];
    posts: Post[];
}

export interface PostService {
    listFeed(query: FeedQuery): Promise<FeedResult>;
    /** Quantas publicações há no feed em cada categoria, no total ("all") e com enquete ("polls"). */
    countByCategory(): Promise<Record<PostCategory | "all" | "polls", number>>;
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
    /** Contas cujo apelido começa com o texto digitado depois do @ (até 6), para o autocomplete da marcação. */
    suggestMentions(prefix: string): Promise<PublicAuthor[]>;
    listAllBadges(): Promise<Badge[]>;
    /** Grava a cor do nick. A checagem de recompensa desbloqueada também acontece no banco. */
    updateNickColor(userId: string, color: NickColor, paint: NickPaint | null): Promise<void>;
    /** Grava a curtida personalizada. A checagem de recompensa também acontece no banco. */
    updateLikeStyle(userId: string, style: LikeStyle): Promise<void>;
    /** Tema do perfil (recompensa suprema): fundo da página e cor dos blocos (#rrggbb ou null = padrão). Conferido no banco. */
    updateProfileTheme(userId: string, theme: { background: string | null; panel: string | null }): Promise<void>;
    /** Salva a ordem dos emblemas no perfil (ids na ordem desejada). */
    updateBadgeOrder(userId: string, badgeIds: string[]): Promise<void>;
    /**
     * Grava a foto ou o banner já processados (WebP, sem EXIF) e devolve a URL pública.
     * `null` remove a imagem. No Supabase: bucket `profile-media` (veja docs/backend.md).
     */
    updateProfileImage(userId: string, kind: ProfileImageKind, image: Buffer | null): Promise<string | null>;
}

export interface LeakInput {
    title: string;
    body: string;
    category: PostCategory;
    publishAt: string | null;
    teaserUntil: string | null;
    calendar: { date: string; type: CalendarDateType; title: string } | null;
    images: { original: ProcessedImage; blurred: Buffer }[];
}

export interface ModerationService {
    listQueue(): Promise<QueueItem[]>;
    listReports(): Promise<CommentReport[]>;
    listPostReports(): Promise<PostReport[]>;
    listLog(): Promise<ModerationLogEntry[]>;
    /** Pendências do painel: fila, denúncias abertas e ações de outras pessoas da equipe depois de `logSince`. */
    counts(viewerId: string, logSince: string): Promise<PanelCounts>;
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

export interface InteractionService {
    togglePostLike(postId: string, liked: boolean): Promise<void>;
    toggleCommentLike(commentId: string, liked: boolean): Promise<void>;
    addComment(postId: string, body: string, parentId: string | null, gif?: CommentGif | null): Promise<void>;
    reportComment(commentId: string): Promise<void>;
    reportPost(postId: string): Promise<void>;
    submitProfilePost(input: {
        body: string;
        category: PostCategory;
        replyToId: string | null;
        quoteOfId: string | null;
        pollOptions: string[];
        images: ProcessedImage[];
        publishDirectly: boolean;
    }): Promise<{ slug: string; isPublished: boolean }>;
    /** Vota numa opção (troca o voto se já votou) ou tira o voto (optionId null). */
    votePoll(postId: string, optionId: string | null): Promise<void>;
    /** Repostar (true) ou desfazer o repost (false). Não cria publicação nova. */
    toggleRepost(postId: string, reposted: boolean): Promise<void>;
}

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

export interface AccountService {
    /** Trocas de apelido que a pessoa ainda tem. */
    nicknameChangesLeft(userId: string): Promise<number>;
    /** Confere a senha atual e pede a troca; o Supabase manda o link de confirmação para o e-mail novo (e o atual). */
    changeEmail(currentEmail: string, password: string, newEmail: string): Promise<void>;
    /** Troca o apelido (o banco desconta uma troca e recusa apelido em uso). */
    changeNickname(userId: string, nickname: string): Promise<void>;
    /** Confere a senha atual e grava a nova. */
    changePassword(currentEmail: string, currentPassword: string, newPassword: string): Promise<void>;
    /** Cópia dos dados da conta (LGPD), pronta para virar um arquivo JSON. */
    exportData(userId: string): Promise<Record<string, unknown>>;
    /** Confere a senha e apaga a conta de vez; publicações e comentários ficam como "Conta excluída". */
    deleteAccount(userId: string, email: string, password: string): Promise<void>;
    /** Envia o e-mail de redefinição de senha (não revela se o e-mail existe). */
    requestPasswordReset(email: string): Promise<void>;
    /** Grava a nova senha na sessão aberta pelo link de redefinição. */
    resetPassword(newPassword: string): Promise<void>;
}

export interface SanctionService {
    /** Busca contas de membros pelo apelido (inclui suspensas e banidas), até 10. */
    searchMembers(query: string): Promise<SanctionMember[]>;
    getMember(profileId: string): Promise<SanctionMember | null>;
    /** Histórico de punições da conta, da mais nova para a mais antiga. */
    listForMember(profileId: string): Promise<Sanction[]>;
    /** Últimas punições aplicadas no site. */
    listRecent(): Promise<Sanction[]>;
    /** Aplica a punição (o banco confere permissões, avisa a pessoa e registra no log). */
    apply(input: SanctionInput): Promise<void>;
    /** Desfaz uma punição (só admin). */
    revoke(sanctionId: string): Promise<void>;
}

export interface TeamService {
    /** Conta oficial, admins e editores. */
    listStaff(): Promise<TeamMember[]>;
    /** Busca membros comuns pelo apelido (até 10). */
    search(query: string): Promise<TeamMember[]>;
    /** "admin" concede acesso ao painel; "member" retira. */
    setRole(profileId: string, role: Role): Promise<void>;
}

export interface FaqService {
    /** Guarda se a resposta ajudou (um voto por pessoa e pergunta; votar de novo troca o voto). */
    sendFeedback(faqId: string, helpful: boolean, voterKey: string): Promise<void>;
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
    sanctions: SanctionService;
    account: AccountService;
    faq: FaqService;
}
