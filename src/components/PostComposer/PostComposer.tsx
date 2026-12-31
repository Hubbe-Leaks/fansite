"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { flushSync } from "react-dom";
import { submitProfilePost } from "@/app/actions/posts";
import { Avatar } from "@/components/Avatar/Avatar";
import { Button } from "@/components/Button/Button";
import { EmojiPicker } from "@/components/EmojiPicker/EmojiPicker";
import { Icon } from "@/components/Icon/Icon";
import { MentionList, useMentionAutocomplete } from "@/components/MentionList/MentionList";
import { PixelLoader } from "@/components/PixelLoader/PixelLoader";
import { QuotedPost } from "@/components/QuotedPost/QuotedPost";
import { Select } from "@/components/Select/Select";
import { Switch } from "@/components/Switch/Switch";
import { useToast } from "@/components/Toast/ToastProvider";
import { CATEGORIES, CATEGORY_LABELS, MAX_IMAGE_SIZE_MB, MAX_IMAGES_PER_POST } from "@/lib/constants";
import { POLL_MAX_OPTIONS, POLL_MIN_OPTIONS, POLL_OPTION_MAX_LENGTH } from "@/lib/poll";
import { enforceTitleLine, TITLE_MAX_LENGTH } from "@/lib/postTitle";
import type { PostCategory, PublishMode, QuotedPostSummary, SubmitResult, Viewer } from "@/types";
import "./post-composer.css";

interface PostComposerProps {
    viewer: Viewer | null;
    replyTo?: QuotedPostSummary | null;
    quoteOf?: QuotedPostSummary | null;
}

interface SelectedImage {
    id: string;
    file: File;
    previewUrl: string;
}

type Outcome = { kind: "profile"; nickname: string } | { kind: "anonymous"; trackingCode: string } | { kind: "published"; slug: string };

const POST_MAX_LENGTH = 2000;

const DEVICE_TOKEN_KEY = "leaks_device_token";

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
    const response = await fetch("/api/anonymous-posts", {
        method: "POST",
        body: formData,
        credentials: "omit",
        headers: { "X-Device-Token": getDeviceToken() },
    });
    return (await response.json()) as SubmitResult;
}

export function PostComposer({ viewer, replyTo = null, quoteOf = null }: PostComposerProps) {
    const [formKey, setFormKey] = useState(0);
    const toast = useToast();

    function announce(outcome: Outcome) {
        if (outcome.kind === "published") {
            toast({ title: "Publicado!", message: <SuccessMessage outcome={outcome} />, duration: 8000 });
        } else if (outcome.kind === "anonymous") {
            toast({ title: "Recebemos sua publicação!", message: <SuccessMessage outcome={outcome} />, duration: null, autoFocus: true });
        } else {
            toast({ title: "Recebemos sua publicação!", message: <SuccessMessage outcome={outcome} />, duration: 8000 });
        }
    }

    return (
        <div className="post-composer">
            <ComposerForm
                key={formKey}
                viewer={viewer}
                replyTo={replyTo}
                quoteOf={quoteOf}
                onSubmitted={(result) => {
                    announce(result);
                    setFormKey((value) => value + 1);
                }}
            />
        </div>
    );
}

/**
 * Contador "123 / 2.000" do texto. Muda de cor perto do limite e avisa o leitor de tela só quando faltam
 * poucos caracteres (anunciar cada tecla seria cansativo).
 */
function CharacterCounter({ id, length, max }: { id: string; length: number; max: number }) {
    const left = max - length;
    const isNear = left <= max * 0.1;
    return (
        <p id={id} className={isNear ? "post-composer__counter post-composer__counter--near" : "post-composer__counter"}>
            <span aria-hidden="true">
                {length.toLocaleString("pt-BR")} / {max.toLocaleString("pt-BR")}
            </span>
            <span className="visually-hidden" aria-live={isNear ? "polite" : "off"}>
                {isNear ? `Restam ${left} caracteres` : `Limite de ${max} caracteres`}
            </span>
        </p>
    );
}

/**
 * Texto do aviso de publicação enviada: da equipe, o link do post que já está no ar; com perfil, onde acompanhar;
 * anônima, o código que não dá para recuperar.
 */
function SuccessMessage({ outcome }: { outcome: Outcome }) {
    if (outcome.kind === "published") {
        return (
            <p className="post-composer__success-text">
                Como você é da equipe, ela já está no feed.{" "}
                <Link className="post-composer__success-link" href={`/post/${encodeURIComponent(outcome.slug)}`}>
                    Ver publicação
                </Link>
            </p>
        );
    }
    if (outcome.kind === "anonymous") {
        return (
            <>
                <p className="post-composer__success-text">
                    Ela vai para a fila da equipe. Use este código para{" "}
                    <Link className="post-composer__success-link" href="/track">
                        acompanhar a aprovação
                    </Link>
                    :
                </p>
                <p className="post-composer__code">{outcome.trackingCode}</p>
                <p className="post-composer__warning">
                    <Icon name="lock" size={20} className="post-composer__warning-icon" />
                    <span>
                        <strong className="post-composer__warning-title">Guarde este código agora: não dá para recuperar.</strong> Ele não fica salvo
                        em lugar nenhum. Anote ou tire um print antes de fechar este aviso.
                    </span>
                </p>
            </>
        );
    }
    return (
        <p className="post-composer__success-text">
            Ela vai para a fila da equipe. Acompanhe o status em{" "}
            <Link className="post-composer__success-link" href={`/profile/${encodeURIComponent(outcome.nickname)}`}>
                Em análise, no seu perfil
            </Link>
            . Quando a equipe decidir, chega um aviso no sino.
        </p>
    );
}

interface ComposerFormProps {
    viewer: Viewer | null;
    replyTo: QuotedPostSummary | null;
    quoteOf: QuotedPostSummary | null;
    onSubmitted: (outcome: Outcome) => void;
}

function ComposerForm({ viewer, replyTo, quoteOf, onSubmitted }: ComposerFormProps) {
    const uid = useId();
    const ids = {
        body: `${uid}-body`,
        bodyError: `${uid}-body-error`,
        category: `${uid}-category`,
        categoryError: `${uid}-category-error`,
        images: `${uid}-images`,
        imagesHint: `${uid}-images-hint`,
        poll: `${uid}-poll`,
        pollError: `${uid}-poll-error`,
        modeHint: `${uid}-mode-hint`,
        counter: `${uid}-counter`,
        titleHint: `${uid}-title-hint`,
    };

    const [body, setBody] = useState("");
    const [category, setCategory] = useState<PostCategory | "">("");
    const [images, setImages] = useState<SelectedImage[]>([]);
    const [mode, setMode] = useState<PublishMode>(viewer ? "profile" : "anonymous");
    const [pollOptions, setPollOptions] = useState<string[] | null>(null);
    const [errors, setErrors] = useState<{ body?: string; category?: string; images?: string; poll?: string; form?: string }>({});
    const [isSubmitting, setIsSubmitting] = useState(false);
    const fileInputRef = useRef<HTMLInputElement>(null);
    const textareaRef = useRef<HTMLTextAreaElement>(null);
    const mention = useMentionAutocomplete(textareaRef, (value, caret) => {
        setBody(enforceTitleLine(value.slice(0, POST_MAX_LENGTH), caret).value);
        requestAnimationFrame(autoResize);
    });

    const imagesRef = useRef(images);
    imagesRef.current = images;
    useEffect(() => () => imagesRef.current.forEach((image) => URL.revokeObjectURL(image.previewUrl)), []);

    useEffect(() => {
        if (replyTo || quoteOf) {
            textareaRef.current?.focus();
        }
    }, [replyTo, quoteOf]);

    const isAnonymous = mode === "anonymous";

    const submitLabel = isAnonymous ? "Publicar como Anônimo" : `Publicar como @${viewer?.nickname ?? ""}`;

    // Cresce conforme o texto (até um limite).
    function autoResize() {
        const el = textareaRef.current;
        if (el) {
            el.style.height = "auto";
            el.style.height = `${Math.min(el.scrollHeight, 320)}px`;
        }
    }

    function insertEmoji(emoji: string) {
        const el = textareaRef.current;
        const start = el?.selectionStart ?? body.length;
        const end = el?.selectionEnd ?? body.length;
        const fixed = enforceTitleLine(`${body.slice(0, start)}${emoji}${body.slice(end)}`.slice(0, POST_MAX_LENGTH), start + emoji.length);
        const next = fixed.value;
        setBody(next);
        requestAnimationFrame(() => {
            if (!el) {
                return;
            }
            const caret = Math.min(fixed.caret, next.length);
            el.focus();
            el.setSelectionRange(caret, caret);
            autoResize();
        });
    }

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

    function togglePoll() {
        if (pollOptions) {
            setPollOptions(null);
            setErrors((current) => ({ ...current, poll: undefined }));
            return;
        }
        flushSync(() => setPollOptions(["", ""]));
        document.getElementById(`${ids.poll}-0`)?.focus();
    }

    function updatePollOption(index: number, value: string) {
        setPollOptions((current) => current && current.map((option, position) => (position === index ? value : option)));
    }

    function addPollOption() {
        if (!pollOptions || pollOptions.length >= POLL_MAX_OPTIONS) {
            return;
        }
        const next = pollOptions.length;
        flushSync(() => setPollOptions([...pollOptions, ""]));
        document.getElementById(`${ids.poll}-${next}`)?.focus();
    }

    function removePollOption(index: number) {
        setPollOptions((current) => current && current.filter((_, position) => position !== index));
        document.getElementById(`${ids.poll}-${Math.max(0, index - 1)}`)?.focus();
    }

    async function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (isSubmitting) {
            return;
        }

        const nextErrors: typeof errors = {};
        if (!body.trim()) {
            nextErrors.body = "Escreva o texto da publicação.";
        }
        if (!category) {
            nextErrors.category = "Escolha uma categoria.";
        }
        const filledOptions = (pollOptions ?? []).map((option) => option.trim()).filter(Boolean);
        if (pollOptions && filledOptions.length < POLL_MIN_OPTIONS) {
            nextErrors.poll = `Preencha pelo menos ${POLL_MIN_OPTIONS} opções ou remova a enquete.`;
        } else if (pollOptions && new Set(filledOptions.map((option) => option.toLowerCase())).size !== filledOptions.length) {
            nextErrors.poll = "As opções da enquete precisam ser diferentes.";
        }
        setErrors(nextErrors);
        if (nextErrors.body) {
            textareaRef.current?.focus();
            return;
        }
        if (nextErrors.category) {
            document.getElementById(ids.category)?.focus();
            return;
        }
        if (nextErrors.poll) {
            document.getElementById(`${ids.poll}-0`)?.focus();
            return;
        }

        const formData = new FormData();
        formData.set("body", body.trim());
        formData.set("category", category);
        if (quoteOf) {
            formData.set("quoteOfId", quoteOf.id);
        }
        if (replyTo) {
            formData.set("replyToId", replyTo.id);
        }
        filledOptions.forEach((option) => formData.append("pollOptions", option));
        images.forEach((image) => formData.append("images", image.file));

        setIsSubmitting(true);
        try {
            if (isAnonymous) {
                const result = await submitAnonymous(formData);
                if (!result.ok || !result.trackingCode) {
                    setErrors({ form: result.error ?? "Não foi possível enviar. Tente de novo." });
                    return;
                }
                onSubmitted({ kind: "anonymous", trackingCode: result.trackingCode });
            } else {
                const result = await submitProfilePost(formData);
                if (!result.ok) {
                    setErrors({ form: result.error ?? "Não foi possível enviar. Tente de novo." });
                    return;
                }
                onSubmitted(
                    result.isPublished && result.slug ? { kind: "published", slug: result.slug } : { kind: "profile", nickname: viewer?.nickname ?? "" },
                );
            }
        } catch {
            setErrors({ form: "Sem conexão com o servidor. Confira sua internet e tente de novo." });
        } finally {
            setIsSubmitting(false);
        }
    }

    const reference = replyTo ?? quoteOf;
    const placeholder = replyTo ? "Escreva a atualização…" : quoteOf ? "O que você acha disso?" : "O que está rolando no hotel?";

    return (
        <form
            className="post-composer__form"
            onSubmit={handleSubmit}
            noValidate
            aria-busy={isSubmitting || undefined}
            aria-label={replyTo ? "Nova atualização" : quoteOf ? "Repostar com comentário" : "Nova publicação"}
        >
            {isSubmitting && (
                <div className="post-composer__sending">
                    <PixelLoader label={isAnonymous ? "Enviando sua publicação anônima…" : "Enviando sua publicação…"} />
                </div>
            )}

            {reference && (
                <div className="post-composer__reply">
                    <QuotedPost quote={reference} kind={replyTo ? "reply" : "quote"} isStatic />
                    <Link className="post-composer__reply-cancel" href="/">
                        {replyTo ? "Cancelar atualização" : "Cancelar repost"}
                    </Link>
                </div>
            )}

            <div className="post-composer__main">
                <Avatar
                    nickname={isAnonymous ? null : (viewer?.nickname ?? null)}
                    color={isAnonymous ? undefined : viewer?.nickColor}
                    paint={isAnonymous ? undefined : viewer?.nickPaint}
                    imageUrl={isAnonymous ? null : viewer?.avatarUrl}
                />
                <div className="post-composer__field">
                    <label className="visually-hidden" htmlFor={ids.body}>
                        Texto da publicação
                    </label>
                    <div className={errors.body ? "post-composer__box post-composer__box--invalid" : "post-composer__box"}>
                        <textarea
                            ref={textareaRef}
                            id={ids.body}
                            className="post-composer__textarea"
                            rows={2}
                            maxLength={POST_MAX_LENGTH}
                            placeholder={placeholder}
                            value={body}
                            onChange={(event) => {
                                const el = event.target;
                                const fixed = enforceTitleLine(el.value, el.selectionStart ?? el.value.length);
                                setBody(fixed.value);
                                if (fixed.value !== el.value) {
                                    requestAnimationFrame(() => el.setSelectionRange(fixed.caret, fixed.caret));
                                }
                                autoResize();
                                mention.refresh();
                            }}
                            onSelect={mention.refresh}
                            onBlur={mention.close}
                            onKeyDown={(event) => {
                                mention.handleKeyDown(event);
                            }}
                            {...mention.fieldProps}
                            aria-invalid={errors.body ? true : undefined}
                            aria-describedby={errors.body ? `${ids.bodyError} ${ids.titleHint} ${ids.counter}` : `${ids.titleHint} ${ids.counter}`}
                        />
                        <div className="post-composer__meta">
                            <p id={ids.titleHint} className="post-composer__title-hint">
                                A primeira linha vira o título, em azul (até {TITLE_MAX_LENGTH} caracteres).
                            </p>
                            <CharacterCounter id={ids.counter} length={body.length} max={POST_MAX_LENGTH} />
                        </div>
                        <MentionList mention={mention} />
                    </div>
                    {errors.body && (
                        <p id={ids.bodyError} className="post-composer__error">
                            {errors.body}
                        </p>
                    )}
                </div>
            </div>

            {images.length > 0 && (
                <ul className="post-composer__thumbs" aria-label="Imagens selecionadas">
                    {images.map((image, index) => (
                        <li key={image.id} className="post-composer__thumb">
                            {/* eslint-disable-next-line @next/next/no-img-element -- prévia local (blob:) */}
                            <img className="post-composer__thumb-image" src={image.previewUrl} alt={`Imagem ${index + 1}: ${image.file.name}`} width={72} height={72} />
                            <button type="button" className="post-composer__thumb-remove" onClick={() => removeImage(image.id)} aria-label={`Remover imagem ${index + 1}`}>
                                <Icon name="close" size={16} />
                            </button>
                        </li>
                    ))}
                </ul>
            )}
            {errors.images && (
                <p className="post-composer__error" role="alert">
                    {errors.images}
                </p>
            )}

            {pollOptions && (
                <fieldset className="post-composer__poll" aria-describedby={errors.poll ? ids.pollError : undefined}>
                    <legend className="post-composer__poll-title">Enquete</legend>
                    {pollOptions.map((option, index) => (
                        <div key={index} className="post-composer__poll-row">
                            <label className="visually-hidden" htmlFor={`${ids.poll}-${index}`}>
                                Opção {index + 1}
                            </label>
                            <input
                                id={`${ids.poll}-${index}`}
                                className="post-composer__poll-input"
                                type="text"
                                maxLength={POLL_OPTION_MAX_LENGTH}
                                placeholder={`Opção ${index + 1}`}
                                value={option}
                                onChange={(event) => updatePollOption(index, event.target.value)}
                            />
                            {pollOptions.length > POLL_MIN_OPTIONS && (
                                <button type="button" className="post-composer__poll-remove" onClick={() => removePollOption(index)} aria-label={`Remover opção ${index + 1}`}>
                                    <Icon name="close" size={18} />
                                </button>
                            )}
                        </div>
                    ))}
                    {errors.poll && (
                        <p id={ids.pollError} className="post-composer__error">
                            {errors.poll}
                        </p>
                    )}
                    <div className="post-composer__poll-actions">
                        {pollOptions.length < POLL_MAX_OPTIONS && (
                            <Button variant="tertiary" size="small" onClick={addPollOption} icon={<Icon name="plus" size={16} />}>
                                Adicionar opção
                            </Button>
                        )}
                        <Button variant="tertiary" size="small" onClick={togglePoll}>
                            Remover enquete
                        </Button>
                    </div>
                </fieldset>
            )}

            <div className="post-composer__toolbar">
                <div className="post-composer__tools">
                    <label
                        className={`post-composer__tool${images.length >= MAX_IMAGES_PER_POST ? " post-composer__tool--disabled" : ""}`}
                        data-tooltip={`Adicionar imagem (até ${MAX_IMAGES_PER_POST})`}
                    >
                        <Icon name="image" size={22} />
                        <span className="visually-hidden">
                            Adicionar imagens ({images.length} de {MAX_IMAGES_PER_POST}, até {MAX_IMAGE_SIZE_MB} MB cada)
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
                        />
                    </label>
                    <button
                        type="button"
                        className={`post-composer__tool${pollOptions ? " post-composer__tool--active" : ""}`}
                        aria-pressed={pollOptions !== null}
                        aria-label={pollOptions ? "Remover enquete" : "Adicionar enquete"}
                        data-tooltip={pollOptions ? "Remover enquete" : "Criar enquete"}
                        onClick={togglePoll}
                    >
                        <Icon name="poll" size={22} />
                    </button>
                    <EmojiPicker onSelect={insertEmoji} label="Inserir emoji na publicação" placement="down-left" isCompact />
                    <label className="visually-hidden" htmlFor={ids.category}>
                        Categoria
                    </label>
                    <Select
                        id={ids.category}
                        className="post-composer__category"
                        placeholder="Categoria"
                        options={CATEGORIES.map((item) => ({ value: item, label: CATEGORY_LABELS[item] }))}
                        value={category}
                        onChange={(next) => setCategory(next as PostCategory)}
                        isInvalid={Boolean(errors.category)}
                        describedBy={errors.category ? ids.categoryError : undefined}
                    />
                </div>

                <div className="post-composer__submit">
                    <Switch
                        stateLabels={{ off: viewer ? `@${viewer.nickname}` : "Perfil", on: "Anônimo", prefix: "Publicando como" }}
                        checked={isAnonymous}
                        onChange={(checked) => setMode(checked ? "anonymous" : "profile")}
                        isDisabled={!viewer}
                        describedBy={ids.modeHint}
                        tones={{ off: "primary", on: "secondary" }}
                    />
                    <Button type="submit" variant="primary" size="small" isLoading={isSubmitting} aria-label={submitLabel}>
                        Publicar
                    </Button>
                </div>
            </div>

            {errors.category && (
                <p id={ids.categoryError} className="post-composer__error">
                    {errors.category}
                </p>
            )}
            {errors.form && (
                <p className="post-composer__form-error" role="alert">
                    {errors.form}
                </p>
            )}

            <div id={ids.modeHint} aria-live="polite">
                {isAnonymous ? (
                    <div key="anonymous" className="post-composer__notice post-composer__notice--anonymous">
                        <span className="post-composer__notice-badge" aria-hidden="true">
                            <Icon name="lock" size={18} />
                        </span>
                        <div className="post-composer__notice-content">
                            <p className="post-composer__notice-title">Modo Anônimo ativado</p>
                            <p className="post-composer__notice-text">
                                Sua publicação não fica ligada a nenhuma conta, nem os admins sabem quem publicou. Você recebe um código de
                                acompanhamento uma única vez: <strong className="post-composer__notice-strong">guarde-o, não dá para recuperar.</strong>{" "}
                                <Link className="post-composer__notice-link" href="/faq?topic=anonymity">
                                    Como garantimos isso?
                                </Link>
                            </p>
                        </div>
                        {!viewer && (
                            <Button variant="secondary" size="small" className="post-composer__notice-action" href="/login">
                                <span className="post-composer__notice-action-label">
                                    Publicar com meu perfil
                                    <Icon name="chevron" size={16} />
                                </span>
                            </Button>
                        )}
                    </div>
                ) : (
                    <div key="profile" className="post-composer__notice post-composer__notice--profile">
                        <span className="post-composer__notice-badge post-composer__notice-badge--profile" aria-hidden="true">
                            <Icon name="user" size={18} />
                        </span>
                        <div className="post-composer__notice-content">
                            <p className="post-composer__notice-title post-composer__notice-title--profile">Publicando como @{viewer?.nickname}</p>
                            <p className="post-composer__notice-text">
                                Aparece no seu perfil e conta para insígnias. Toda publicação passa pela equipe antes de ir para o feed.
                            </p>
                        </div>
                    </div>
                )}
            </div>
        </form>
    );
}
