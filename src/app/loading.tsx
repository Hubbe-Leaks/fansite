import { HotelLoading } from "@/components/HotelLoading/HotelLoading";
import "./loading.css";

/** Tela de carregamento entre páginas: a vista do hotel com nuvens passando e os blocos do Leaks pulando. */
export default function Loading() {
    return (
        <section className="page-loading">
            <div className="page-loading__container">
                <HotelLoading isFullPage />
            </div>
        </section>
    );
}
