import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Button, type ButtonVariant } from "@/components/Button/Button";
import "./design-system.css";

export const metadata: Metadata = {
    title: "Design system",
    description: "Tokens da marca Leaks: paleta, tipografia, contraste e botões.",
    robots: { index: false, follow: false },
};

const SWATCHES = [
    { token: "--color-primary", name: "Azul", hex: "#1268AF", role: "Destaques, filtros ativos, links e faixa do feed no tema claro", modifier: "primary", contrast: "Texto branco: 5.79:1" },
    { token: "--color-primary-hover", name: "Azul escuro", hex: "#0D5189", role: "Hover dos elementos azuis", modifier: "primary-hover", contrast: "Texto branco: 8.22:1" },
    { token: "--color-navy", name: "Azul marinho", hex: "#103B5D", role: "Faixas e fundos de destaque do tema claro", modifier: "navy", contrast: "No branco: 11.63:1" },
    { token: "--color-secondary", name: "Laranja", hex: "#F7A21B", role: "Botão primário (CTA) e selo LEAK", modifier: "secondary", contrast: "Texto Preto: 8.05:1" },
    { token: "--color-tertiary", name: "Menta", hex: "#3DDC97", role: "Selo raro e sucesso", modifier: "tertiary", contrast: "Texto Preto: 9.43:1" },
    { token: "--color-page-black", name: "Preto da página", hex: "#020202", role: "Fundo do tema escuro", modifier: "page-black", contrast: "Branco nele: 20.75:1" },
    { token: "--color-gray-light", name: "Cinza claro", hex: "#C2C2C2", role: "Texto secundário no tema escuro", modifier: "gray-light", contrast: "No #020202: 11.65:1" },
    { token: "--color-white", name: "Branco", hex: "#FFFFFF", role: "Cards no tema claro, texto no escuro", modifier: "white", contrast: "Marinho nele: 11.63:1" },
] as const;

const BUTTON_VARIANTS: { variant: ButtonVariant; title: string; hint: string; label: string }[] = [
    { variant: "primary", title: "Primário: ação principal da tela", hint: "Fundo Laranja. Hover: Laranja mais claro. Selecionado: anel escuro.", label: "Publicar" },
    { variant: "secondary", title: "Secundário: ação alternativa", hint: "Contorno azul, sem fundo. Hover: texto e borda em azul mais forte (mesmo hover dos links azuis). Selecionado: preenchido de azul.", label: "Ver atualização" },
    { variant: "tertiary", title: "Terciário: ação discreta", hint: "Só texto ou ícone, sem fundo (vale para links do header, filtros, menus e ícones de ação). Hover: azul claro. Selecionado/atual: azul da marca com sinal fixo (sublinhado, negrito ou ✓).", label: "Cancelar" },
    { variant: "danger", title: "Perigo: ações destrutivas", hint: "Fundo vermelho claro. Hover: tom mais claro. Sempre com confirmação antes.", label: "Apagar" },
];

/** Guia interno da marca: só existe no ambiente de desenvolvimento; em produção responde 404 e fica fora do Google. */
export default function DesignSystemPage() {
    if (process.env.NODE_ENV === "production") {
        notFound();
    }
    return (
        <>
            <section className="ds-intro">
                <div className="ds-intro__container">
                    <h1 className="ds-intro__title">Design system do Leaks</h1>
                    <p className="ds-intro__text">
                        Tokens em <code>src/styles/tokens.css</code>. Tema escuro em preto e cinza; tema claro em azuis (#103B5D, #1268AF,
                        #0D5189). Laranja nas chamadas nos dois. WCAG 2.2 AA: 4.5:1 para texto, 3:1 para componentes.
                    </p>
                </div>
            </section>

            <section className="ds-palette" aria-labelledby="ds-palette-title">
                <div className="ds-palette__container">
                    <h2 id="ds-palette-title" className="ds-palette__title">
                        Paleta
                    </h2>
                    <ul className="ds-palette__grid">
                        {SWATCHES.map((swatch) => (
                            <li key={swatch.token} className="ds-palette__item">
                                <span className={`ds-palette__swatch ds-palette__swatch--${swatch.modifier}`} aria-hidden="true" />
                                <div className="ds-palette__info">
                                    <strong className="ds-palette__name">{swatch.name}</strong>
                                    <span className="ds-palette__meta">{swatch.hex}</span>
                                    <span className="ds-palette__meta">{swatch.role}</span>
                                    <code className="ds-palette__token">{swatch.token}</code>
                                    <span className="ds-palette__meta">{swatch.contrast}</span>
                                </div>
                            </li>
                        ))}
                    </ul>
                    <p className="ds-palette__note">
                        Sobre o Azul o texto é branco; sobre Laranja e Menta, Preto. Como texto, o azul e o laranja trocam de tom em cada
                        tema (azul claro e Laranja no escuro; #1268AF e laranja escuro no claro) para manter o contraste.
                    </p>
                </div>
            </section>

            <section className="ds-type" aria-labelledby="ds-type-title">
                <div className="ds-type__container">
                    <h2 id="ds-type-title" className="ds-type__title">
                        Tipografia: Ubuntu (títulos e texto)
                    </h2>
                    <div className="ds-type__samples">
                        <p className="ds-type__sample ds-type__sample--lg">20px · Bold: título da página (h1)</p>
                        <p className="ds-type__sample ds-type__sample--md">16px · Bold: títulos de card e de seção, botões</p>
                        <p className="ds-type__sample">14px · Regular: texto base: posts, comentários, nomes e navegação.</p>
                        <p className="ds-type__sample ds-type__sample--xs">12px · Regular: metadados: tempo, legendas e selos</p>
                    </div>
                </div>
            </section>

            <section className="ds-buttons" aria-labelledby="ds-buttons-title">
                <div className="ds-buttons__container">
                    <h2 id="ds-buttons-title" className="ds-buttons__title">
                        Botões
                    </h2>

                    {BUTTON_VARIANTS.map((item) => (
                        <div key={item.variant} className="ds-buttons__group">
                            <h3 className="ds-buttons__subtitle">{item.title}</h3>
                            <p className="ds-buttons__hint">{item.hint}</p>
                            <div className="ds-buttons__row">
                                <Button variant={item.variant}>{item.label}</Button>
                                {item.variant !== "danger" && (
                                    <Button variant={item.variant} isSelected>
                                        Selecionado
                                    </Button>
                                )}
                                <Button variant={item.variant} isDisabled>
                                    Desativado
                                </Button>
                                <Button variant={item.variant} size="small">
                                    Pequeno
                                </Button>
                                {item.variant === "primary" && (
                                    <Button variant="primary" isLoading>
                                        Enviando
                                    </Button>
                                )}
                            </div>
                        </div>
                    ))}

                    <div className="ds-buttons__group">
                        <h3 className="ds-buttons__subtitle">Regras dos estados</h3>
                        <ul className="ds-buttons__rules">
                            <li>
                                <strong>Hover em botão com fundo</strong> (primário, perigo): muda o tom do fundo.
                            </li>
                            <li>
                                <strong>Hover em botão sem fundo</strong>: nunca ganha fundo. Secundário e links azuis ficam azul mais forte; terciário
                                (texto/ícone: header, filtros, menus, ícones de ação) fica azul claro. O selecionado/página atual usa o azul da marca e
                                um sinal fixo (sublinhado, negrito ou ✓), para hover e selecionado nunca ficarem iguais. Curtir (vermelho), super curtida (laranja) e perigo (vermelho) mantêm a cor
                                da ação.
                            </li>
                            <li>
                                <strong>Selecionado</strong>: <code>isSelected</code> (vira <code>aria-pressed</code> ou <code>aria-current</code>). Sempre tem um sinal além da cor: anel, preenchimento ou sublinhado.
                            </li>
                            <li>
                                <strong>Desativado</strong>: <code>isDisabled</code> (vira <code>aria-disabled</code>). Fica opaco, sem hover, e continua focável para o leitor de tela anunciar o motivo.
                            </li>
                        </ul>
                    </div>

                    <p className="ds-buttons__note">
                        Todos têm 48px de altura mínima, cantos de 10px (5px só em elementos pequenos) e foco visível, nos temas escuro e claro.
                    </p>
                </div>
            </section>
        </>
    );
}
