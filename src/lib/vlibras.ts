const ROOT_URL = "https://vlibras.gov.br/app";
const SCRIPT_URL = `${ROOT_URL}/vlibras-plugin.js`;
const SCRIPT_ID = "vlibras-plugin-script";
const NATIVE_BUTTON_ID = "vlibras-access-wrapper";
const STORAGE_KEY = "@vlibras-widget";

declare global {
    interface Window {
        VLibrasWidget?: { path?: string; open?: () => void };
        VLibras?: { Widget?: new (options: { rootPath: string }) => unknown };
    }
}

let loading: Promise<void> | null = null;

/**
 * Espera o plugin do VLibras terminar de montar. Sozinho ele só monta depois do DOMContentLoaded, que pode demorar
 * enquanto a página ainda chega em streaming; chamar o Widget monta na hora (o plugin ignora a segunda montagem).
 */
function waitForWidget(): Promise<void> {
    return new Promise((resolve, reject) => {
        const Widget = window.VLibras?.Widget;
        if (Widget && !window.VLibrasWidget?.open) {
            new Widget({ rootPath: ROOT_URL });
        }
        const startedAt = Date.now();
        const check = () => {
            if (window.VLibrasWidget?.open) {
                resolve();
            } else if (Date.now() - startedAt > 8000) {
                reject(new Error("VLibras não respondeu."));
            } else {
                window.setTimeout(check, 50);
            }
        };
        check();
    });
}

/** Esconde o botão flutuante próprio do VLibras: quem abre o tradutor é o nosso botão de acessibilidade. */
function hideNativeButton() {
    document.getElementById(NATIVE_BUTTON_ID)?.setAttribute("hidden", "");
}

/** Baixa o plugin do VLibras só na primeira vez que for pedido (o site não carrega nada dele antes disso). */
function loadVLibras(): Promise<void> {
    if (!loading) {
        loading = new Promise<void>((resolve, reject) => {
            window.VLibrasWidget = { ...window.VLibrasWidget, path: ROOT_URL };
            const script = document.createElement("script");
            script.id = SCRIPT_ID;
            script.src = SCRIPT_URL;
            script.async = true;
            script.onload = () => {
                waitForWidget()
                    .then(() => {
                        hideNativeButton();
                        resolve();
                    })
                    .catch(reject);
            };
            script.onerror = () => reject(new Error("Não foi possível baixar o VLibras."));
            document.body.appendChild(script);
        }).catch((error: unknown) => {
            loading = null;
            document.getElementById(SCRIPT_ID)?.remove();
            throw error;
        });
    }
    return loading;
}

/** Abre o tradutor de Libras, baixando o VLibras antes se ainda não estiver na página. */
export async function openVLibras(): Promise<void> {
    await loadVLibras();
    hideNativeButton();
    window.VLibrasWidget?.open?.();
}

/** Diz se a pessoa deixou o VLibras aberto na última visita (o próprio plugin guarda isso no navegador). */
export function wasVLibrasOpen(): boolean {
    try {
        return window.localStorage.getItem(STORAGE_KEY)?.includes('"isOpen":true') ?? false;
    } catch {
        return false;
    }
}
