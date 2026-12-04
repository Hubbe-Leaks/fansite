import type { CSSProperties } from "react";
import { Icon } from "@/components/Icon/Icon";
import { SUPER_LIKE_LOOKS } from "@/lib/constants";
import type { LikeStyle } from "@/types";

const PARTICLES = 8;
/** "up": leque para cima (botão Super, como as super reações do Discord); "around": círculo (coração). */
type Direction = "around" | "up";
/** Confete nas cores da marca: azul, laranja e menta. */
const CONFETTI_CLASSES = ["like-burst__confetti--primary", "like-burst__confetti--secondary", "like-burst__confetti--tertiary"];

/**
 * Explosão da super curtida: partículas saem do coração e somem (< 1s, uma vez por montagem).
 * Só anima transform/opacity. Com "reduzir movimento" ativado, as partículas só aparecem e somem, sem voar.
 * Para tocar de novo, o pai troca a `key`.
 */
export function LikeBurst({ style, direction = "around" }: { style: Exclude<LikeStyle, "default">; direction?: Direction }) {
    const { particle } = SUPER_LIKE_LOOKS[style];
    // A do botão Super é a "grande": mais partículas, sempre misturando o ícone do estilo com confete da marca.
    const count = direction === "up" ? 18 : PARTICLES;

    return (
        <span className={`like-burst like-burst--${style.replace("_", "-")} like-burst--${direction}`} aria-hidden="true">
            {Array.from({ length: count }, (_, index) => {
                // Para cima: ângulos de -75° a 75° em volta do "norte", distâncias variadas.
                const angle = direction === "up" ? -75 + (150 / (count - 1)) * index : (360 / count) * index + (index % 2 ? 12 : 0);
                const distance = direction === "up" ? 44 + (index % 4) * 12 : index % 2 ? 22 : 30;
                const position = {
                    "--burst-angle": `${angle}deg`,
                    "--burst-distance": `${distance}px`,
                    "--burst-delay": `${(index % 4) * 35}ms`,
                    "--burst-spin": `${index % 2 ? 160 : -160}deg`,
                } as CSSProperties;
                return (
                    <span key={index} className={`like-burst__particle like-burst__particle--${direction}`} style={position}>
                        {particle === "confetti" || (direction === "up" && index % 2 === 1) ? (
                            <span className={`like-burst__confetti ${CONFETTI_CLASSES[index % CONFETTI_CLASSES.length]}`} />
                        ) : (
                            <Icon name={particle} size={direction === "up" ? 16 : 10} filled />
                        )}
                    </span>
                );
            })}
        </span>
    );
}
