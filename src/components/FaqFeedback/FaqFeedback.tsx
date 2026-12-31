"use client";

import { useEffect, useState, useTransition } from "react";
import { sendFaqFeedback } from "@/app/actions/faq";
import { Icon } from "@/components/Icon/Icon";
import "./faq-feedback.css";

const STORAGE_KEY = "leaks_faq_feedback";

/** Lê os votos já dados neste navegador (só para mostrar qual botão está marcado). */
function readVotes(): Record<string, boolean> {
    try {
        return JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "{}") as Record<string, boolean>;
    } catch {
        return {};
    }
}

/**
 * "Esta resposta foi útil?" com Sim e Não. O voto vai para o banco (um por pessoa e pergunta) e fica marcado
 * neste navegador; clicar no outro botão troca o voto. Um aviso confirma o envio para o leitor de tela.
 */
export function FaqFeedback({ faqId }: { faqId: string }) {
    const [vote, setVote] = useState<boolean | null>(null);
    const [message, setMessage] = useState("");
    const [isPending, startTransition] = useTransition();

    useEffect(() => {
        const saved = readVotes()[faqId];
        if (typeof saved === "boolean") {
            setVote(saved);
        }
    }, [faqId]);

    function send(helpful: boolean) {
        if (isPending || vote === helpful) {
            return;
        }
        const previous = vote;
        setVote(helpful);
        startTransition(async () => {
            const result = await sendFaqFeedback(faqId, helpful);
            if (!result.ok) {
                setVote(previous);
                setMessage(result.error ?? "Não foi possível enviar agora.");
                return;
            }
            localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...readVotes(), [faqId]: helpful }));
            setMessage(helpful ? "Obrigado! Que bom que ajudou." : "Obrigado! Vamos melhorar esta resposta.");
        });
    }

    return (
        <div className="faq-feedback">
            <span className="faq-feedback__question" id={`${faqId}-feedback`}>
                Esta resposta foi útil?
            </span>
            <div className="faq-feedback__options" role="group" aria-labelledby={`${faqId}-feedback`}>
                <button
                    type="button"
                    className={vote === true ? "faq-feedback__button faq-feedback__button--chosen" : "faq-feedback__button"}
                    aria-pressed={vote === true}
                    onClick={() => send(true)}
                >
                    <Icon name="thumb-up" size={16} />
                    Sim
                </button>
                <button
                    type="button"
                    className={vote === false ? "faq-feedback__button faq-feedback__button--chosen" : "faq-feedback__button"}
                    aria-pressed={vote === false}
                    onClick={() => send(false)}
                >
                    <Icon name="thumb-down" size={16} />
                    Não
                </button>
            </div>
            <p className="faq-feedback__status" role="status">
                {message}
            </p>
        </div>
    );
}
