"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { flushSync } from "react-dom";
import { submitProfilePost } from "@/app/actions/posts";
import { Avatar } from "@/components/Avatar/Avatar";
import { Button } from "@/components/Button/Button";
import { Icon } from "@/components/Icon/Icon";
import { NickName } from "@/components/NickName/NickName";
import { QuotedPost } from "@/components/QuotedPost/QuotedPost";
import { Tag } from "@/components/Tag/Tag";
import { Turnstile } from "@/components/Turnstile/Turnstile";
import { CATEGORIES, CATEGORY_LABELS, MAX_IMAGE_SIZE_MB, MAX_IMAGES_PER_POST } from "@/lib/constants";
import type { PostCategory, PublishMode, QuotedPostSummary, SubmitResult, Viewer } from "@/types";
import "./post-composer.css";

interface PostComposerProps {
    viewer: Viewer | null;
    replyTo?: QuotedPostSummary | null;
}

interface SelectedImage {
    id: string;
    file: File;
    previewUrl: string;
}

type Outcome = { kind: "profile" } | { kind: "anonymous"; trackingCode: string };

const DEVICE_TOKEN_KEY = "leaks_device_token";
/** Chave pública do Cloudflare Turnstile (gratuito). Vazia = sem verificação (modo de exemplo). */
const TURNSTILE_SITE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY ?? "";

/** Token aleatório do dispositivo para o limite de envios anônimos. Não contém IP nem conta. */
function getDeviceToken(): string {
    let token = window.localStorage.getItem(DEVICE_TOKEN_KEY);
    if (!token) {
        token = crypto.randomUUID();
        window.localStorage.setItem(DEVICE_TOKEN_KEY, token);
    }
    return token;
}

async function submitAnonymous(formData: FormData): Promise<SubmitResult> {
    // credentials: "omit" — a publicação anônima nunca leva os cookies de login.
    const response = await fetch("/api/anonymous-posts", {
        method: "POST",
        body: formData,
        credentials: "omit",
        headers: { "X-Device-Token": getDeviceToken() },
    });
    return (await response.json()) as SubmitResult;
}

export function PostComposer({ viewer, replyTo = null }: PostComposerProps) {
    // A chave remonta o formulário depois de cada envio: a escolha nunca é lembrada.
    const [formKey, setFormKey] = useState(0);
    const [outcome, setOutcome] = useState<Outcome | null>(null);

    return (
        <div className="post-composer">
            {outcome && <ComposerSuccess outcome={outcome} onDismiss={() => setOutcome(null)} />}
            <ComposerForm
                key={formKey}
                viewer={viewer}
                replyTo={replyTo}
                onSubmitted={(result) => {
                    setOutcome(result);
                    setFormKey((value) => value + 1);
                }}
            />
        </div>
    );
}

function ComposerSuccess({ outcome, onDismiss }: { outcome: Outcome; onDismiss: () => void }) {
    const ref = useRef<HTMLDivElement>(null);

    useEffect(() => {
        ref.current?.focus();
    }, []);

    return (
        <div ref={ref} className="post-composer__success" role="status" tabIndex={-1}>
            <Icon name="check" size={24} />
            <div className="post-composer__success-content">
                <p className="post-composer__success-title">Recebemos sua publicação!</p>
                {outcome.kind === "anonymous" ? (
                    <>
                        <p className="post-composer__success-text">
                            Ela vai para a fila da equipe. Use este código para{" "}
                            <Link className="post-composer__success-link" href="/track">
                                acompanhar a aprovação
                            </Link>
                            :
                        </p>
                        {/* Código em caixa própria, grande e selecionável, para ser fácil de copiar ou fotografar. */}
                        <p className="post-composer__code">{outcome.trackingCode}</p>
                        {/* Aviso em contraste invertido: o código não fica salvo e não tem como ser recuperado. */}
                        <p className="post-composer__warning">
                            <Icon name="lock" size={20} className="post-composer__warning-icon" />
                            <span>
                                <strong className="post-composer__warning-title">Guarde este código agora: não dá para recuperar.</strong> Ele não fica
                                salvo em lugar nenhum. Anote ou tire um print antes de fechar este aviso.
                            </span>
                        </p>
                    </>
                ) : (
                    <p className="post-composer__success-text">
                        Ela vai para a fila da equipe. Você recebe um aviso quando for aprovada ou reprovada.
                    </p>
                )}
            </div>
            <button type="button" className="post-composer__dismiss" onClick={onDismiss} aria-label="Fechar aviso">
                <Icon name="close" />
            </button>
        </div>
    );
}

interface ComposerFormProps {
    viewer: Viewer | null;
    replyTo: QuotedPostSummary | null;
    onSubmitted: (outcome: Outcome) => void;
}

function ComposerForm({ viewer, replyTo, onSubmitted }: ComposerFormProps) {
    const uid = useId();
    const ids = {
        body: `${uid}-body`,
        bodyError: `${uid}-body-error`,
        category: `${uid}-category`,
        categoryError: `${uid}-category-error`,
        images: `${uid}-images`,
        imagesHint: `${uid}-images-hint`,
        modeLegend: `${uid}-mode-legend`,
        submitHint: `${uid}-submit-hint`,
        form: `${uid}-form`,
    };

    // Começa recolhido para não ocupar a tela de quem só quer navegar; respostas já abrem expandidas.
    const [isExpanded, setIsExpanded] = useState(replyTo !== null);
    const triggerRef = useRef<HTMLButtonElement>(null);

    const [body, setBody] = useState("");
    const [category, setCategory] = useState<PostCategory | "">("");
    const [images, setImages] = useState<SelectedImage[]>([]);
    const [mode, setMode] = useState<PublishMode | null>(null);
    const [errors, setErrors] = useState<{ body?: string; category?: string; images?: string; form?: string }>({});
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [turnstileToken, setTurnstileToken] = useState<string | null>(null);
    const [turnstileReset, setTurnstileReset] = useState(0);
    const fileInputRef = useRef<HTMLInputElement>(null);

    // Libera as URLs de prévia ao desmontar.
    const imagesRef = useRef(images);
    imagesRef.current = images;
    useEffect(() => () => imagesRef.current.forEach((image) => URL.revokeObjectURL(image.previewUrl)), []);

    const submitLabel =
        mode === "anonymous" ? "Publicar como Anônimo" : mode === "profile" && viewer ? `Publicar como @${viewer.nickname}` : "Publicar";

    function handleFiles(fileList: FileList | null) {
        if (!fileList) {
            return;
        }
        const incoming = Array.from(fileList);
        const tooBig = incoming.filter((file) => file.size > MAX_IMAGE_SIZE_MB * 1024 * 1024);
        const accepted = incoming
            .filter((file) => file.type.startsWith("image/") && file.size <= MAX_IMAGE_SIZE_MB * 1024 * 1024)
            .slice(0, MAX_IMAGES_PER_POST - images.length);

        const messages: string[] = [];
        if (tooBig.length > 0) {
            messages.push(`${tooBig.length} imagem(ns) passou(aram) de ${MAX_IMAGE_SIZE_MB} MB e ficou(aram) de fora.`);
        }
        if (incoming.length - tooBig.length > accepted.length) {
            messages.push(`O limite é de ${MAX_IMAGES_PER_POST} imagens por publicação.`);
        }
        setErrors((current) => ({ ...current, images: messages.join(" ") || undefined }));

        setImages((current) => [
            ...current,
            ...accepted.map((file) => ({ id: crypto.randomUUID(), file, previewUrl: URL.createObjectURL(file) })),
        ]);
        if (fileInputRef.current) {
            fileInputRef.current.value = "";
        }
    }

    function removeImage(id: string) {
        setImages((current) => {
            const target = current.find((image) => image.id === id);
            if (target) {
                URL.revokeObjectURL(target.previewUrl);
            }
            return current.filter((image) => image.id !== id);
        });
    }

    async function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        // Sem escolha não há envio — nem por clique, nem por Enter/Ctrl+Enter.
        if (!mode || isSubmitting) {
            return;
        }

        const nextErrors: typeof errors = {};
        if (!body.trim()) {
            nextErrors.body = "Escreva o texto da publicação.";
        }
        if (!category) {
            nextErrors.category = "Escolha uma categoria.";
        }
        setErrors(nextErrors);
        if (nextErrors.body) {
            document.getElementById(ids.body)?.focus();
            return;
        }
        if (nextErrors.category) {
            document.getElementById(ids.category)?.focus();
            return;
        }

        const formData = new FormData();
        formData.set("body", body.trim());
        formData.set("category", category);
        if (replyTo) {
            formData.set("replyToId", replyTo.id);
        }
        images.forEach((image) => formData.append("images", image.file));

        if (mode === "anonymous" && TURNSTILE_SITE_KEY) {
            if (!turnstileToken) {
                setErrors({ form: "Conclua a verificação contra robôs, logo acima do botão, para publicar." });
                return;
            }
            formData.set("cf-turnstile-response", turnstileToken);
        }

        setIsSubmitting(true);
        try {
            if (mode === "anonymous") {
                const result = await submitAnonymous(formData);
                if (!result.ok || !result.trackingCode) {
                    setErrors({ form: result.error ?? "Não foi possível enviar. Tente de novo." });
                    // Cada verificação vale para um envio: pede outra.
                    setTurnstileReset((value) => value + 1);
                    return;
                }
                onSubmitted({ kind: "anonymous", trackingCode: result.trackingCode });
            } else {
                const result = await submitProfilePost(formData);
                if (!result.ok) {
                    setErrors({ form: result.error ?? "Não foi possível enviar. Tente de novo." });
                    return;
                }
                onSubmitted({ kind: "profile" });
            }
        } catch {
            setErrors({ form: "Sem conexão com o servidor. Confira sua internet e tente de novo." });
        } finally {
            setIsSubmitting(false);
        }
    }

    const avatarNickname = mode === "anonymous" || !viewer ? null : viewer.nickname;
    const isWriteDone = body.trim().length > 0 && category !== "";
    const isModeDone = mode !== null;
    const hasDraft = body.trim().length > 0 || images.length > 0;

    /** Abre o formulário e leva o foco direto para o texto. */
    function expandAndWrite() {
        flushSync(() => setIsExpanded(true));
        document.getElementById(ids.body)?.focus();
    }

    /** Abre o formulário e o seletor de imagens no mesmo clique (o navegador exige o gesto do usuário). */
    function expandAndAddPhoto() {
        flushSync(() => setIsExpanded(true));
        fileInputRef.current?.click();
    }

    function collapse() {
        flushSync(() => setIsExpanded(false));
        triggerRef.current?.focus();
    }

    return (
        <>
            {!isExpanded && (
                <div className="post-composer__collapsed">
                    <Avatar nickname={viewer?.nickname ?? null} color={viewer?.nickColor} paint={viewer?.nickPaint} imageUrl={viewer?.avatarUrl} />
                    <div className="post-composer__collapsed-main">
                        <button
                            ref={triggerRef}
                            type="button"
                            className="post-composer__trigger"
                            aria-expanded={false}
                            aria-controls={ids.form}
                            onClick={expandAndWrite}
                        >
                            {hasDraft ? "Continuar rascunho…" : "O que está rolando no hotel?"}
                        </button>
                        <div className="post-composer__quick-actions">
                            <button type="button" className="post-composer__quick" onClick={expandAndWrite}>
                                <Icon name="edit" size={18} />
                                Escrever
                            </button>
                            <button type="button" className="post-composer__quick" onClick={expandAndAddPhoto}>
                                <Icon name="image" size={18} />
                                Foto
                            </button>
                        </div>
                    </div>
                </div>
            )}
            <form
                id={ids.form}
                className="post-composer__form"
                onSubmit={handleSubmit}
                noValidate
                aria-label={replyTo ? "Nova publicação em resposta" : "Nova publicação"}
                hidden={!isExpanded}
            >
                <div className="post-composer__bar">
                    <span className="post-composer__bar-title">{replyTo ? "Nova atualização" : "Nova publicação"}</span>
                    <Button variant="tertiary" size="small" onClick={collapse} aria-expanded={true} aria-controls={ids.form}>
                        Recolher
                    </Button>
                </div>
                {/* ---------- Etapa 1: escrever ---------- */}
                <div className="post-composer__step">
                    <StepHeader number={1} title={replyTo ? "Escreva a atualização" : "Escreva"} isDone={isWriteDone} />

                    {replyTo && (
                        <div className="post-composer__reply">
                            <QuotedPost quote={replyTo} isStatic />
                            <Link className="post-composer__reply-cancel" href="/">
                                Cancelar resposta
                            </Link>
                        </div>
                    )}

                    <div className="post-composer__field">
                        <label className="post-composer__label" htmlFor={ids.body}>
                            Texto
                        </label>
                        <textarea
                            id={ids.body}
                            className={`post-composer__textarea${errors.body ? " post-composer__textarea--invalid" : ""}`}
                            rows={4}
                            maxLength={2000}
                            placeholder="O que está rolando no hotel?"
                            value={body}
                            onChange={(event) => setBody(event.target.value)}
                            aria-invalid={errors.body ? true : undefined}
                            aria-describedby={errors.body ? ids.bodyError : undefined}
                        />
                        {errors.body && (
                            <p id={ids.bodyError} className="post-composer__error">
                                {errors.body}
                            </p>
                        )}
                    </div>

                    <div className="post-composer__row">
                        <div className="post-composer__field">
                            <label className="post-composer__label" htmlFor={ids.category}>
                                Categoria
                            </label>
                            <select
                                id={ids.category}
                                className={`post-composer__select${errors.category ? " post-composer__select--invalid" : ""}`}
                                value={category}
                                onChange={(event) => setCategory(event.target.value as PostCategory)}
                                aria-invalid={errors.category ? true : undefined}
                                aria-describedby={errors.category ? ids.categoryError : undefined}
                            >
                                <option value="">Escolha…</option>
                                {CATEGORIES.map((item) => (
                                    <option key={item} value={item}>
                                        {CATEGORY_LABELS[item]}
                                    </option>
                                ))}
                            </select>
                            {errors.category && (
                                <p id={ids.categoryError} className="post-composer__error">
                                    {errors.category}
                                </p>
                            )}
                        </div>

                        <div className="post-composer__field">
                            <span className="post-composer__label">Imagens (opcional)</span>
                            <label className="post-composer__upload">
                                <Icon name="image" />
                                Adicionar imagens
                                <span className="visually-hidden">
                                    {" "}
                                    ({images.length} de {MAX_IMAGES_PER_POST})
                                </span>
                                <input
                                    ref={fileInputRef}
                                    id={ids.images}
                                    className="visually-hidden"
                                    type="file"
                                    accept="image/png,image/jpeg,image/webp,image/gif"
                                    multiple
                                    disabled={images.length >= MAX_IMAGES_PER_POST}
                                    onChange={(event) => handleFiles(event.target.files)}
                                    aria-describedby={ids.imagesHint}
                                />
                            </label>
                            <p id={ids.imagesHint} className="post-composer__hint" aria-live="polite">
                                {errors.images ?? `${images.length} de ${MAX_IMAGES_PER_POST} · até ${MAX_IMAGE_SIZE_MB} MB cada`}
                            </p>
                        </div>
                    </div>

                    {images.length > 0 && (
                        <ul className="post-composer__thumbs" aria-label="Imagens selecionadas">
                            {images.map((image, index) => (
                                <li key={image.id} className="post-composer__thumb">
                                    {/* eslint-disable-next-line @next/next/no-img-element -- prévia local (blob:) */}
                                    <img className="post-composer__thumb-image" src={image.previewUrl} alt={`Imagem ${index + 1}: ${image.file.name}`} width={72} height={72} />
                                    <button
                                        type="button"
                                        className="post-composer__thumb-remove"
                                        onClick={() => removeImage(image.id)}
                                        aria-label={`Remover imagem ${index + 1}`}
                                    >
                                        <Icon name="close" size={16} />
                                    </button>
                                </li>
                            ))}
                        </ul>
                    )}
                </div>

                {/* ---------- Etapa 2: como aparecer ---------- */}
                <fieldset className="post-composer__step">
                    <legend className="post-composer__legend">
                        <StepHeader number={2} title="Como você quer aparecer?" isDone={isModeDone} />
                    </legend>
                    <p className="post-composer__hint">A escolha vale só para esta publicação e não fica salva.</p>
                    <div className={`post-composer__mode-options${viewer ? "" : " post-composer__mode-options--single"}`}>
                        {viewer && (
                            <label className={`publish-mode${mode === "profile" ? " publish-mode--checked" : ""}`}>
                                <input
                                    className="publish-mode__input"
                                    type="radio"
                                    name="mode"
                                    value="profile"
                                    checked={mode === "profile"}
                                    onChange={() => setMode("profile")}
                                />
                                <Avatar nickname={viewer.nickname} color={viewer.nickColor} paint={viewer.nickPaint} imageUrl={viewer.avatarUrl} />
                                <span className="publish-mode__text">
                                    <span className="publish-mode__title">Publicar como @{viewer.nickname}</span>
                                    <span className="publish-mode__description">Aparece no seu perfil e conta para insígnias.</span>
                                </span>
                            </label>
                        )}
                        <label className={`publish-mode${mode === "anonymous" ? " publish-mode--checked" : ""}`}>
                            <input
                                className="publish-mode__input"
                                type="radio"
                                name="mode"
                                value="anonymous"
                                checked={mode === "anonymous"}
                                onChange={() => setMode("anonymous")}
                            />
                            <Avatar nickname={null} />
                            <span className="publish-mode__text">
                                <span className="publish-mode__title">Publicar como Anônimo</span>
                                <span className="publish-mode__description">
                                    Sem ligação com nenhuma conta. <strong className="publish-mode__strong">Você recebe um código para acompanhar.</strong>
                                </span>
                            </span>
                        </label>
                    </div>
                    {!viewer && (
                        <p className="post-composer__hint">
                            <Link href="/login">Entre para publicar com seu perfil</Link>
                        </p>
                    )}

                    <div aria-live="polite">
                        {mode === "anonymous" && (
                            <div className="post-composer__notice">
                                <Icon name="info" size={20} className="post-composer__notice-icon" />
                                <p className="post-composer__notice-text">
                                    <strong>Publicação anônima.</strong>{" "}
                                    {viewer ? (
                                        <>
                                            Mesmo logado como <em>@{viewer.nickname}</em>, esta publicação não fica ligada à sua conta:
                                        </>
                                    ) : (
                                        <>Esta publicação não fica ligada a ninguém:</>
                                    )}{" "}
                                    não guardamos seu nome, IP nem dados da imagem, e nem os admins sabem quem publicou. Confira se o seu nick
                                    não aparece nas imagens. <Link href="/faq?topic=anonymity">Como garantimos isso?</Link>
                                </p>
                            </div>
                        )}
                    </div>
                </fieldset>

                {/* ---------- Etapa 3: revisar e publicar ---------- */}
                <div className="post-composer__step">
                    <StepHeader number={3} title="Revise e publique" isDone={false} />

                    {mode ? (
                        <div className="post-composer__preview">
                            <p className="post-composer__preview-title">Vai aparecer assim no feed</p>
                            <div className="post-composer__preview-card">
                                <Avatar nickname={avatarNickname} color={viewer?.nickColor} paint={viewer?.nickPaint} imageUrl={mode === "profile" ? viewer?.avatarUrl : null} />
                                <div className="post-composer__preview-content">
                                    <div className="post-composer__preview-header">
                                        {mode === "profile" && viewer ? (
                                            <NickName nickname={viewer.nickname} color={viewer.nickColor} paint={viewer.nickPaint} role={viewer.role} />
                                        ) : (
                                            <span className="post-composer__preview-anonymous">Anônimo</span>
                                        )}
                                        {category && <Tag variant={category === "rare" ? "rare" : "category"}>{CATEGORY_LABELS[category]}</Tag>}
                                    </div>
                                    <p className="post-composer__preview-body">{body.trim() || "Seu texto aparece aqui."}</p>
                                    {images.length > 0 && (
                                        <p className="post-composer__hint">
                                            + {images.length} {images.length === 1 ? "imagem" : "imagens"}
                                        </p>
                                    )}
                                </div>
                            </div>
                        </div>
                    ) : (
                        <p className="post-composer__placeholder">Escolha como aparecer na etapa 2 para ver a prévia.</p>
                    )}

                    {mode === "anonymous" && TURNSTILE_SITE_KEY && (
                        <Turnstile siteKey={TURNSTILE_SITE_KEY} onToken={setTurnstileToken} resetKey={turnstileReset} />
                    )}

                    {errors.form && (
                        <p className="post-composer__form-error" role="alert">
                            {errors.form}
                        </p>
                    )}

                    {/* Aviso antes de publicar: o código aparece uma única vez e não tem como ser recuperado. */}
                    {mode === "anonymous" && (
                        <div className="post-composer__notice post-composer__notice--code">
                            <Icon name="lock" size={20} className="post-composer__notice-icon post-composer__notice-icon--code" />
                            <p className="post-composer__notice-text">
                                <strong className="post-composer__notice-title">Você vai receber um código de acompanhamento.</strong> Ele aparece uma
                                única vez, logo depois de publicar, e é o único jeito de acompanhar a aprovação.{" "}
                                <strong className="post-composer__notice-title">Guarde-o: não dá para recuperar.</strong>
                            </p>
                        </div>
                    )}

                    <div className="post-composer__actions">
                        <p className="post-composer__review-note">Toda publicação passa pela equipe antes de aparecer no feed.</p>
                        {/* Só para leitores de tela: explica por que o botão está bloqueado. */}
                        {!mode && (
                            <span id={ids.submitHint} className="visually-hidden">
                                Escolha como aparecer na etapa 2 para publicar.
                            </span>
                        )}
                        <Button
                            type="submit"
                            variant="primary"
                            isDisabled={!mode}
                            isLoading={isSubmitting}
                            aria-describedby={!mode ? ids.submitHint : undefined}
                        >
                            {submitLabel}
                        </Button>
                    </div>
                </div>
            </form>
        </>
    );
}

function StepHeader({ number, title, isDone }: { number: number; title: string; isDone: boolean }) {
    return (
        <span className="post-composer__step-header">
            <span className={`post-composer__step-number${isDone ? " post-composer__step-number--done" : ""}`} aria-hidden="true">
                {isDone ? <Icon name="check" size={16} /> : number}
            </span>
            <span className="post-composer__step-title">
                <span className="visually-hidden">Etapa {number}: </span>
                {title}
                {isDone && <span className="visually-hidden"> (concluída)</span>}
            </span>
        </span>
    );
}
