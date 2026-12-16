import Link from "next/link";
import { Icon } from "@/components/Icon/Icon";
import { formatDateTime } from "@/lib/format";
import "./suspension-banner.css";

/** Faixa abaixo do cabeçalho para quem está suspenso: até quando vale e o que não dá para fazer (com link para as regras). */
export function SuspensionBanner({ until }: { until: string }) {
    return (
        <section className="suspension-banner" aria-label="Conta suspensa">
            <div className="suspension-banner__container">
                <Icon name="lock" size={20} className="suspension-banner__icon" />
                <p className="suspension-banner__text">
                    <strong className="suspension-banner__title">Sua conta está suspensa até {formatDateTime(until)}.</strong> Você pode ler o site, mas não
                    pode comentar, curtir, repostar, votar nem publicar com seu perfil.{" "}
                    <Link className="suspension-banner__link" href="/faq?topic=rules">
                        Ver as regras
                    </Link>
                </p>
            </div>
        </section>
    );
}
