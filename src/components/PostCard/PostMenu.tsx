"use client";

import { useRouter } from "next/navigation";
import { deletePost, reportPost } from "@/app/actions/interactions";
import { OptionsMenu, type OptionsMenuItem } from "@/components/OptionsMenu/OptionsMenu";
import type { Viewer } from "@/types";

interface PostMenuProps {
    postId: string;
    /** "@apelido" ou "Anônimo", para o nome acessível do botão. */
    authorLabel: string;
    postAuthorId: string | null;
    viewer: Viewer | null;
    /** Na página do post, depois de apagar volta para o feed. */
    isDetail: boolean;
}

/** ⋯ da publicação: denunciar (quem está logado, menos o autor) e apagar (só admin). */
export function PostMenu({ postId, authorLabel, postAuthorId, viewer, isDetail }: PostMenuProps) {
    const router = useRouter();

    if (!viewer) {
        return null;
    }

    const items: OptionsMenuItem[] = [];
    if (postAuthorId !== viewer.id) {
        items.push({
            id: "report",
            label: "Denunciar publicação",
            icon: "flag",
            successMessage: "Denúncia enviada. A equipe vai revisar.",
            onSelect: () => reportPost(postId),
        });
    }
    if (viewer.role === "admin") {
        items.push({
            id: "delete",
            label: "Apagar publicação",
            icon: "trash",
            isDanger: true,
            confirmText: "Apagar esta publicação de vez? Comentários e imagens também somem. Não dá para desfazer.",
            confirmLabel: "Apagar de vez",
            successMessage: "Publicação apagada.",
            onSelect: async () => {
                const result = await deletePost(postId);
                if (result.ok) {
                    if (isDetail) {
                        router.push("/");
                    } else {
                        router.refresh();
                    }
                }
                return result;
            },
        });
    }

    return <OptionsMenu label={`Mais opções da publicação de ${authorLabel}`} items={items} />;
}
