import "server-only";
import { cookies } from "next/headers";
import {
    mockAuthors,
    mockBadges,
    mockCalendarDates,
    mockComments,
    mockEmails,
    mockLog,
    mockPosts,
    mockProfiles,
    mockQueue,
    mockReports,
    mockPostReports,
    mockSubmissions,
} from "@/lib/mock/data";
import { dayKey } from "@/lib/calendar";
import { saveMockMedia } from "@/lib/mock/media";
import { isMockLoginAllowed } from "@/lib/supabase/env";
import { CATEGORIES, SUPER_LIKES_PER_DAY } from "@/lib/constants";
import { arrangeFeed, matchesFeedAuthors } from "@/lib/feed";
import type { AppNotification, PublicAuthor, Role, Sanction, SanctionMember, TeamMember, Viewer } from "@/types";
import type { Services } from "./types";

export const MOCK_SESSION_COOKIE = "leaks_mock_session";

const mockNotifications: AppNotification[] = [
    { id: "n-3", kind: "post_like", postSlug: "quarto-jardim-suspenso", postTitle: "Quarto destaque: Jardim Suspenso", reason: null, sanction: null, count: 3, actorNickname: "BiaFofoca", commentId: null, excerpt: null, hasGif: false, mentionSource: null, createdAt: new Date(Date.now() - 600_000).toISOString(), isRead: false },
    { id: "n-1", kind: "post_approved", postSlug: "quarto-jardim-suspenso", postTitle: "Quarto destaque: Jardim Suspenso", reason: null, sanction: null, count: null, actorNickname: null, commentId: null, excerpt: null, hasGif: false, mentionSource: null, createdAt: new Date(Date.now() - 3600_000).toISOString(), isRead: false },
    { id: "n-2", kind: "post_rejected", postSlug: null, postTitle: "Fila gigante na recepção", reason: "off_topic", sanction: null, count: null, actorNickname: null, commentId: null, excerpt: null, hasGif: false, mentionSource: null, createdAt: new Date(Date.now() - 86400_000).toISOString(), isRead: true },
];
let mockReadAll = false;
const mockReadIds = new Set<string>();
const DAY_MS = 24 * 60 * 60 * 1000;

function normalize(text: string): string {
    return text
        .normalize("NFD")
        .replace(/[̀-ͯ]/g, "")
        .toLowerCase();
}

const superLikeStore = globalThis as typeof globalThis & { __leaksSuperLikes?: Map<string, { day: string; postIds: string[] }> };
const superLikes = (superLikeStore.__leaksSuperLikes ??= new Map());

function today(): string {
    return new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo" }).format(new Date());
}

function superLikesUsedToday(userId: string): string[] {
    const entry = superLikes.get(userId);
    return entry && entry.day === today() ? entry.postIds : [];
}

function isTeaserActive(teaserUntil: string | null): boolean {
    return teaserUntil !== null && new Date(teaserUntil).getTime() > Date.now();
}

export const mockServices: Services = {
    faq: {
        async sendFeedback() {},
    },
    posts: {
        async listFeed({ category, search, sort = "recent", authors = [], onlyPolls = false }) {
            const term = search ? normalize(search) : "";
            const filtered = mockPosts
                .filter((post) => !category || post.category === category)
                .filter((post) => !term || normalize(`${post.title ?? ""} ${post.body}`).includes(term))
                .filter((post) => matchesFeedAuthors(post, authors))
                .filter((post) => !onlyPolls || post.poll !== null)
                .sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));

            return arrangeFeed(filtered, sort);
        },
        async countByCategory() {
            const counts = Object.fromEntries(CATEGORIES.map((category) => [category, 0])) as Record<(typeof CATEGORIES)[number], number>;
            for (const post of mockPosts) {
                counts[post.category] += 1;
            }
            return { ...counts, all: mockPosts.length, polls: mockPosts.filter((post) => post.poll !== null).length };
        },
        async getBySlug(slug) {
            return mockPosts.find((post) => post.slug === slug) ?? null;
        },
        async listUpdates(postId) {
            return mockPosts.filter((post) => post.replyTo?.id === postId);
        },
        async listByAuthor(authorId) {
            return mockPosts.filter((post) => post.author?.id === authorId);
        },
        async listMySubmissions() {
            return mockSubmissions;
        },
        async listComments(postId) {
            return mockComments.filter((comment) => comment.postId === postId);
        },
        async superLike(postId, viewer) {
            const used = superLikesUsedToday(viewer.id);
            if (used.includes(postId)) {
                throw new Error("Você já deu uma super curtida nesta publicação hoje.");
            }
            if (used.length >= SUPER_LIKES_PER_DAY) {
                throw new Error(`Suas ${SUPER_LIKES_PER_DAY} super curtidas de hoje acabaram. Amanhã tem mais.`);
            }
            const post = mockPosts.find((item) => item.id === postId);
            if (!post) {
                throw new Error("Publicação não encontrada.");
            }
            post.lastLike = { nickname: viewer.nickname, style: viewer.likeStyle };
            superLikes.set(viewer.id, { day: today(), postIds: [...used, postId] });
            return { remaining: SUPER_LIKES_PER_DAY - used.length - 1 };
        },
    },
    calendar: {
        async listUpcoming() {
            const teaserSlugs = new Set(mockPosts.filter((post) => isTeaserActive(post.teaserUntil)).map((post) => post.slug));
            return mockCalendarDates.filter((date) => !teaserSlugs.has(date.postSlug) && new Date(date.date).getTime() >= Date.now() - DAY_MS);
        },
        async listByMonth(year, month) {
            const prefix = `${year}-${String(month).padStart(2, "0")}-`;
            const teaserSlugs = new Set(mockPosts.filter((post) => isTeaserActive(post.teaserUntil)).map((post) => post.slug));
            return mockCalendarDates
                .filter((date) => dayKey(date.date).startsWith(prefix) && !teaserSlugs.has(date.postSlug))
                .sort((a, b) => a.date.localeCompare(b.date));
        },
    },
    profiles: {
        async suggestMentions(prefix) {
            const term = normalize(prefix.trim().replace(/^@/, ""));
            if (!term) {
                return [];
            }
            return mockProfiles
                .filter((profile) => normalize(profile.nickname).startsWith(term))
                .slice(0, 6)
                .map((profile) => ({ id: profile.id, nickname: profile.nickname, nickColor: profile.nickColor, nickPaint: profile.nickPaint, avatarUrl: profile.avatarUrl, role: profile.role }));
        },
        async getByNickname(nickname) {
            return mockProfiles.find((profile) => normalize(profile.nickname) === normalize(nickname)) ?? null;
        },
        async listAllBadges() {
            return mockBadges;
        },
        async updateNickColor(userId, color, paint) {
            const author = Object.values(mockAuthors).find((item) => item.id === userId);
            const profile = mockProfiles.find((item) => item.id === userId);
            for (const target of [author, profile]) {
                if (target) {
                    target.nickColor = color;
                    target.nickPaint = paint;
                }
            }
        },
        async updateProfileTheme(userId, theme) {
            const profile = mockProfiles.find((item) => item.id === userId);
            if (profile) {
                profile.profileBg = theme.background;
                profile.profilePanelBg = theme.panel;
            }
        },
        async updateBadgeOrder(userId, badgeIds) {
            const profile = mockProfiles.find((item) => item.id === userId);
            if (profile) {
                profile.badges = profile.badges.map((badge) => {
                    const index = badgeIds.indexOf(badge.id);
                    return { ...badge, displayOrder: index === -1 ? null : index + 1 };
                });
            }
        },
        async updateLikeStyle(userId, style) {
            const profile = mockProfiles.find((item) => item.id === userId);
            if (profile) {
                profile.likeStyle = style;
            }
        },
        async updateProfileImage(userId, kind, image) {
            const url = image ? saveMockMedia(image) : null;
            const profile = mockProfiles.find((item) => item.id === userId);
            if (kind === "banner" || kind === "background") {
                if (profile) {
                    if (kind === "banner") {
                        profile.bannerUrl = url;
                    } else {
                        profile.profileBgImageUrl = url;
                    }
                }
                return url;
            }
            const author = Object.values(mockAuthors).find((item) => item.id === userId);
            for (const target of [author, profile]) {
                if (target) {
                    target.avatarUrl = url;
                }
            }
            return url;
        },
    },
    interactions: {
        async togglePostLike() {},
        async toggleRepost() {},
        async votePoll() {},
        async toggleCommentLike() {},
        async addComment() {},
        async reportComment() {},
        async reportPost() {},
        async submitProfilePost({ publishDirectly }) {
            return { slug: "publicacao-mock", isPublished: publishDirectly };
        },
    },
    moderation: {
        async listQueue() {
            return mockQueue;
        },
        async listReports() {
            return mockReports;
        },
        async listPostReports() {
            return mockPostReports;
        },
        async listLog() {
            return mockLog;
        },
        async counts() {
            return { queue: mockQueue.length, reports: mockReports.length + mockPostReports.length, log: 0 };
        },
        async approve() {},
        async reject() {},
        async undo() {},
        async resolveReport() {},
        async dismissPostReports() {},
        async deletePost() {},
        async createLeak(input) {
            return input.title;
        },
    },
    auth: {
        async getViewer(): Promise<Viewer | null> {
            if (!isMockLoginAllowed()) {
                return null;
            }
            const store = await cookies();
            const key = store.get(MOCK_SESSION_COOKIE)?.value;
            const author = key ? Object.values(mockAuthors).find((item) => item.id === key) : undefined;
            if (!author || mockBans.has(author.id)) {
                return null;
            }
            const profile = mockProfiles.find((item) => item.id === author.id);
            return {
                id: author.id,
                nickname: author.nickname,
                email: mockEmails[author.id] ?? `${author.id.replace("u-", "")}@leaks.com`,
                nickColor: author.nickColor,
                nickPaint: author.nickPaint ?? null,
                avatarUrl: author.avatarUrl ?? null,
                rewards: profile?.rewards ?? { solidColor: false, glowColor: false, gradientColor: false, profileBackground: false },
                likeStyle: profile?.likeStyle ?? "default",
                superLikesLeft: Math.max(0, SUPER_LIKES_PER_DAY - superLikesUsedToday(author.id).length),
                role: roleOf(author),
                isOwner: author.id === OWNER_ID,
                suspendedUntil: activeSuspensionOf(author.id),
            };
        },
    },
    notifications: {
        // MOCK: avisos de exemplo para quem está logado; "lido" fica só na memória do servidor.
        async list(limit = 50) {
            return mockNotifications.slice(0, limit).map((item) => ({ ...item, isRead: item.isRead || mockReadAll || mockReadIds.has(item.id) }));
        },
        async get(id) {
            const item = mockNotifications.find((entry) => entry.id === id);
            if (!item) {
                return null;
            }
            const post = mockPosts.find((entry) => entry.title === item.postTitle);
            return {
                notification: { ...item, isRead: item.isRead || mockReadAll || mockReadIds.has(item.id) },
                post: post
                    ? { title: post.title, body: post.body, category: post.category, submittedAt: post.publishedAt }
                    : { title: item.postTitle, body: "Texto enviado (exemplo).", category: "other", submittedAt: item.createdAt },
            };
        },
        async unreadCount() {
            return mockReadAll ? 0 : mockNotifications.filter((item) => !item.isRead && !mockReadIds.has(item.id)).length;
        },
        async markAllRead() {
            mockReadAll = true;
        },
        async markRead(id) {
            mockReadIds.add(id);
        },
        async clearRead() {
            for (let i = mockNotifications.length - 1; i >= 0; i--) {
                const item = mockNotifications[i];
                if (item.isRead || mockReadAll || mockReadIds.has(item.id)) {
                    mockNotifications.splice(i, 1);
                }
            }
        },
    },
    tracking: {
        async getStatus(code) {
            const normalized = code.trim().toUpperCase();
            if (normalized === "HL-7Q2K") {
                return { code: normalized, status: "approved", postSlug: "treta-no-quarto-da-piscina" };
            }
            if (normalized === "HL-R3J8") {
                return { code: normalized, status: "rejected", reason: "personal_data" };
            }
            if (/^HL-[A-Z0-9]{4}$/.test(normalized)) {
                return { code: normalized, status: "pending" };
            }
            return { code: normalized, status: "not_found" };
        },
    },
    team: {
        // MOCK: a troca de acesso fica só na memória do servidor (some ao reiniciar).
        async listStaff() {
            return Object.values(mockAuthors)
                .filter((author) => author.id === OWNER_ID || roleOf(author) !== "member")
                .map(toTeamMember)
                .sort((a, b) => Number(b.isOwner) - Number(a.isOwner) || a.nickname.localeCompare(b.nickname));
        },
        async search(query) {
            const term = query.trim().replace(/^@/, "").toLowerCase();
            if (term.length < 2) {
                return [];
            }
            return Object.values(mockAuthors)
                .filter((author) => roleOf(author) === "member" && author.nickname.toLowerCase().includes(term))
                .slice(0, 10)
                .map(toTeamMember);
        },
        async setRole(profileId, role) {
            const viewer = await mockServices.auth.getViewer();
            if (!viewer?.isOwner) {
                throw new Error("Só a conta oficial Leaks pode mudar o acesso da equipe.");
            }
            if (profileId === OWNER_ID) {
                throw new Error("O acesso da conta oficial não pode ser alterado.");
            }
            mockRoleOverrides.set(profileId, role);
        },
    },
    account: {
        async nicknameChangesLeft() {
            return 1;
        },
        async changeEmail() {},
        async changeNickname(_userId, nickname) {
            if (Object.values(mockAuthors).some((author) => author.nickname.toLowerCase() === nickname.toLowerCase())) {
                throw new Error("Esse apelido já está em uso. Escolha outro.");
            }
        },
        async changePassword() {},
        async exportData(userId) {
            return {
                geradoEm: new Date().toISOString(),
                aviso: "Modo de exemplo: dados fictícios.",
                perfil: Object.values(mockAuthors).find((author) => author.id === userId) ?? null,
                publicacoes: mockPosts.filter((post) => post.author?.id === userId),
            };
        },
        async deleteAccount() {
            const store = await cookies();
            store.delete(MOCK_SESSION_COOKIE);
        },
        async requestPasswordReset() {},
        async resetPassword() {},
    },
    sanctions: {
        async searchMembers(query) {
            const term = normalize(query.trim().replace(/^@/, ""));
            if (term.length < 2) {
                return [];
            }
            return Object.values(mockAuthors)
                .filter((author) => normalize(author.nickname).includes(term))
                .slice(0, 10)
                .map(toSanctionMember);
        },
        async getMember(profileId) {
            const author = Object.values(mockAuthors).find((item) => item.id === profileId);
            return author ? toSanctionMember(author) : null;
        },
        async listForMember(profileId) {
            return mockSanctions.filter((item) => item.userId === profileId);
        },
        async listRecent() {
            return mockSanctions.slice(0, 30);
        },
        async apply(input) {
            const viewer = await mockServices.auth.getViewer();
            if (!viewer || (viewer.role !== "editor" && viewer.role !== "admin")) {
                throw new Error("Só a equipe pode aplicar punições.");
            }
            const target = Object.values(mockAuthors).find((item) => item.id === input.userId);
            if (!target) {
                throw new Error("Conta não encontrada.");
            }
            if (roleOf(target) !== "member" || target.id === OWNER_ID) {
                throw new Error("Não dá para punir alguém da equipe. Retire o acesso ao painel antes.");
            }
            if (mockBans.has(target.id)) {
                throw new Error("Esta conta já está banida.");
            }
            const isAdmin = viewer.role === "admin";
            if (input.type === "ban" && !isAdmin) {
                throw new Error("Só admin pode banir.");
            }
            if (input.type === "suspension" && input.days === 7 && !isAdmin) {
                throw new Error("Só admin aplica suspensão de 7 dias.");
            }
            const now = Date.now();
            const current = activeSuspensionOf(target.id);
            const until =
                input.type === "suspension"
                    ? new Date(Math.max(current ? new Date(current).getTime() : now, now) + (input.days ?? 3) * DAY_MS).toISOString()
                    : input.type === "warning"
                      ? new Date(now + 90 * DAY_MS).toISOString()
                      : null;
            mockSanctions.unshift({
                id: `s-${now}`,
                userId: target.id,
                nickname: target.nickname,
                type: input.type,
                reason: input.reason,
                details: input.details,
                issuedBy: viewer.nickname,
                createdAt: new Date(now).toISOString(),
                expiresAt: until,
                revokedAt: null,
            });
            if (input.type === "ban") {
                mockBans.add(target.id);
            }
        },
        async revoke(sanctionId) {
            const viewer = await mockServices.auth.getViewer();
            if (viewer?.role !== "admin") {
                throw new Error("Só admin pode desfazer punições.");
            }
            const item = mockSanctions.find((entry) => entry.id === sanctionId);
            if (!item || item.revokedAt) {
                throw new Error("Esta punição já foi desfeita.");
            }
            item.revokedAt = new Date().toISOString();
            if (item.type === "ban") {
                mockBans.delete(item.userId);
            }
        },
    },
};

const OWNER_ID = "u-leaks";
const mockRoleOverrides = new Map<string, Role>();

function roleOf(author: PublicAuthor): Role {
    return mockRoleOverrides.get(author.id) ?? author.role;
}

function toTeamMember(author: PublicAuthor): TeamMember {
    return {
        id: author.id,
        nickname: author.nickname,
        nickColor: author.nickColor,
        nickPaint: author.nickPaint ?? null,
        avatarUrl: author.avatarUrl ?? null,
        role: roleOf(author),
        isOwner: author.id === OWNER_ID,
    };
}

const sanctionStore = globalThis as typeof globalThis & { __leaksSanctions?: Sanction[]; __leaksBans?: Set<string> };
const mockSanctions = (sanctionStore.__leaksSanctions ??= []);
const mockBans = (sanctionStore.__leaksBans ??= new Set());

/** Fim da suspensão em andamento da conta no modo de exemplo (null se não está suspensa). */
function activeSuspensionOf(userId: string): string | null {
    const now = Date.now();
    const ends = mockSanctions
        .filter((item) => item.userId === userId && item.type === "suspension" && !item.revokedAt && item.expiresAt && new Date(item.expiresAt).getTime() > now)
        .map((item) => item.expiresAt as string)
        .sort();
    return ends.at(-1) ?? null;
}

function toSanctionMember(author: PublicAuthor): SanctionMember {
    return {
        ...toTeamMember(author),
        suspendedUntil: activeSuspensionOf(author.id),
        bannedAt: mockBans.has(author.id) ? new Date().toISOString() : null,
    };
}
