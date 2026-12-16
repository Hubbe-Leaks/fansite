"use server";

import { revalidatePath } from "next/cache";
import { services } from "@/lib/services";
import { emailError, newPasswordError, NICKNAME_PATTERN } from "@/lib/validation";

export interface AccountResult {
    ok: boolean;
    message?: string;
    error?: string;
    fieldErrors?: Partial<Record<string, string>>;
}

/** Pessoa logada ou erro amigável (sessão expirada). */
async function requireViewer() {
    const viewer = await services.auth.getViewer();
    if (!viewer) {
        throw new Error("Sua sessão expirou. Entre de novo para continuar.");
    }
    return viewer;
}

/** Roda a ação e transforma exceções em mensagem de erro para a tela. */
async function run(task: () => Promise<AccountResult>): Promise<AccountResult> {
    try {
        return await task();
    } catch (error) {
        return { ok: false, error: error instanceof Error ? error.message : "Algo deu errado. Tente de novo." };
    }
}

/** Troca o e-mail: confere a senha atual e manda o link de confirmação para o novo endereço. */
export async function changeEmail(newEmail: string, password: string): Promise<AccountResult> {
    return run(async () => {
        const viewer = await requireViewer();
        const email = String(newEmail ?? "").trim().toLowerCase();
        const invalid = emailError(email);
        if (invalid) {
            return { ok: false, fieldErrors: { email: invalid } };
        }
        if (email === viewer.email.toLowerCase()) {
            return { ok: false, fieldErrors: { email: "Esse já é o seu e-mail atual." } };
        }
        if (!password) {
            return { ok: false, fieldErrors: { emailPassword: "Digite a sua senha atual para confirmar." } };
        }
        await services.account.changeEmail(viewer.email, String(password), email);
        return { ok: true, message: `Enviamos um link de confirmação para ${email}. A troca só vale depois que você abrir o link.` };
    });
}

/** Troca o apelido (o banco desconta uma troca disponível). */
export async function changeNickname(nickname: string): Promise<AccountResult> {
    return run(async () => {
        const viewer = await requireViewer();
        const value = String(nickname ?? "").trim();
        if (!NICKNAME_PATTERN.test(value)) {
            return { ok: false, fieldErrors: { nickname: "Use de 3 a 20 caracteres: letras, números, ponto, hífen ou sublinhado." } };
        }
        if (value === viewer.nickname) {
            return { ok: false, fieldErrors: { nickname: "Esse já é o seu apelido." } };
        }
        if ((await services.account.nicknameChangesLeft(viewer.id)) <= 0) {
            return { ok: false, error: "Você não tem trocas de apelido disponíveis. Trocas extras vêm com insígnias Prata ou Ouro." };
        }
        await services.account.changeNickname(viewer.id, value);
        revalidatePath("/", "layout");
        return { ok: true, message: `Apelido trocado para @${value}.` };
    });
}

/** Troca a senha: confere a atual e grava a nova. */
export async function changePassword(currentPassword: string, newPassword: string): Promise<AccountResult> {
    return run(async () => {
        const viewer = await requireViewer();
        const invalid = newPasswordError(String(newPassword ?? ""));
        if (!currentPassword) {
            return { ok: false, fieldErrors: { currentPassword: "Digite a sua senha atual." } };
        }
        if (invalid) {
            return { ok: false, fieldErrors: { newPassword: invalid } };
        }
        await services.account.changePassword(viewer.email, String(currentPassword), String(newPassword));
        return { ok: true, message: "Senha trocada." };
    });
}

/** Devolve a cópia dos dados da conta em JSON (LGPD), para a tela baixar como arquivo. */
export async function exportMyData(): Promise<AccountResult & { json?: string }> {
    try {
        const viewer = await requireViewer();
        const data = await services.account.exportData(viewer.id);
        return { ok: true, json: JSON.stringify(data, null, 2) };
    } catch (error) {
        return { ok: false, error: error instanceof Error ? error.message : "Não foi possível gerar o arquivo agora." };
    }
}

/** Exclui a conta de vez depois de conferir a senha. */
export async function deleteMyAccount(password: string): Promise<AccountResult> {
    return run(async () => {
        const viewer = await requireViewer();
        if (!password) {
            return { ok: false, fieldErrors: { deletePassword: "Digite a sua senha para confirmar." } };
        }
        if (viewer.isOwner) {
            return { ok: false, error: "A conta oficial Leaks não pode ser excluída." };
        }
        await services.account.deleteAccount(viewer.id, viewer.email, String(password));
        revalidatePath("/", "layout");
        return { ok: true };
    });
}

/** Pede o e-mail de redefinição. A resposta é sempre a mesma, para não revelar quais e-mails têm conta. */
export async function requestPasswordReset(email: string): Promise<AccountResult> {
    return run(async () => {
        const value = String(email ?? "").trim().toLowerCase();
        const invalid = emailError(value);
        if (invalid) {
            return { ok: false, fieldErrors: { email: invalid } };
        }
        await services.account.requestPasswordReset(value);
        return {
            ok: true,
            message: `Se existir uma conta com ${value}, enviamos um link para criar uma senha nova. Confira também a caixa de spam. O link vale por 1 hora.`,
        };
    });
}

/** Grava a senha nova na sessão aberta pelo link do e-mail de redefinição. */
export async function resetPassword(newPassword: string, confirm: string): Promise<AccountResult> {
    return run(async () => {
        await requireViewer();
        const invalid = newPasswordError(String(newPassword ?? ""));
        if (invalid) {
            return { ok: false, fieldErrors: { newPassword: invalid } };
        }
        if (newPassword !== confirm) {
            return { ok: false, fieldErrors: { confirm: "As senhas não são iguais. Digite a nova senha de novo." } };
        }
        await services.account.resetPassword(String(newPassword));
        return { ok: true };
    });
}
