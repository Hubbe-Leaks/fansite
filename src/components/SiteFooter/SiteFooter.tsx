import Link from "next/link";
import { Icon } from "@/components/Icon/Icon";
import { CATEGORY_LABELS, HABBUG_URL, SITE_TAGLINE, SOCIAL_LINKS } from "@/lib/constants";
import "./site-footer.css";

const COLUMNS: { title: string; links: { href: string; label: string }[] }[] = [
    {
        title: "Feed",
        links: [
            { href: "/", label: "Início" },
            { href: "/?category=rare", label: CATEGORY_LABELS.rare },
            { href: "/?category=event", label: CATEGORY_LABELS.event },
            { href: "/?category=featured_room", label: CATEGORY_LABELS.featured_room },
        ],
    },
    {
        title: "Comunidade",
        links: [
            { href: "/faq", label: "Infos e FAQ" },
            { href: "/faq?topic=rules", label: "Regras da comunidade" },
            { href: "/track", label: "Acompanhar publicação" },
        ],
    },
    {
        title: "Privacidade",
        links: [
            { href: "/privacy", label: "Política de Privacidade" },
            { href: "/faq?topic=anonymity", label: "Como garantimos o anonimato" },
            { href: "/settings", label: "Meus dados" },
        ],
    },
];

export function SiteFooter() {
    const year = new Date().getFullYear();
    const socials = SOCIAL_LINKS.filter((social) => social.href);

    return (
        <footer className="site-footer">
            <div className="site-footer__container">
                <div className="site-footer__top">
                    <div className="site-footer__brand">
                        <Link className="site-footer__logo-link" href="/" aria-label="Leaks, página inicial">
                            {/* eslint-disable-next-line @next/next/no-img-element -- já otimizado em WebP */}
                            <img
                                className="site-footer__logo"
                                src="/brand/logo-160.webp"
                                srcSet="/brand/logo-160.webp 1x, /brand/logo-320.webp 2x"
                                width={160}
                                height={74}
                                alt=""
                                loading="lazy"
                                decoding="async"
                            />
                        </Link>
                        <p className="site-footer__tagline">{SITE_TAGLINE}</p>
                        <ul className="site-footer__facts">
                            <li className="site-footer__fact">
                                <Icon name="mask" size={20} className="site-footer__fact-icon" />
                                Publique com perfil ou como Anônimo
                            </li>
                            <li className="site-footer__fact">
                                <Icon name="check" size={20} className="site-footer__fact-icon" />
                                Toda publicação passa pela equipe
                            </li>
                            <li className="site-footer__fact">
                                <Icon name="star" size={20} className="site-footer__fact-icon" />
                                Insígnias e recompensas, nada é vendido
                            </li>
                        </ul>
                    </div>

                    {COLUMNS.map((column) => (
                        <nav key={column.title} className="site-footer__column" aria-labelledby={`footer-${column.title}`}>
                            <h2 id={`footer-${column.title}`} className="site-footer__column-title">
                                {column.title}
                            </h2>
                            <ul className="site-footer__links">
                                {column.links.map((link) => (
                                    <li key={link.href}>
                                        <Link className="site-footer__link" href={link.href}>
                                            {link.label}
                                        </Link>
                                    </li>
                                ))}
                            </ul>
                        </nav>
                    ))}
                </div>

                <div className="site-footer__bottom">
                    <div className="site-footer__legal">
                        <p className="site-footer__disclaimer">
                            Leaks é o fansite oficial do{" "}
                            {HABBUG_URL ? (
                                <a className="site-footer__disclaimer-link" href={HABBUG_URL} target="_blank" rel="noopener noreferrer">
                                    Hotel Habbug
                                    <span className="visually-hidden"> (abre em nova aba)</span>
                                </a>
                            ) : (
                                "Hotel Habbug"
                            )}
                            , feito pela comunidade.
                        </p>
                        <p className="site-footer__copyright">© {year} Leaks. Feito pela comunidade, para a comunidade.</p>
                        <p className="site-footer__credit">
                            Desenvolvido por{" "}
                            <span className="site-footer__credit-name" translate="no">
                                @itstfs
                            </span>
                        </p>
                    </div>
                    {socials.length > 0 && (
                        <ul className="site-footer__socials" aria-label="Redes do Leaks">
                            {socials.map((social) => (
                                <li key={social.network}>
                                    <a
                                        className="site-footer__social"
                                        href={social.href}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        aria-label={`${social.label} do Leaks (abre em nova aba)`}
                                    >
                                        <Icon name={social.network} />
                                    </a>
                                </li>
                            ))}
                        </ul>
                    )}
                </div>
            </div>
        </footer>
    );
}
