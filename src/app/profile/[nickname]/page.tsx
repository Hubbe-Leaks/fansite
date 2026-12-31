import { InfoTip } from "@/components/InfoTip/InfoTip";
import { profileThemeStyle } from "@/lib/profileTheme";
import { ProfileBackgroundPicker } from "@/components/ProfileBackgroundPicker/ProfileBackgroundPicker";
import { SUPER_LIKES_ENABLED } from "@/lib/constants";
import { EditableImage } from "@/components/EditableImage/EditableImage";
import { InlineEditor } from "@/components/InlineEditor/InlineEditor";
import { LikeStylePicker } from "@/components/LikeStylePicker/LikeStylePicker";
import { NickColorPicker } from "@/components/NickColorPicker/NickColorPicker";
import { MySubmissions } from "@/components/MySubmissions/MySubmissions";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Avatar } from "@/components/Avatar/Avatar";
import { BadgeShowcase } from "@/components/BadgeShowcase/BadgeShowcase";
import { Icon } from "@/components/Icon/Icon";
import { JsonLd } from "@/components/JsonLd/JsonLd";
import { NickName } from "@/components/NickName/NickName";
import { PostCard } from "@/components/PostCard/PostCard";
import { Tag } from "@/components/Tag/Tag";
import { badgeIconUrl, likeStyleIconUrl, nickRewardIconUrl, profileThemeIconUrl } from "@/lib/badgeIcons";
import { BADGE_TIER_LABELS, LIKE_STYLE_OPTIONS } from "@/lib/constants";
import { formatDate, formatNumber } from "@/lib/format";
import { absoluteUrl, DEFAULT_OG_IMAGE } from "@/lib/seo";
import { services } from "@/lib/services";
import type { Badge, BadgeTier, Profile } from "@/types";
import "./profile.css";

const TIER_ORDER: Record<BadgeTier, number> = { rare: 0, gold: 1, silver: 2, bronze: 3 };

/** Verificado (depende da integração com o Habbug, fora da v1) e as insígnias raras não contam para a coleção completa. */
function countsForCollection(badge: { id: string; tier: BadgeTier }): boolean {
    return badge.tier !== "rare" && badge.id.replace(/^b-/, "").replace(/-/g, "_") !== "verified";
}

/** Recompensas desbloqueadas, em texto e com ícone (só aparecem as que a conta já tem). */
function unlockedRewards(profile: Profile): { label: string; iconUrl: string | null; info?: string }[] {
    const list: { label: string; iconUrl: string | null; info?: string }[] = [];
    if (profile.rewards.profileBackground || profile.profileBg) {
        list.push({
            label: "Tema do perfil",
            iconUrl: profileThemeIconUrl(),
            info: "Recompensa suprema: libera a cor de fundo da página e dos blocos do perfil. Vem com a coleção completa de insígnias.",
        });
    }
    if (profile.rewards.gradientColor) {
        list.push({ label: "Nick gradiente", iconUrl: nickRewardIconUrl("gradient") });
    } else if (profile.rewards.glowColor) {
        list.push({ label: "Nick brilhante", iconUrl: nickRewardIconUrl("glow") });
    } else if (profile.rewards.solidColor) {
        list.push({ label: "Cor do nick livre", iconUrl: nickRewardIconUrl("custom") });
    }
    const likeStyle = LIKE_STYLE_OPTIONS.find((option) => option.value === profile.likeStyle);
    if (SUPER_LIKES_ENABLED && likeStyle && likeStyle.value !== "default") {
        list.push({ label: `Curtida: ${likeStyle.label}`, iconUrl: likeStyleIconUrl(likeStyle.value) });
    }
    return list;
}

interface ProfilePageProps {
    params: Promise<{ nickname: string }>;
}

export async function generateMetadata({ params }: ProfilePageProps): Promise<Metadata> {
    const { nickname } = await params;
    const profile = await services.profiles.getByNickname(decodeURIComponent(nickname));
    if (!profile) {
        return { title: "Perfil não encontrado" };
    }
    const title = `@${profile.nickname}`;
    const badges = profile.badges.length;
    const description = `Perfil de @${profile.nickname} no Leaks, a comunidade de notícias do hotel: ${badges} ${
        badges === 1 ? "insígnia" : "insígnias"
    }, ${formatNumber(profile.commentCount)} comentários e as publicações com perfil.`;
    const url = `/profile/${encodeURIComponent(profile.nickname)}`;
    return {
        title,
        description,
        alternates: { canonical: url },
        robots: profile.isSuspended ? { index: false, follow: true } : undefined,
        openGraph: {
            title,
            description,
            url,
            type: "profile",
            username: profile.nickname,
            images: profile.avatarUrl ? [{ url: profile.avatarUrl, width: 320, height: 320, alt: `Foto de perfil de @${profile.nickname}` }] : [DEFAULT_OG_IMAGE],
        },
        twitter: { card: profile.avatarUrl ? "summary" : "summary_large_image" },
    };
}

/** Ordena os emblemas: primeiro os que a dona posicionou (1, 2, 3…), depois os demais por nível. */
function compareBadges(a: Badge, b: Badge): number {
    const orderA = a.displayOrder ?? Number.POSITIVE_INFINITY;
    const orderB = b.displayOrder ?? Number.POSITIVE_INFINITY;
    if (orderA !== orderB) {
        return orderA - orderB;
    }
    return TIER_ORDER[a.tier] - TIER_ORDER[b.tier];
}

export default async function ProfilePage({ params }: ProfilePageProps) {
    const { nickname } = await params;
    const profile = await services.profiles.getByNickname(decodeURIComponent(nickname));
    if (!profile) {
        notFound();
    }

    const [viewer, posts] = await Promise.all([services.auth.getViewer(), services.posts.listByAuthor(profile.id)]);
    const isOwner = viewer?.id === profile.id;
    const [submissions, totalBadges] = isOwner
        ? await Promise.all([services.posts.listMySubmissions(), services.profiles.listAllBadges().then((all) => all.filter(countsForCollection).length)])
        : [[], 0];
    const sortedBadges = [...profile.badges].filter((badge) => badge.tier !== "rare").sort(compareBadges);
    const rareBadges = profile.badges.filter((badge) => badge.tier === "rare");
    const rewards = unlockedRewards(profile);

    return (
        <section
            className="profile"
            style={profileThemeStyle(profile.profileBg, profile.profilePanelBg, profile.profileBgImageUrl)}
        >
            <JsonLd
                data={{
                    "@context": "https://schema.org",
                    "@type": "ProfilePage",
                    url: absoluteUrl(`/profile/${encodeURIComponent(profile.nickname)}`),
                    dateCreated: profile.joinedAt,
                    mainEntity: {
                        "@type": "Person",
                        name: `@${profile.nickname}`,
                        alternateName: profile.hubbe?.nickname,
                        identifier: profile.id,
                        image: profile.avatarUrl ? absoluteUrl(profile.avatarUrl) : undefined,
                        interactionStatistic: [
                            { "@type": "InteractionCounter", interactionType: "https://schema.org/CommentAction", userInteractionCount: profile.commentCount },
                            { "@type": "InteractionCounter", interactionType: "https://schema.org/LikeAction", userInteractionCount: profile.likeCount },
                        ],
                        agentInteractionStatistic: { "@type": "InteractionCounter", interactionType: "https://schema.org/WriteAction", userInteractionCount: posts.length },
                    },
                }}
            />
            <div className="profile__container">
                <header className="profile__hero">
                    <div className="profile__banner">
                        {isOwner ? (
                            <EditableImage kind="banner" hasImage={Boolean(profile.bannerUrl)}>
                                {profile.bannerUrl && (
                                    // eslint-disable-next-line @next/next/no-img-element -- WebP 1500×500 já otimizado no envio
                                    <img
                                        className="profile__banner-image"
                                        src={profile.bannerUrl}
                                        width={1500}
                                        height={500}
                                        alt=""
                                        fetchPriority="high"
                                        decoding="async"
                                    />
                                )}
                            </EditableImage>
                        ) : (
                            profile.bannerUrl && (
                            // eslint-disable-next-line @next/next/no-img-element -- WebP 1500×500 já otimizado no envio
                            <img
                                className="profile__banner-image"
                                src={profile.bannerUrl}
                                width={1500}
                                height={500}
                                alt=""
                                fetchPriority="high"
                                decoding="async"
                            />
                            )
                        )}
                    </div>
                    <div className="profile__card">
                        <div className="profile__avatar">
                            {isOwner ? (
                                <EditableImage kind="avatar" hasImage={Boolean(profile.avatarUrl)}>
                                    <Avatar nickname={profile.nickname} color={profile.nickColor} paint={profile.nickPaint} imageUrl={profile.avatarUrl} size="xl" />
                                </EditableImage>
                            ) : (
                                <Avatar nickname={profile.nickname} color={profile.nickColor} paint={profile.nickPaint} imageUrl={profile.avatarUrl} size="xl" />
                            )}
                        </div>
                        <div className="profile__identity">
                            <div className="profile__name-row">
                                <div className="profile__name-group">
                                    <h1 className="profile__name">
                                        <NickName nickname={profile.nickname} color={profile.nickColor} paint={profile.nickPaint} role={profile.role} />
                                    </h1>
                                    {rareBadges.map((badge) => {
                                        const icon = badgeIconUrl(badge.id);
                                        return (
                                            <span key={badge.id} className="profile__rare-badge" data-tooltip={`${badge.name} · ${BADGE_TIER_LABELS[badge.tier]}`}>
                                                {icon ? (
                                                    // eslint-disable-next-line @next/next/no-img-element -- ícone WebP pequeno já otimizado
                                                    <img className="profile__rare-badge-icon" src={icon} width={22} height={22} alt="" decoding="async" />
                                                ) : (
                                                    <Icon name="star" size={16} />
                                                )}
                                                <span className="visually-hidden">
                                                    Insígnia {BADGE_TIER_LABELS[badge.tier].toLowerCase()}: {badge.name}. {badge.description}
                                                </span>
                                            </span>
                                        );
                                    })}
                                </div>
                                {isOwner && viewer && (
                                    <InlineEditor label="Editar cor do nick">
                                        <NickColorPicker viewer={viewer} />
                                    </InlineEditor>
                                )}
                                {isOwner && viewer && (
                                    <InlineEditor label="Editar tema do perfil" icon="sparkle">
                                        <ProfileBackgroundPicker
                                            isUnlocked={viewer.rewards.profileBackground}
                                            background={profile.profileBg}
                                            panel={profile.profilePanelBg}
                                            backgroundImage={profile.profileBgImageUrl}
                                            badgeCount={profile.badges.filter(countsForCollection).length}
                                            totalBadges={totalBadges}
                                        />
                                    </InlineEditor>
                                )}
                                {isOwner && SUPER_LIKES_ENABLED && (
                                    <InlineEditor label="Editar curtida personalizada">
                                        <LikeStylePicker current={profile.likeStyle} badgeCount={profile.badges.length} />
                                    </InlineEditor>
                                )}
                            </div>
                            {profile.hubbe?.motto && <p className="profile__motto">“{profile.hubbe.motto}”</p>}
                            <ul className="profile__meta">
                                <li className="profile__meta-item">
                                    <Icon name="calendar" size={16} />
                                    Entrou em {formatDate(profile.joinedAt)}
                                </li>
                                {profile.isSuspended && (
                                    <li className="profile__meta-item">
                                        <Tag variant="danger" icon={<Icon name="clock" size={14} />}>
                                            Suspenso
                                        </Tag>
                                    </li>
                                )}
                            </ul>
                        </div>
                        <div className="profile__badges">
                            <h2 className="visually-hidden">
                                Insígnias ({formatNumber(profile.badges.length)})
                            </h2>
                            <BadgeShowcase badges={sortedBadges} label={`Insígnias de @${profile.nickname}`} align="end" canReorder={isOwner} />
                        </div>
                    </div>
                </header>

                <div className="profile__layout">
                    <aside className="profile__aside" aria-label={`Sobre @${profile.nickname}`}>
                        <div className="profile__panel">
                            <h2 className="profile__panel-title">Atividade</h2>
                            <dl className="profile__stats">
                                <div className="profile__stat">
                                    <dt className="profile__stat-label">Publicações</dt>
                                    <dd className="profile__stat-value">{formatNumber(posts.length)}</dd>
                                </div>
                                <div className="profile__stat">
                                    <dt className="profile__stat-label">Comentários</dt>
                                    <dd className="profile__stat-value">{formatNumber(profile.commentCount)}</dd>
                                </div>
                                <div className="profile__stat">
                                    <dt className="profile__stat-label">Curtidas</dt>
                                    <dd className="profile__stat-value">{formatNumber(profile.likeCount)}</dd>
                                </div>
                            </dl>
                        </div>

                        {rewards.length > 0 && (
                            <div className="profile__panel">
                                <h2 className="profile__panel-title">Recompensas</h2>
                                <ul className="profile__rewards">
                                    {rewards.map((reward) => (
                                        <li key={reward.label} className="profile__reward">
                                            {reward.iconUrl ? (
                                                // eslint-disable-next-line @next/next/no-img-element -- WebP 96×96 já otimizado; decorativo
                                                <img className="profile__reward-image" src={reward.iconUrl} width={36} height={36} alt="" loading="lazy" decoding="async" />
                                            ) : (
                                                <span className="profile__reward-icon">
                                                    <Icon name="sparkle" size={16} />
                                                </span>
                                            )}
                                            {reward.label}
                                            {reward.info && <InfoTip text={reward.info} label={`Mais sobre ${reward.label}`} />}
                                        </li>
                                    ))}
                                </ul>
                            </div>
                        )}

                        {profile.hubbe && (
                            <div className="profile__panel">
                                <h2 className="profile__panel-title">Conta do hotel</h2>
                                <p className="profile__hotel-name">
                                    {profile.hubbe.nickname}
                                    {profile.hubbe.isVerified && (
                                        <Tag variant="rare" icon={<Icon name="check" size={14} />}>
                                            Verificado
                                        </Tag>
                                    )}
                                </p>
                            </div>
                        )}
                    </aside>

                    <div className="profile__main">
                        {isOwner && <MySubmissions submissions={submissions} />}
                        <h2 className="profile__section-title">
                            Publicações com perfil <span className="profile__count">{formatNumber(posts.length)}</span>
                        </h2>
                        {posts.length === 0 ? (
                            <p className="profile__empty">Nenhuma publicação com perfil ainda.</p>
                        ) : (
                            <ul className="profile__post-list">
                                {posts.map((post) => (
                                    <li key={post.id}>
                                        <PostCard post={post} viewer={viewer} headingLevel="h3" />
                                    </li>
                                ))}
                            </ul>
                        )}
                    </div>
                </div>
            </div>
        </section>
    );
}
