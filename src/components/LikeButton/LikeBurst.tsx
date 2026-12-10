import type { CSSProperties } from "react";
import { Icon } from "@/components/Icon/Icon";
import { SUPER_LIKE_LOOKS } from "@/lib/constants";
import type { LikeStyle } from "@/types";

const PARTICLES = 8;
type Direction = "around" | "up";
const CONFETTI_CLASSES = ["like-burst__confetti--primary", "like-burst__confetti--secondary", "like-burst__confetti--tertiary"];

/**
 * Explosão da super curtida: partículas saem do coração e somem (< 1s, uma vez por montagem).
 * Só anima transform/opacity. Com "reduzir movimento" ativado, as partículas só aparecem e somem, sem voar.
 * Para tocar de novo, o pai troca a `key`.
 */
export function LikeBurst({ style, direction = "around" }: { style: Exclude<LikeStyle, "default">; direction?: Direction }) {
    const { particle } = SUPER_LIKE_LOOKS[style];
    const count = direction === "up" ? 18 : PARTICLES;

    return (
        <span className={`like-burst like-burst--${style.replace("_", "-")} like-burst--${direction}`} aria-hidden="true">
            {Array.from({ length: count }, (_, index) => {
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
