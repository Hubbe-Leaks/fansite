import type { Metadata } from "next";
import Link from "next/link";
import { Avatar } from "@/components/Avatar/Avatar";
import { SearchBox } from "@/components/FeedFilters/FeedFilters";
import { NickName } from "@/components/NickName/NickName";
import { SanctionForm } from "@/components/SanctionManager/SanctionForm";
import { SanctionHistory } from "@/components/SanctionManager/SanctionHistory";
import { Tag } from "@/components/Tag/Tag";
import { SANCTION_TYPE_LABELS } from "@/lib/constants";
import { formatDateTime } from "@/lib/format";
import { WARNING_ACTIVE_DAYS, standingOf, suggestSanction } from "@/lib/sanctions";
import { services } from "@/lib/services";
import type { SanctionMember } from "@/types";
import { requireStaff } from "../requireStaff";
import "@/components/SanctionManager/sanction-manager.css";

export const metadata: Metadata = { title: "Punições" };

interface SanctionsPageProps {
    searchParams: Promise<{ q?: string; user?: string }>;
}

/** Selo com a situação atual da conta. */
function MemberStatus({ member }: { member: SanctionMember }) {
    if (member.bannedAt) {
        return <Tag variant="danger">Banida</Tag>;
    }
    if (member.suspendedUntil) {
        return <Tag variant="danger">Suspensa até {formatDateTime(member.suspendedUntil)}</Tag>;
    }
    if (member.role !== "member" || member.isOwner) {
        return <Tag variant="category">Equipe</Tag>;
    }
    return <Tag variant="success">Ativa</Tag>;
}

export default async function PanelSanctionsPage({ searchParams }: SanctionsPageProps) {
    const viewer = await requireStaff();
    const { q, user } = await searchParams;
    const query = q?.trim().slice(0, 40) || undefined;
    const isAdmin = viewer.role === "admin";

    const [results, member, history, recent] = await Promise.all([
        query ? services.sanctions.searchMembers(query) : Promise.resolve([]),
        user ? services.sanctions.getMember(user) : Promise.resolve(null),
        user ? services.sanctions.listForMember(user) : Promise.resolve([]),
        user ? Promise.resolve([]) : services.sanctions.listRecent(),
    ]);
    const standing = standingOf(history);
    const suggestion = suggestSanction(history);
    const isStaffMember = member ? member.role !== "member" || member.isOwner : false;
    const suggestionLabel = suggestion.type === "suspension" ? `Suspensão de ${suggestion.days} dias` : SANCTION_TYPE_LABELS[suggestion.type];

    return (
        <div className="sanction-manager">
            <div className="panel__intro">
                <h1 className="panel__title">Punições</h1>
                <p className="panel__description">
                    Escada: aviso → advertência (conta por {WARNING_ACTIVE_DAYS} dias) → suspensão de 3 ou 7 dias → banimento. O painel sugere o
                    próximo degrau; motivos graves podem pular etapas. A pessoa sempre recebe um aviso com o motivo.{" "}
                    <Link href="/faq?topic=rules">Ver as regras públicas</Link>.
                </p>
            </div>

            <SearchBox
                action="/panel/sanctions"
                inputId="sanction-search"
                label="Buscar membro pelo apelido"
                placeholder="Buscar membro pelo apelido…"
                search={query}
                clearHref="/panel/sanctions"
            />

            {query && (
                <div className="panel__section">
                    <h2 className="panel__subtitle">Resultados para “{query}”</h2>
                    {results.length === 0 ? (
                        <p className="sanction-manager__empty">Nenhuma conta encontrada. Confira o apelido (mínimo de 2 letras).</p>
                    ) : (
                        <ul className="sanction-manager__results">
                            {results.map((result) => (
                                <li key={result.id}>
                                    <Link className="sanction-manager__result" href={`/panel/sanctions?user=${result.id}`}>
                                        <Avatar nickname={result.nickname} color={result.nickColor} paint={result.nickPaint} imageUrl={result.avatarUrl} />
                                        <span className="sanction-manager__result-name">@{result.nickname}</span>
                                        <MemberStatus member={result} />
                                    </Link>
                                </li>
                            ))}
                        </ul>
                    )}
                </div>
            )}

            {user && !member && <p className="sanction-manager__empty">Conta não encontrada.</p>}

            {member && (
                <div className="sanction-manager__card">
                    <div className="sanction-manager__member">
                        <Avatar nickname={member.nickname} color={member.nickColor} paint={member.nickPaint} imageUrl={member.avatarUrl} />
                        <div className="sanction-manager__member-info">
                            <h2 className="panel__subtitle">
                                <NickName nickname={member.nickname} color={member.nickColor} paint={member.nickPaint} role={member.role} />
                            </h2>
                            <p className="sanction-manager__standing">
                                Advertências valendo: {standing.activeWarnings} de 2 · Suspensões no último ano: {standing.recentSuspensions} de 2
                            </p>
                        </div>
                        <MemberStatus member={member} />
                    </div>

                    {isStaffMember ? (
                        <p className="sanction-manager__notice">
                            Esta conta faz parte da equipe e não pode ser punida. A conta oficial Leaks precisa retirar o acesso ao painel antes.
                        </p>
                    ) : member.bannedAt ? (
                        <p className="sanction-manager__notice">
                            Esta conta está banida. {isAdmin ? "Para devolver o acesso, desfaça o banimento no histórico abaixo." : "Só um admin pode desfazer o banimento."}
                        </p>
                    ) : (
                        <>
                            <div className="sanction-manager__suggestion">
                                <p className="sanction-manager__suggestion-title">Próximo degrau sugerido: {suggestionLabel}</p>
                                <p className="sanction-manager__hint">{suggestion.why} Você pode escolher outro degrau se o caso pedir.</p>
                            </div>
                            <SanctionForm key={member.id} userId={member.id} nickname={member.nickname} suggestion={suggestion} isAdmin={isAdmin} />
                        </>
                    )}

                    <div className="panel__section">
                        <h3 className="panel__subtitle">Histórico</h3>
                        <SanctionHistory items={history} canRevoke={isAdmin} />
                    </div>
                </div>
            )}

            {!user && (
                <div className="panel__section">
                    <h2 className="panel__subtitle">Punições recentes</h2>
                    <SanctionHistory items={recent} canRevoke={isAdmin} showMember />
                </div>
            )}
        </div>
    );
}
