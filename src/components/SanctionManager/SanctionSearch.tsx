"use client";

import { useRouter } from "next/navigation";
import { searchSanctionMembers } from "@/app/actions/sanctions";
import { MemberSearch } from "@/components/MemberSearch/MemberSearch";
import { Tag } from "@/components/Tag/Tag";
import type { SanctionMember } from "@/types";

/** Selo curto da situação da conta dentro da sugestão. */
function SuggestionStatus({ member }: { member: SanctionMember }) {
    if (member.bannedAt) {
        return <Tag variant="danger">Banida</Tag>;
    }
    if (member.suspendedUntil) {
        return <Tag variant="danger">Suspensa</Tag>;
    }
    if (member.role !== "member" || member.isOwner) {
        return <Tag variant="category">Equipe</Tag>;
    }
    return null;
}

/** Busca de membros em Punições: escolher uma sugestão abre a conta; Enter mostra todos os resultados. */
export function SanctionSearch({ defaultValue }: { defaultValue?: string }) {
    const router = useRouter();

    return (
        <MemberSearch
            label="Buscar membro pelo apelido"
            placeholder="Buscar membro pelo apelido…"
            defaultValue={defaultValue}
            fetchSuggestions={searchSanctionMembers}
            onSelect={(member) => router.push(`/panel/sanctions?user=${member.id}`)}
            onSubmit={(query) => router.push(query ? `/panel/sanctions?q=${encodeURIComponent(query)}` : "/panel/sanctions")}
            onClear={() => router.push("/panel/sanctions")}
            renderMeta={(member) => <SuggestionStatus member={member} />}
        />
    );
}
