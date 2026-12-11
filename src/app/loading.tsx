import { PixelLoader } from "@/components/PixelLoader/PixelLoader";
import "./loading.css";

/** Tela de carregamento entre páginas: os blocos do Leaks pulando no meio da tela. */
export default function Loading() {
    return (
        <section className="page-loading">
            <div className="page-loading__container">
                <PixelLoader label="Carregando o hotel…" size="large" />
            </div>
        </section>
    );
}
