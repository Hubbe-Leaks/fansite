import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Avatar } from "@/components/Avatar/Avatar";
import { BadgeList } from "@/components/BadgeList/BadgeList";
import { Icon } from "@/components/Icon/Icon";
import { JsonLd } from "@/components/JsonLd/JsonLd";
import { NickName } from "@/components/NickName/NickName";
import { PostCard } from "@/components/PostCard/PostCard";
import { ProfileEditor } from "@/components/ProfileEditor/ProfileEditor";
import { Tag } from "@/components/Tag/Tag";
import { formatDate, formatNumber } from "@/lib/format";
import { absoluteUrl, DEFAULT_OG_IMAGE } from "@/lib/seo";
import { services } from "@/lib/services";
import "./profile.css";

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
    const description = `Perfil de @${profile.nickname} no Leaks, a comunidade de notícias do Hubbe Hotel: ${badges} ${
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
                <header className="profile__header">
                    <div className="profile__cover">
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
                        <div className="profile__avatar">
                            <Avatar
                                nickname={profile.nickname}
                                color={profile.nickColor}
                                paint={profile.nickPaint}
                                imageUrl={profile.avatarUrl}
                                size="large"
                            />
                        </div>
                    </div>
                    <div className="profile__identity">
                        <h1 className="profile__name">
                            <NickName nickname={profile.nickname} color={profile.nickColor} paint={profile.nickPaint} role={profile.role} />
                        </h1>
                        <p className="profile__joined">Entrou em {formatDate(profile.joinedAt)}</p>
                        {profile.isSuspended && (
                            <Tag variant="danger" icon={<Icon name="clock" size={14} />}>
                                Suspenso
                            </Tag>
                        )}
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

                <dl className="profile__stats">
                    <div className="profile__stat">
                        <dt className="profile__stat-label">Comentários</dt>
                        <dd className="profile__stat-value">{formatNumber(profile.commentCount)}</dd>
                    </div>
                    <div className="profile__stat">
                        <dt className="profile__stat-label">Curtidas</dt>
                        <dd className="profile__stat-value">{formatNumber(profile.likeCount)}</dd>
                    </div>
                    <div className="profile__stat">
                        <dt className="profile__stat-label">Publicações</dt>
                        <dd className="profile__stat-value">{formatNumber(posts.length)}</dd>
                    </div>
                </dl>

                {profile.hubbe && (
                    <div className="profile__hubbe">
                        <h2 className="profile__section-title">Conta do Hubbe</h2>
                        <p className="profile__hubbe-name">
                            {profile.hubbe.nickname}
                            {profile.hubbe.isVerified && (
                                <Tag variant="rare" icon={<Icon name="check" size={14} />}>
                                    Verificado
                                </Tag>
                            )}
                        </p>
                        <p className="profile__hubbe-motto">“{profile.hubbe.motto}”</p>
                    </div>
                )}

                <div className="profile__badges">
                    <h2 className="profile__section-title">Insígnias ({profile.badges.length})</h2>
                    <BadgeList badges={profile.badges} label={`Insígnias de @${profile.nickname}`} />
                </div>

                <div className="profile__posts">
                    <h2 className="profile__section-title">Publicações com perfil</h2>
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
        </section>
    );
}
