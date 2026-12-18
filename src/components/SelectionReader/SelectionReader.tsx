"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Icon } from "@/components/Icon/Icon";
import "./selection-reader.css";

const MAX_CHARS = 6000;
const CHUNK_SIZE = 220;
const GAP = 8;
const BUTTON_SIZE = 48;
const IGNORED_AREAS = "input, textarea, select, [contenteditable=''], [contenteditable='true'], .accessibility-dock, .selection-reader";

interface Position {
    x: number;
    y: number;
}

/** Diz se o navegador tem leitura em voz alta (Web Speech API, gratuita e embutida no navegador). */
function useSpeechSupport(): boolean {
    return useSyncExternalStore(
        () => () => {},
        () => "speechSynthesis" in window && typeof window.SpeechSynthesisUtterance === "function",
        () => false,
    );
}

/** Divide o texto em pedaços curtos, quebrando em fim de frase: o Chrome corta falas longas no meio. */
function splitIntoChunks(text: string): string[] {
    const sentences = text.match(/[^.!?…]+[.!?…]*\s*/g) ?? [text];
    const chunks: string[] = [];
    let current = "";
    for (const sentence of sentences) {
        if ((current + sentence).length > CHUNK_SIZE && current) {
            chunks.push(current.trim());
            current = "";
        }
        if (sentence.length > CHUNK_SIZE) {
            const words = sentence.split(" ");
            for (const word of words) {
                if ((current + word).length > CHUNK_SIZE && current) {
                    chunks.push(current.trim());
                    current = "";
                }
                current += `${word} `;
            }
        } else {
            current += sentence;
        }
    }
    if (current.trim()) {
        chunks.push(current.trim());
    }
    return chunks;
}

/** Idioma da leitura: o da página (o Google Tradutor troca o lang do <html> quando traduz para PT-PT ou EN). */
function readingLanguage(): string {
    const lang = document.documentElement.lang || "pt-BR";
    if (lang.toLowerCase() === "pt") {
        return "pt-BR";
    }
    return lang;
}

/** Escolhe uma voz instalada no aparelho que fale o idioma pedido (exato primeiro, depois só a língua). */
function pickVoice(lang: string): SpeechSynthesisVoice | undefined {
    const voices = window.speechSynthesis.getVoices();
    const wanted = lang.toLowerCase();
    return (
        voices.find((voice) => voice.lang.replace("_", "-").toLowerCase() === wanted) ??
        voices.find((voice) => voice.lang.toLowerCase().startsWith(wanted.slice(0, 2)))
    );
}

/** Calcula onde mostrar o botão: logo abaixo do fim da seleção (ou acima, se não couber), sempre dentro da tela. */
function positionFor(range: Range): Position | null {
    const rects = range.getClientRects();
    const last = rects.length > 0 ? rects[rects.length - 1] : range.getBoundingClientRect();
    if (!last || (last.width === 0 && last.height === 0) || last.bottom < 0 || last.top > window.innerHeight) {
        return null;
    }
    let y = last.bottom + GAP;
    if (y + BUTTON_SIZE > window.innerHeight - GAP) {
        y = last.top - BUTTON_SIZE - GAP;
    }
    const x = Math.min(window.innerWidth - BUTTON_SIZE - GAP, Math.max(GAP, last.right - BUTTON_SIZE / 2));
    return { x, y: Math.max(GAP, y) };
}

/**
 * Lê a seleção atual e devolve o trecho e o intervalo, ou nada se for vazia ou estiver num campo de formulário.
 * Palavras em maiúsculas (títulos com text-transform) viram minúsculas para a voz não soletrar letra por letra.
 */
function currentSelection(): { text: string; range: Range } | null {
    const selection = window.getSelection();
    if (!selection || selection.isCollapsed || selection.rangeCount === 0) {
        return null;
    }
    const text = selection.toString().replace(/\s+/g, " ").trim();
    if (text.length < 2) {
        return null;
    }
    const anchor = selection.anchorNode instanceof Element ? selection.anchorNode : selection.anchorNode?.parentElement;
    if (anchor?.closest(IGNORED_AREAS) || document.activeElement?.closest("input, textarea")) {
        return null;
    }
    const speakable = text.replace(/\p{Lu}{4,}/gu, (word) => word.toLowerCase()).slice(0, MAX_CHARS);
    return { text: speakable, range: selection.getRangeAt(0).cloneRange() };
}

/**
 * Leitor de texto: ao selecionar um trecho do site aparece um botão com alto-falante; ao clicar, o navegador lê em voz
 * alta (Web Speech API, sem custo e sem baixar nada). Durante a leitura o botão vira "Parar"; Esc também para.
 */
export function SelectionReader() {
    const isSupported = useSpeechSupport();
    const [position, setPosition] = useState<Position | null>(null);
    const [isSpeaking, setIsSpeaking] = useState(false);
    const rangeRef = useRef<Range | null>(null);
    const textRef = useRef("");
    const speakingRef = useRef(false);
    const generationRef = useRef(0);
    const pointerDownRef = useRef(false);

    const reposition = useCallback(() => {
        setPosition(rangeRef.current ? positionFor(rangeRef.current) : null);
    }, []);

    const stop = useCallback(() => {
        generationRef.current += 1;
        window.speechSynthesis.cancel();
        speakingRef.current = false;
        setIsSpeaking(false);
    }, []);

    const readSelection = useCallback(() => {
        const found = currentSelection();
        if (!found) {
            if (!speakingRef.current) {
                rangeRef.current = null;
                setPosition(null);
            }
            return;
        }
        rangeRef.current = found.range;
        textRef.current = found.text;
        reposition();
    }, [reposition]);

    useEffect(() => {
        if (!isSupported) {
            return;
        }
        let debounce = 0;
        let frame = 0;
        function handlePointerDown(event: PointerEvent) {
            if (!(event.target instanceof Element && event.target.closest(".selection-reader"))) {
                pointerDownRef.current = true;
            }
        }
        function handlePointerUp() {
            pointerDownRef.current = false;
            window.setTimeout(readSelection, 0);
        }
        function handleSelectionChange() {
            window.clearTimeout(debounce);
            debounce = window.setTimeout(() => {
                if (!pointerDownRef.current) {
                    readSelection();
                }
            }, 250);
        }
        function handleViewportChange() {
            cancelAnimationFrame(frame);
            frame = requestAnimationFrame(reposition);
        }
        function handleKey(event: KeyboardEvent) {
            if (event.key === "Escape" && speakingRef.current) {
                stop();
            }
        }
        document.addEventListener("pointerdown", handlePointerDown);
        document.addEventListener("pointerup", handlePointerUp);
        document.addEventListener("selectionchange", handleSelectionChange);
        document.addEventListener("keydown", handleKey);
        window.addEventListener("scroll", handleViewportChange, { passive: true, capture: true });
        window.addEventListener("resize", handleViewportChange);
        return () => {
            window.clearTimeout(debounce);
            cancelAnimationFrame(frame);
            document.removeEventListener("pointerdown", handlePointerDown);
            document.removeEventListener("pointerup", handlePointerUp);
            document.removeEventListener("selectionchange", handleSelectionChange);
            document.removeEventListener("keydown", handleKey);
            window.removeEventListener("scroll", handleViewportChange, { capture: true });
            window.removeEventListener("resize", handleViewportChange);
            window.speechSynthesis.cancel();
        };
    }, [isSupported, readSelection, reposition, stop]);

    function speak() {
        const synth = window.speechSynthesis;
        synth.cancel();
        const generation = generationRef.current + 1;
        generationRef.current = generation;
        const lang = readingLanguage();
        const voice = pickVoice(lang);
        const chunks = splitIntoChunks(textRef.current);
        const finish = () => {
            if (generationRef.current !== generation) {
                return;
            }
            speakingRef.current = false;
            setIsSpeaking(false);
            readSelection();
        };
        chunks.forEach((chunk, index) => {
            const utterance = new SpeechSynthesisUtterance(chunk);
            utterance.lang = lang;
            if (voice) {
                utterance.voice = voice;
            }
            if (index === chunks.length - 1) {
                utterance.onend = finish;
            }
            utterance.onerror = finish;
            synth.speak(utterance);
        });
        speakingRef.current = true;
        setIsSpeaking(true);
    }

    if (!isSupported || !position) {
        return null;
    }

    const label = isSpeaking ? "Parar leitura" : "Ouvir texto selecionado";

    return (
        <div className="selection-reader" style={{ transform: `translate(${position.x}px, ${position.y}px)` }}>
            <button
                type="button"
                className={isSpeaking ? "selection-reader__button selection-reader__button--speaking" : "selection-reader__button"}
                aria-label={label}
                data-tooltip={label}
                data-tooltip-position="bottom"
                onPointerDown={(event) => event.preventDefault()}
                onMouseDown={(event) => event.preventDefault()}
                onClick={isSpeaking ? stop : speak}
            >
                <Icon name={isSpeaking ? "stop" : "volume"} size={20} />
            </button>
        </div>
    );
}
