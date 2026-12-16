export const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const NICKNAME_PATTERN = /^[A-Za-z0-9._-]{3,20}$/;
export const MIN_PASSWORD_LENGTH = 8;
export const MAX_PASSWORD_LENGTH = 72;

/** Mensagem de erro do e-mail (ou null se for válido). */
export function emailError(email: string): string | null {
    return EMAIL_PATTERN.test(email) && email.length <= 254 ? null : "Digite um e-mail válido, como nome@exemplo.com.";
}

/** Mensagem de erro de uma senha nova (ou null se for válida). */
export function newPasswordError(password: string): string | null {
    if (password.length < MIN_PASSWORD_LENGTH) {
        return `Use pelo menos ${MIN_PASSWORD_LENGTH} caracteres.`;
    }
    if (password.length > MAX_PASSWORD_LENGTH) {
        return `Use no máximo ${MAX_PASSWORD_LENGTH} caracteres.`;
    }
    return null;
}
