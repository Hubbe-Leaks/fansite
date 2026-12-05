"use client";

import { useState, useTransition, type FormEvent } from "react";
import { searchMembers, setTeamAccess } from "@/app/actions/team";
import { Avatar } from "@/components/Avatar/Avatar";
import { Button } from "@/components/Button/Button";
import { Icon } from "@/components/Icon/Icon";
import { NickName } from "@/components/NickName/NickName";
import { Tag } from "@/components/Tag/Tag";
import { TextField } from "@/components/TextField/TextField";
import type { TeamMember } from "@/types";
import "./team-manager.css";

interface Pending {
    member: TeamMember;
    grant: boolean;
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
        const { member, grant } = pending;
        startSave(async () => {
            const result = await setTeamAccess(member.id, grant);
            if (!result.ok) {
                setStatus({ kind: "error", text: result.error ?? "Não foi possível mudar o acesso agora." });
                return;
            }
            if (grant) {
                setStaff((current) => [...current, { ...member, role: "admin" }]);
                setResults((current) => current?.filter((item) => item.id !== member.id) ?? null);
                setStatus({ kind: "success", text: `@${member.nickname} agora é admin e já pode aprovar e reprovar publicações.` });
            } else {
                setStaff((current) => current.filter((item) => item.id !== member.id));
                setStatus({ kind: "success", text: `@${member.nickname} não tem mais acesso ao painel.` });
            }
            setPending(null);
        });
    }

    function renderConfirm(member: TeamMember) {
        if (pending?.member.id !== member.id) {
            return null;
        }
        return (
            <div className="team-manager__confirm" role="group" aria-label="Confirmar mudança de acesso">
                <p className="team-manager__confirm-text">
                    {pending.grant
                        ? `Dar acesso de admin a @${member.nickname}? A pessoa poderá aprovar e reprovar publicações e resolver denúncias.`
                        : `Retirar o acesso de @${member.nickname}? A pessoa deixa de ver o painel na hora.`}
                </p>
                <div className="team-manager__actions">
                    <Button variant={pending.grant ? "primary" : "danger"} size="small" onClick={confirm} isLoading={isSaving}>
                        {pending.grant ? "Sim, dar acesso" : "Sim, retirar acesso"}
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
                                        <Tag variant="neutral">{member.role === "editor" ? "Editor" : "Admin"}</Tag>
                                        <Button
                                            variant="tertiary"
                                            size="small"
                                            onClick={() => setPending({ member, grant: false })}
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
                    <p className="team-manager__hint">Busque pelo apelido. A pessoa precisa ter conta no Leaks com o e-mail confirmado.</p>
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
                                        <Button
                                            variant="primary"
                                            size="small"
                                            onClick={() => setPending({ member, grant: true })}
                                            aria-label={`Dar acesso de admin a @${member.nickname}`}
                                        >
                                            Dar acesso de admin
                                        </Button>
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
