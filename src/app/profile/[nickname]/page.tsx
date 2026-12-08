import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Avatar } from "@/components/Avatar/Avatar";
import { BadgeShowcase } from "@/components/BadgeShowcase/BadgeShowcase";
import { Icon } from "@/components/Icon/Icon";
import { JsonLd } from "@/components/JsonLd/JsonLd";
import { NickName } from "@/components/NickName/NickName";
import { PostCard } from "@/components/PostCard/PostCard";
import { ProfileEditor } from "@/components/ProfileEditor/ProfileEditor";
import { Tag } from "@/components/Tag/Tag";
import { likeStyleIconUrl, nickRewardIconUrl } from "@/lib/badgeIcons";
import { LIKE_STYLE_OPTIONS } from "@/lib/constants";
import { formatDate, formatNumber } from "@/lib/format";
import { absoluteUrl, DEFAULT_OG_IMAGE } from "@/lib/seo";
import { services } from "@/lib/services";
import type { BadgeTier, Profile } from "@/types";
import "./profile.css";

/** Ouro primeiro na vitrine. */
const TIER_ORDER: Record<BadgeTier, number> = { gold: 0, silver: 1, bronze: 2 };

/** Recompensas desbloqueadas, em texto e com ícone (só aparecem as que a conta já tem). */
function unlockedRewards(profile: Profile): { label: string; iconUrl: string | null }[] {
    const list: { label: string; iconUrl: string | null }[] = [];
    if (profile.rewards.gradientColor) {
        list.push({ label: "Nick gradiente", iconUrl: nickRewardIconUrl("gradient") });
    } else if (profile.rewards.glowColor) {
        list.push({ label: "Nick brilhante", iconUrl: nickRewardIconUrl("glow") });
    } else if (profile.rewards.solidColor) {
        list.push({ label: "Cor do nick livre", iconUrl: nickRewardIconUrl("custom") });
    }
    const likeStyle = LIKE_STYLE_OPTIONS.find((option) => option.value === profile.likeStyle);
    if (likeStyle && likeStyle.value !== "default") {
        list.push({ label: `Curtida: ${likeStyle.label}`, iconUrl: likeStyleIconUrl(likeStyle.value) });
    }
    return list;
}

interface ProfilePageProps {
    params: Promise<{ nickname: string }>;
    searchParams: Promise<{ edit?: string }>;
}

export async function generateMetadata({ params, searchParams }: ProfilePageProps): Promise<Metadata> {
    const [{ nickname }, { edit }] = await Promise.all([params, searchParams]);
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
        // A tela de edição (?edit=1) é a mesma página; perfil suspenso não aparece na busca.
        robots: edit || profile.isSuspended ? { index: false, follow: true } : undefined,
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

export default async function ProfilePage({ params, searchParams }: ProfilePageProps) {
    const [{ nickname }, { edit }] = await Promise.all([params, searchParams]);
    const profile = await services.profiles.getByNickname(decodeURIComponent(nickname));
    if (!profile) {
        notFound();
    }

    const [viewer, posts] = await Promise.all([services.auth.getViewer(), services.posts.listByAuthor(profile.id)]);
    const isOwner = viewer?.id === profile.id;
    const sortedBadges = [...profile.badges].sort((a, b) => TIER_ORDER[a.tier] - TIER_ORDER[b.tier]);
    const topTier = sortedBadges[0]?.tier ?? "none";
    const rewards = unlockedRewards(profile);

    return (
        <section className="profile">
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
                    </div>
                    <div className="profile__card">
                        <div className="profile__avatar">
                            <Avatar
                                nickname={profile.nickname}
                                color={profile.nickColor}
                                paint={profile.nickPaint}
                                imageUrl={profile.avatarUrl}
                                size="xl"
                            />
                        </div>
                        <div className="profile__identity">
                            <h1 className="profile__name">
                                <NickName nickname={profile.nickname} color={profile.nickColor} paint={profile.nickPaint} role={profile.role} />
                            </h1>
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
                        {/* Contador de insígnias no lugar do "nível" dos perfis de jogo; a borda segue a melhor insígnia. */}
                        <p className={`profile__level profile__level--${topTier}`}>
                            <span className="profile__level-value">{formatNumber(profile.badges.length)}</span>
                            <span className="profile__level-label">{profile.badges.length === 1 ? "insígnia" : "insígnias"}</span>
                        </p>
                    </div>
                </header>

                {isOwner && viewer && (
                    <ProfileEditor
                        viewer={viewer}
                        bannerUrl={profile.bannerUrl}
                        likeStyle={profile.likeStyle}
                        badgeCount={profile.badges.length}
                        initialOpen={edit === "1"}
                    />
                )}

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

                        <div className="profile__panel">
                            <h2 className="profile__panel-title">Vitrine de insígnias</h2>
                            <BadgeShowcase badges={sortedBadges} label={`Insígnias de @${profile.nickname}`} />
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
