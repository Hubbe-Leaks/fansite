import type { Metadata } from "next";
import { Button } from "@/components/Button/Button";
import "./design-system.css";

export const metadata: Metadata = {
    title: "Design system",
    description: "Tokens da marca Leaks: paleta, tipografia, contraste e botões.",
    robots: { index: false, follow: false },
};

const SWATCHES = [
    { token: "--color-primary", name: "Azul", hex: "#1268AF", role: "Destaques, filtros ativos, links e faixa do feed no tema claro", modifier: "primary", contrast: "Texto branco: 5.79:1" },
    { token: "--color-primary-hover", name: "Azul escuro", hex: "#0D5189", role: "Hover dos elementos azuis", modifier: "primary-hover", contrast: "Texto branco: 8.22:1" },
    { token: "--color-navy", name: "Azul marinho", hex: "#103B5D", role: "Texto principal do tema claro", modifier: "navy", contrast: "No branco: 11.63:1" },
    { token: "--color-secondary", name: "Laranja", hex: "#F7A21B", role: "Botão primário (CTA) e selo LEAK", modifier: "secondary", contrast: "Texto Preto: 8.05:1" },
    { token: "--color-tertiary", name: "Menta", hex: "#3DDC97", role: "Selo raro e sucesso", modifier: "tertiary", contrast: "Texto Preto: 9.43:1" },
    { token: "--color-page-black", name: "Preto da página", hex: "#020202", role: "Fundo do tema escuro", modifier: "page-black", contrast: "Branco nele: 20.75:1" },
    { token: "--color-gray-light", name: "Cinza claro", hex: "#C2C2C2", role: "Texto secundário no tema escuro", modifier: "gray-light", contrast: "No #020202: 11.65:1" },
    { token: "--color-white", name: "Branco", hex: "#FFFFFF", role: "Cards no tema claro, texto no escuro", modifier: "white", contrast: "Marinho nele: 11.63:1" },
] as const;

export default function DesignSystemPage() {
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
                        Tipografia — Montserrat (títulos) e Ubuntu (texto)
                    </h2>
                    <div className="ds-type__samples">
                        <p className="ds-type__sample ds-type__sample--lg">20px · Bold — título da página (h1)</p>
                        <p className="ds-type__sample ds-type__sample--md">16px · Bold — títulos de card e de seção, botões</p>
                        <p className="ds-type__sample">14px · Regular — texto base: posts, comentários, nomes e navegação.</p>
                        <p className="ds-type__sample ds-type__sample--xs">12px · Regular — metadados: tempo, legendas e selos</p>
                    </div>
                </div>
            </section>

            <section className="ds-buttons" aria-labelledby="ds-buttons-title">
                <div className="ds-buttons__container">
                    <h2 id="ds-buttons-title" className="ds-buttons__title">
                        Botões
                    </h2>

                    <div className="ds-buttons__group">
                        <h3 className="ds-buttons__subtitle">Primário — ação principal da tela</h3>
                        <div className="ds-buttons__row">
                            <Button variant="primary">Publicar</Button>
                            <Button variant="primary" size="small">
                                Pequeno
                            </Button>
                            <Button variant="primary" isDisabled>
                                Desativado
                            </Button>
                            <Button variant="primary" isLoading>
                                Enviando
                            </Button>
                        </div>
                    </div>

                    <div className="ds-buttons__group">
                        <h3 className="ds-buttons__subtitle">Secundário — ação alternativa</h3>
                        <div className="ds-buttons__row">
                            <Button variant="secondary">Ver atualização</Button>
                            <Button variant="secondary" size="small">
                                Pequeno
                            </Button>
                            <Button variant="secondary" isDisabled>
                                Desativado
                            </Button>
                        </div>
                    </div>

                    <div className="ds-buttons__group">
                        <h3 className="ds-buttons__subtitle">Terciário — ação discreta</h3>
                        <div className="ds-buttons__row">
                            <Button variant="tertiary">Cancelar</Button>
                            <Button variant="tertiary" size="small">
                                Responder
                            </Button>
                            <Button variant="tertiary" isDisabled>
                                Desativado
                            </Button>
                        </div>
                    </div>

                    <div className="ds-buttons__group">
                        <h3 className="ds-buttons__subtitle">Perigo — ações destrutivas (painel)</h3>
                        <div className="ds-buttons__row">
                            <Button variant="danger">Reprovar</Button>
                        </div>
                    </div>

                    <p className="ds-buttons__note">
                        Todos têm 48px de altura mínima, cantos de 10px e foco visível, nos temas escuro e claro. O primário é Laranja com
                        texto marinho (a chamada principal da tela); o secundário tem contorno azul. O estado desativado usa{" "}
                        <code>aria-disabled</code> e continua focável, para que leitores de tela anunciem o motivo.
                    </p>
                </div>
            </section>
        </>
    );
}
