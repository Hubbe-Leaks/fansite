"use client";

import { useState, useTransition, type FormEvent } from "react";
import { searchMembers, setTeamAccess } from "@/app/actions/team";
import { Avatar } from "@/components/Avatar/Avatar";
import { Button } from "@/components/Button/Button";
import { Icon } from "@/components/Icon/Icon";
import { NickName } from "@/components/NickName/NickName";
import { Tag } from "@/components/Tag/Tag";
import { TextField } from "@/components/TextField/TextField";
import type { Role, TeamMember } from "@/types";
import "./team-manager.css";

type StaffRole = Exclude<Role, "member">;

/** O que cada papel pode fazer (mesmas permissões do banco). */
const ROLE_INFO: Record<StaffRole, { label: string; can: string }> = {
    editor: {
        label: "Editor",
        can: "aprova e reprova publicações, resolve denúncias, aplica avisos e suspensões e cuida do calendário",
    },
    admin: {
        label: "Admin",
        can: "faz tudo o que o editor faz e também bane contas, apaga publicações e gerencia perfis",
    },
};

const OTHER_ROLE: Record<StaffRole, StaffRole> = { editor: "admin", admin: "editor" };

interface Pending {
    member: TeamMember;
    /** Papel novo: editor ou admin dão (ou trocam) o acesso; member retira. */
    role: Role;
}

/** Papel de quem já está na equipe (qualquer coisa diferente de editor conta como admin). */
function staffRole(member: TeamMember): StaffRole {
    return member.role === "editor" ? "editor" : "admin";
}

/** Equipe atual + busca para dar acesso. Toda mudança pede confirmação antes (prevenção de erros). */
export function TeamManager({ initialStaff }: { initialStaff: TeamMember[] }) {
    const [staff, setStaff] = useState(initialStaff);
    const [query, setQuery] = useState("");
    const [results, setResults] = useState<TeamMember[] | null>(null);
    const [pending, setPending] = useState<Pending | null>(null);
    const [status, setStatus] = useState<{ kind: "success" | "error"; text: string } | null>(null);
    const [isSearching, startSearch] = useTransition();
    const [isSaving, startSave] = useTransition();

    function handleSearch(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        setPending(null);
        if (query.trim().replace(/^@/, "").length < 2) {
            setStatus({ kind: "error", text: "Digite pelo menos 2 letras do apelido." });
            return;
        }
        setStatus(null);
        startSearch(async () => {
            const result = await searchMembers(query);
            if (!result.ok) {
                setStatus({ kind: "error", text: result.error ?? "Não foi possível buscar agora." });
                return;
            }
            setResults(result.results ?? []);
        });
    }

    function confirm() {
        if (!pending) {
            return;
        }
        const { member, role } = pending;
        startSave(async () => {
            const result = await setTeamAccess(member.id, role);
            if (!result.ok) {
                setStatus({ kind: "error", text: result.error ?? "Não foi possível mudar o acesso agora." });
                return;
            }
            if (role === "member") {
                setStaff((current) => current.filter((item) => item.id !== member.id));
                setStatus({ kind: "success", text: `@${member.nickname} não tem mais acesso ao painel.` });
            } else {
                const isInStaff = staff.some((item) => item.id === member.id);
                setStaff((current) =>
                    isInStaff ? current.map((item) => (item.id === member.id ? { ...item, role } : item)) : [...current, { ...member, role }],
                );
                setResults((current) => current?.filter((item) => item.id !== member.id) ?? null);
                setStatus({ kind: "success", text: `@${member.nickname} agora é ${ROLE_INFO[role].label.toLowerCase()}: ${ROLE_INFO[role].can}.` });
            }
            setPending(null);
        });
    }

    function renderConfirm(member: TeamMember) {
        if (pending?.member.id !== member.id) {
            return null;
        }
        const isRevoke = pending.role === "member";
        const isChange = !isRevoke && staff.some((item) => item.id === member.id);
        const text = isRevoke
            ? `Retirar o acesso de @${member.nickname}? A pessoa deixa de ver o painel na hora.`
            : `${isChange ? "Trocar" : "Dar"} o acesso de @${member.nickname} para ${ROLE_INFO[pending.role as StaffRole].label.toLowerCase()}? A pessoa ${ROLE_INFO[pending.role as StaffRole].can}.`;
        return (
            <div className="team-manager__confirm" role="group" aria-label="Confirmar mudança de acesso">
                <p className="team-manager__confirm-text">{text}</p>
                <div className="team-manager__actions">
                    <Button variant={isRevoke ? "danger" : "primary"} size="small" onClick={confirm} isLoading={isSaving}>
                        {isRevoke ? "Sim, retirar acesso" : isChange ? "Sim, trocar papel" : "Sim, dar acesso"}
                    </Button>
                    <Button variant="secondary" size="small" onClick={() => setPending(null)}>
                        Cancelar
                    </Button>
                </div>
            </div>
        );
    }

    return (
        <div className="team-manager">
            <p className={`team-manager__status team-manager__status--${status?.kind ?? "success"}`} role="status">
                {status?.text}
            </p>

            <div className="team-manager__group">
                <h2 className="team-manager__heading">Equipe atual ({staff.length})</h2>
                <ul className="team-manager__list">
                    {staff.map((member) => (
                        <li key={member.id} className="team-manager__item">
                            <div className="team-manager__row">
                                <div className="team-manager__person">
                                    <Avatar nickname={member.nickname} color={member.nickColor} paint={member.nickPaint} imageUrl={member.avatarUrl} />
                                    <NickName nickname={member.nickname} color={member.nickColor} paint={member.nickPaint} />
                                </div>
                                {member.isOwner ? (
                                    <Tag variant="neutral" icon={<Icon name="lock" size={14} />}>
                                        Conta oficial
                                    </Tag>
                                ) : (
                                    <div className="team-manager__actions">
                                        <Tag variant="neutral">{ROLE_INFO[staffRole(member)].label}</Tag>
                                        <Button
                                            variant="secondary"
                                            size="small"
                                            onClick={() => setPending({ member, role: OTHER_ROLE[staffRole(member)] })}
                                            aria-label={`Trocar @${member.nickname} para ${ROLE_INFO[OTHER_ROLE[staffRole(member)]].label.toLowerCase()}`}
                                        >
                                            Tornar {ROLE_INFO[OTHER_ROLE[staffRole(member)]].label.toLowerCase()}
                                        </Button>
                                        <Button
                                            variant="tertiary"
                                            size="small"
                                            onClick={() => setPending({ member, role: "member" })}
                                            aria-label={`Retirar o acesso de @${member.nickname}`}
                                        >
                                            Retirar acesso
                                        </Button>
                                    </div>
                                )}
                            </div>
                            {renderConfirm(member)}
                        </li>
                    ))}
                </ul>
            </div>

            <div className="team-manager__group">
                <div className="team-manager__intro">
                    <h2 className="team-manager__heading">Dar acesso</h2>
                    <p className="team-manager__hint">Busque pelo apelido. A pessoa precisa ter conta no Leaks.</p>
                    {/* Legenda dos papéis: quem dá o acesso vê a diferença antes de escolher. */}
                    <ul className="team-manager__roles">
                        {(Object.keys(ROLE_INFO) as StaffRole[]).map((role) => (
                            <li key={role} className="team-manager__role">
                                <strong className="team-manager__role-name">{ROLE_INFO[role].label}:</strong> {ROLE_INFO[role].can}.
                            </li>
                        ))}
                    </ul>
                </div>
                <form className="team-manager__search" onSubmit={handleSearch} role="search">
                    <div className="team-manager__field">
                        <TextField
                            label="Apelido da pessoa"
                            name="nickname"
                            value={query}
                            onChange={(event) => setQuery(event.target.value)}
                            autoComplete="off"
                            maxLength={40}
                        />
                    </div>
                    <Button type="submit" variant="secondary" isLoading={isSearching} icon={<Icon name="search" size={18} />}>
                        Buscar
                    </Button>
                </form>

                {results !== null &&
                    (results.length === 0 ? (
                        <p className="team-manager__empty">Nenhuma conta encontrada com esse apelido (ou ela já faz parte da equipe).</p>
                    ) : (
                        <ul className="team-manager__list" aria-label="Resultados da busca">
                            {results.map((member) => (
                                <li key={member.id} className="team-manager__item">
                                    <div className="team-manager__row">
                                        <div className="team-manager__person">
                                            <Avatar
                                                nickname={member.nickname}
                                                color={member.nickColor}
                                                paint={member.nickPaint}
                                                imageUrl={member.avatarUrl}
                                            />
                                            <NickName nickname={member.nickname} color={member.nickColor} paint={member.nickPaint} />
                                        </div>
                                        <div className="team-manager__actions">
                                            <Button
                                                variant="secondary"
                                                size="small"
                                                onClick={() => setPending({ member, role: "editor" })}
                                                aria-label={`Dar acesso de editor a @${member.nickname}`}
                                            >
                                                Tornar editor
                                            </Button>
                                            <Button
                                                variant="primary"
                                                size="small"
                                                onClick={() => setPending({ member, role: "admin" })}
                                                aria-label={`Dar acesso de admin a @${member.nickname}`}
                                            >
                                                Tornar admin
                                            </Button>
                                        </div>
                                    </div>
                                    {renderConfirm(member)}
                                </li>
                            ))}
                        </ul>
                    ))}
            </div>
        </div>
    );
}
