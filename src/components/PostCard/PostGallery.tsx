"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { Icon } from "@/components/Icon/Icon";
import type { PostImage } from "@/types";
import "./post-gallery.css";

interface PostGalleryProps {
    images: PostImage[];
    isTeaser: boolean;
    isAboveFold: boolean;
}

const VISIBLE = 4;

/** Grade de até 4 imagens do post; clicar abre o visualizador em tela cheia com todas (setas, contador, Esc fecha). */
export function PostGallery({ images, isTeaser, isAboveFold }: PostGalleryProps) {
    const dialogRef = useRef<HTMLDialogElement>(null);
    const [current, setCurrent] = useState<number | null>(null);
    const visible = images.slice(0, VISIBLE);
    const extra = images.length - visible.length;

    useEffect(() => {
        const dialog = dialogRef.current;
        if (!dialog) {
            return;
        }
        if (current !== null && !dialog.open) {
            dialog.showModal();
        }
        if (current === null && dialog.open) {
            dialog.close();
        }
    }, [current]);

    function step(delta: number) {
        setCurrent((index) => (index === null ? index : (index + delta + images.length) % images.length));
    }

    const shown = current === null ? null : images[current];

    return (
        <>
            <ul className={`post-card__gallery post-card__gallery--${visible.length}`}>
                {visible.map((image, index) => {
                    const isLast = extra > 0 && index === visible.length - 1;
                    const picture = (
                        <Image
                            className={`post-card__image${isTeaser ? " post-card__image--teaser" : ""}`}
                            src={image.url}
                            width={image.width}
                            height={image.height}
                            alt={isTeaser ? "Imagem escondida até a revelação" : image.alt}
                            sizes={visible.length === 1 ? "(min-width: 768px) 360px, 80vw" : "(min-width: 768px) 180px, 40vw"}
                            preload={isAboveFold && index === 0}
                            loading={isAboveFold && index === 0 ? "eager" : "lazy"}
                        />
                    );
                    return (
                        <li key={image.id} className="post-card__media">
                            {isTeaser ? (
                                picture
                            ) : (
                                <button
                                    type="button"
                                    className="post-card__media-button"
                                    onClick={() => setCurrent(index)}
                                    aria-label={isLast ? `Ver imagem ${index + 1} e mais ${extra}` : `Ampliar imagem ${index + 1} de ${images.length}`}
                                >
                                    {picture}
                                    {isLast && <span className="post-card__more">+{extra}</span>}
                                </button>
                            )}
                        </li>
                    );
                })}
            </ul>

            {!isTeaser && (
            <dialog
                ref={dialogRef}
                className="lightbox"
                aria-label="Imagens da publicação"
                onClose={() => setCurrent(null)}
                onClick={(event) => event.target === event.currentTarget && setCurrent(null)}
                onKeyDown={(event) => {
                    if (event.key === "ArrowRight") {
                        step(1);
                    }
                    if (event.key === "ArrowLeft") {
                        step(-1);
                    }
                }}
            >
                {shown && (
                    <div className="lightbox__content">
                        <div className="lightbox__bar">
                            <p className="lightbox__counter" aria-live="polite">
                                {(current ?? 0) + 1} de {images.length}
                            </p>
                            <button type="button" className="lightbox__close" onClick={() => setCurrent(null)} aria-label="Fechar">
                                <Icon name="close" size={22} />
                            </button>
                        </div>
                        <div className="lightbox__stage">
                            {images.length > 1 && (
                                <button type="button" className="lightbox__nav lightbox__nav--prev" onClick={() => step(-1)} aria-label="Imagem anterior">
                                    <Icon name="chevron" size={28} />
                                </button>
                            )}
                            <Image className="lightbox__image" src={shown.url} width={shown.width} height={shown.height} alt={shown.alt} sizes="90vw" />
                            {images.length > 1 && (
                                <button type="button" className="lightbox__nav" onClick={() => step(1)} aria-label="Próxima imagem">
                                    <Icon name="chevron" size={28} />
                                </button>
                            )}
                        </div>
                    </div>
                )}
            </dialog>
            )}
        </>
    );
}
