import { DEFAULT_LANGUAGE, TRANSLATE_COOKIE, type LanguageCode } from "@/lib/language";

const SCRIPT_URL = "https://translate.google.com/translate_a/element.js?cb=googleTranslateElementInit";
const ELEMENT_ID = "google-translate-element";

declare global {
    interface Window {
        googleTranslateElementInit?: () => void;
        google?: { translate?: { TranslateElement: new (options: Record<string, unknown>, elementId: string) => unknown } };
    }
}

/**
 * O Google Tradutor troca os textos da página por <font>, e o React quebra ao atualizar um nó que já não está
 * onde ele deixou. Ignorar remoções/inserções em nós que mudaram de pai evita a tela branca.
 */
function patchDomForTranslation() {
    const originalRemoveChild = Node.prototype.removeChild;
    Node.prototype.removeChild = function removeChild<T extends Node>(this: Node, child: T): T {
        if (child.parentNode !== this) {
            return child;
        }
        return originalRemoveChild.call(this, child) as T;
    };
    const originalInsertBefore = Node.prototype.insertBefore;
    Node.prototype.insertBefore = function insertBefore<T extends Node>(this: Node, node: T, reference: Node | null): T {
        if (reference && reference.parentNode !== this) {
            return node;
        }
        return originalInsertBefore.call(this, node, reference) as T;
    };
}

/** Carrega o tradutor do Google uma única vez. Ele lê o cookie "googtrans" e traduz a página sozinho. */
export function loadGoogleTranslate() {
    if (document.getElementById(ELEMENT_ID)) {
        return;
    }
    patchDomForTranslation();

    const container = document.createElement("div");
    container.id = ELEMENT_ID;
    container.hidden = true;
    document.body.appendChild(container);

    window.googleTranslateElementInit = () => {
        const TranslateElement = window.google?.translate?.TranslateElement;
        if (TranslateElement) {
            new TranslateElement({ pageLanguage: "pt", includedLanguages: "en,pt-PT", autoDisplay: false }, ELEMENT_ID);
        }
    };

    const script = document.createElement("script");
    script.src = SCRIPT_URL;
    script.async = true;
    document.body.appendChild(script);
}

/** Grava (ou apaga, para PT-BR) o cookie do idioma, inclusive as cópias que o Google cria no domínio. */
export function saveLanguage(language: LanguageCode) {
    const { hostname } = window.location;
    const domains = ["", `; domain=${hostname}`, `; domain=.${hostname}`];
    for (const domain of domains) {
        document.cookie = `${TRANSLATE_COOKIE}=; path=/; max-age=0${domain}`;
    }
    if (language !== DEFAULT_LANGUAGE) {
        document.cookie = `${TRANSLATE_COOKIE}=/pt/${language}; path=/; max-age=31536000; samesite=lax`;
    }
}
