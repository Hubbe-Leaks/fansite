import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { Icon, type IconName } from "@/components/Icon/Icon";
import { MAX_IMAGE_SIZE_MB, MAX_IMAGES_PER_POST, REJECTION_REASON_LABELS, SANCTION_REASON_LABELS } from "@/lib/constants";
import { SEVERE_REASONS, WARNING_ACTIVE_DAYS } from "@/lib/sanctions";
import { requireStaff } from "../requireStaff";
import "./guide.css";

export const metadata: Metadata = { title: "Guia do painel" };

type Access = "staff" | "admin" | "owner";

interface GuideTopic {
    id: string;
    title: string;
    icon: IconName;
    access: Access;
    href?: string;
    summary: string;
    steps: ReactNode[];
    notes?: ReactNode[];
}

const ACCESS_LABELS: Record<Access, string> = {
    staff: "Toda a equipe",
    admin: "Só admin",
    owner: "Só a conta oficial Leaks",
};

const severeList = SEVERE_REASONS.map((reason) => SANCTION_REASON_LABELS[reason].toLowerCase()).join(", ");

const TOPICS: GuideTopic[] = [
    {
        id: "publicar",
        title: "Publicar como equipe",
        icon: "edit",
        access: "staff",
        href: "/",
        summary: "Publicação de quem é da equipe vai direto para o feed, sem passar pela fila.",
        steps: [
            "No feed, escreva no campo “O que está rolando no hotel?”.",
            "Escolha a categoria e, se quiser, adicione imagens ou uma enquete.",
            <>
                Clique em <strong>Publicar como @seu-nick</strong>. O aviso “Publicado!” traz o link para ver o post no ar.
            </>,
        ],
        notes: ["Publicações anônimas continuam indo para a fila, mesmo feitas por alguém da equipe."],
    },
    {
        id: "fila",
        title: "Aprovar ou reprovar publicações",
        icon: "inbox",
        access: "staff",
        href: "/panel",
        summary: "Toda publicação de membro ou anônima espera aqui. O número laranja no menu mostra quantas faltam.",
        steps: [
            <>
                Abra <strong>Fila de publicações</strong> e leia o texto, as imagens e a categoria.
            </>,
            <>
                Está tudo certo? Clique em <strong>Aprovar</strong>.
            </>,
            <>
                Precisa só de um ajuste (um erro de digitação, um dado pessoal no meio do texto)? Use <strong>Aprovar com ajustes</strong>,
                corrija o texto e confirme. Fica registrado que houve edição.
            </>,
            <>
                Não pode ir ao ar? Clique em <strong>Reprovar</strong> e escolha o motivo:{" "}
                {Object.values(REJECTION_REASON_LABELS).join(", ").toLowerCase()}. A pessoa recebe o motivo e como corrigir.
            </>,
        ],
        notes: [
            <>
                Errou? O botão <strong>Desfazer</strong> aparece logo após a decisão e vale por 10 minutos, só para decisões suas.
            </>,
            "Nas publicações anônimas ninguém da equipe vê quem publicou: esse dado não existe no sistema.",
        ],
    },
    {
        id: "denuncias",
        title: "Resolver denúncias",
        icon: "flag",
        access: "staff",
        href: "/panel/reports",
        summary: "Publicações e comentários que a comunidade marcou. Com três denúncias o comentário fica escondido até alguém revisar.",
        steps: [
            <>
                Abra <strong>Denúncias</strong>. Primeiro vêm as publicações, depois os comentários.
            </>,
            <>
                Comentário: <strong>Remover comentário</strong> se quebra as regras, ou <strong>Restaurar</strong> se a denúncia não procede (ele
                volta a aparecer).
            </>,
            <>
                Publicação: <strong>Manter publicação</strong> arquiva as denúncias. <strong>Apagar publicação</strong> é só para admin e pede
                confirmação, porque apaga de vez, com comentários e imagens.
            </>,
            <>
                Se a pessoa quebrou uma regra, aplique também uma punição (veja <a href="#punicoes">Punir uma conta</a>).
            </>,
        ],
    },
    {
        id: "punicoes",
        title: "Punir uma conta",
        icon: "shield",
        access: "staff",
        href: "/panel/sanctions",
        summary: `A escada é aviso → advertência (conta por ${WARNING_ACTIVE_DAYS} dias) → suspensão de 3 ou 7 dias → banimento.`,
        steps: [
            <>
                Em <strong>Punições</strong>, busque a pessoa pelo apelido e abra a conta.
            </>,
            "Confira o histórico e o “Próximo degrau sugerido”: o painel calcula pelo que já aconteceu antes.",
            <>
                Escolha o degrau, o motivo ({Object.values(SANCTION_REASON_LABELS).join(", ").toLowerCase()}) e escreva o que aconteceu. A pessoa
                recebe um aviso com o motivo.
            </>,
        ],
        notes: [
            `Motivos graves (${severeList}) podem pular a escada.`,
            "Editor aplica aviso, advertência e suspensão de 3 dias. Suspensão de 7 dias, banimento e desfazer punição são só de admin.",
            "Contas da equipe não podem ser punidas. A conta oficial precisa retirar o acesso ao painel antes.",
        ],
    },
    {
        id: "leak",
        title: "Publicar um post LEAK",
        icon: "sparkle",
        access: "owner",
        href: "/panel/leaks",
        summary: "Novidade que ainda não saiu no hotel, publicada pelo perfil Leaks com o selo LEAK.",
        steps: [
            "Em Posts LEAK, preencha a manchete (até 120 caracteres) e o texto.",
            `Adicione até ${MAX_IMAGES_PER_POST} imagens de ${MAX_IMAGE_SIZE_MB} MB, se tiver.`,
            <>
                Deixe <strong>Publicar em</strong> vazio para ir ao ar agora, ou escolha data e hora para agendar. O botão muda de{" "}
                <strong>Publicar leak</strong> para <strong>Agendar leak</strong>.
            </>,
            "Opcional: ligue o teaser (imagem desfocada com contagem regressiva até a revelação) e marque a data no calendário da home.",
        ],
        notes: ["Com teaser, a data só aparece no calendário depois da revelação."],
    },
    {
        id: "equipe",
        title: "Montar a equipe",
        icon: "people",
        access: "owner",
        href: "/panel/team",
        summary: "Quem tem acesso ao painel e com qual papel.",
        steps: [
            "Em Equipe, busque a pessoa pelo apelido.",
            <>
                Clique em <strong>Tornar editor</strong> ou <strong>Tornar admin</strong> e confirme.
            </>,
            <>
                Para tirar alguém, use <strong>Retirar acesso</strong>. A pessoa volta a ser membro.
            </>,
        ],
    },
    {
        id: "registro",
        title: "Conferir o registro",
        icon: "clock",
        access: "staff",
        href: "/panel/log",
        summary: "Quem aprovou, apagou, puniu, baniu ou mudou o acesso da equipe, e quando.",
        steps: [
            "Abra Registro para ver as ações mais recentes da equipe.",
            "O número no menu mostra ações novas desde a última vez que você abriu o registro.",
        ],
        notes: ["Publicações anônimas aparecem sem autor também no registro."],
    },
];

const PERMISSIONS: { label: string; editor: boolean; admin: boolean; owner: boolean }[] = [
    { label: "Aprovar, ajustar e reprovar publicações", editor: true, admin: true, owner: true },
    { label: "Remover e restaurar comentários denunciados", editor: true, admin: true, owner: true },
    { label: "Apagar publicação denunciada", editor: false, admin: true, owner: true },
    { label: "Aviso, advertência e suspensão de 3 dias", editor: true, admin: true, owner: true },
    { label: "Suspensão de 7 dias e banimento", editor: false, admin: true, owner: true },
    { label: "Desfazer punição", editor: false, admin: true, owner: true },
    { label: "Publicar posts LEAK", editor: false, admin: false, owner: true },
    { label: "Dar e retirar acesso à equipe", editor: false, admin: false, owner: true },
];

/** Diz se a pessoa logada pode usar o recurso descrito no tópico. */
function canAccess(access: Access, isAdmin: boolean, isOwner: boolean): boolean {
    return access === "staff" || (access === "admin" && isAdmin) || (access === "owner" && isOwner);
}

/** Célula da tabela de permissões: ícone e texto, para o "pode" não depender só da cor. */
function PermissionCell({ allowed }: { allowed: boolean }) {
    return (
        <td className={allowed ? "panel-guide__cell panel-guide__cell--allowed" : "panel-guide__cell"}>
            <span className="panel-guide__permission">
                <Icon name={allowed ? "check" : "close"} size={16} />
                {allowed ? "Pode" : "Não"}
            </span>
        </td>
    );
}

export default async function PanelGuidePage() {
    const viewer = await requireStaff();
    const isAdmin = viewer.role === "admin";
    const topics = TOPICS.filter((topic) => canAccess(topic.access, isAdmin, viewer.isOwner));

    return (
        <>
            <div className="panel__intro">
                <h1 className="panel__title">Guia do painel</h1>
                <p className="panel__description">
                    Passo a passo de tudo o que você pode fazer com o seu acesso. No fim, a tabela mostra o que cada papel da equipe pode fazer.
                </p>
            </div>

            <nav className="panel-guide__index" aria-label="Tópicos do guia">
                <ul className="panel-guide__index-list">
                    {topics.map((topic) => (
                        <li key={topic.id} className="panel-guide__index-item">
                            <a className="panel-guide__index-link" href={`#${topic.id}`}>
                                <Icon name={topic.icon} size={20} className="panel-guide__index-icon" />
                                {topic.title}
                            </a>
                        </li>
                    ))}
                </ul>
            </nav>

            {topics.map((topic) => (
                <section key={topic.id} id={topic.id} className="panel-guide__topic" aria-labelledby={`${topic.id}-title`}>
                    <div className="panel-guide__topic-header">
                        <span className="panel-guide__topic-icon">
                            <Icon name={topic.icon} size={22} />
                        </span>
                        <div className="panel-guide__topic-heading">
                            <h2 id={`${topic.id}-title`} className="panel__subtitle">
                                {topic.title}
                            </h2>
                            <p className="panel-guide__access">{ACCESS_LABELS[topic.access]}</p>
                        </div>
                    </div>
                    <p className="panel-guide__summary">{topic.summary}</p>
                    <ol className="panel-guide__steps">
                        {topic.steps.map((step, index) => (
                            <li key={index} className="panel-guide__step">
                                {step}
                            </li>
                        ))}
                    </ol>
                    {topic.notes && (
                        <ul className="panel-guide__notes">
                            {topic.notes.map((note, index) => (
                                <li key={index} className="panel-guide__note">
                                    <Icon name="info" size={16} className="panel-guide__note-icon" />
                                    <span>{note}</span>
                                </li>
                            ))}
                        </ul>
                    )}
                    {topic.href && (
                        <Link className="panel-guide__go" href={topic.href}>
                            Ir para {topic.title.toLowerCase()}
                            <Icon name="chevron" size={16} />
                        </Link>
                    )}
                </section>
            ))}

            <section className="panel-guide__topic" aria-labelledby="permissoes-title">
                <h2 id="permissoes-title" className="panel__subtitle">
                    Quem pode o quê
                </h2>
                <div className="panel-guide__table-wrap">
                    <table className="panel-guide__table">
                        <thead>
                            <tr>
                                <th className="panel-guide__head" scope="col">
                                    Ação
                                </th>
                                <th className="panel-guide__head" scope="col">
                                    Editor
                                </th>
                                <th className="panel-guide__head" scope="col">
                                    Admin
                                </th>
                                <th className="panel-guide__head" scope="col">
                                    Conta oficial
                                </th>
                            </tr>
                        </thead>
                        <tbody>
                            {PERMISSIONS.map((row) => (
                                <tr key={row.label}>
                                    <th className="panel-guide__row-head" scope="row">
                                        {row.label}
                                    </th>
                                    <PermissionCell allowed={row.editor} />
                                    <PermissionCell allowed={row.admin} />
                                    <PermissionCell allowed={row.owner} />
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </section>
        </>
    );
}
