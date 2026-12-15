import { isPaintedNick, nickPaintStyle } from "@/lib/nickColor";
import type { NickColor, NickPaint, Role } from "@/types";
import "./nick-name.css";

interface NickNameProps {
    nickname: string;
    color: NickColor;
    paint?: NickPaint | null;
    role?: Role;
}

const ROLE_LABELS: Partial<Record<Role, string>> = {
    editor: "Editor",
    admin: "Equipe Leaks",
};

/** Apelido na cor desbloqueada. Admins e editores têm cor e selo próprios. */
export function NickName({ nickname, color, paint, role }: NickNameProps) {
    const roleLabel = role ? ROLE_LABELS[role] : undefined;
    const isPainted = isPaintedNick(color) && Boolean(paint);
    const variant = isPainted ? color : isPaintedNick(color) ? "default" : color;

    return (
        <span className="nick-name">
            <span translate="no" className={`nick-name__text nick-name__text--${variant}`} style={isPainted ? nickPaintStyle(paint) : undefined}>
                @{nickname}
            </span>
            {roleLabel && <span className={`nick-name__role nick-name__role--${role}`}>{roleLabel}</span>}
        </span>
    );
}
