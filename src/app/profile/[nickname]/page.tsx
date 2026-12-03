import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Avatar } from "@/components/Avatar/Avatar";
import { BadgeList } from "@/components/BadgeList/BadgeList";
import { Icon } from "@/components/Icon/Icon";
import { NickName } from "@/components/NickName/NickName";
import { PostCard } from "@/components/PostCard/PostCard";
import { ProfileEditor } from "@/components/ProfileEditor/ProfileEditor";
import { Tag } from "@/components/Tag/Tag";
import { formatDate, formatNumber } from "@/lib/format";
import { services } from "@/lib/services";
import "./profile.css";

interface ProfilePageProps {
    params: Promise<{ nickname: string }>;
    searchParams: Promise<{ edit?: string }>;
}

export async function generateMetadata({ params }: ProfilePageProps): Promise<Metadata> {
    const { nickname } = await params;
    const profile = await services.profiles.getByNickname(decodeURIComponent(nickname));
    return profile
        ? { title: `@${profile.nickname}`, description: `Perfil de @${profile.nickname} no Leaks: insígnias e publicações.` }
        : { title: "Perfil não encontrado" };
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
