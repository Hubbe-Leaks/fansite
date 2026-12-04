import Link from "next/link";
import { Icon } from "@/components/Icon/Icon";
import "./notification-bell.css";

/** Sino do cabeçalho: leva aos avisos e mostra quantos ainda não foram lidos. */
export function NotificationBell({ unread }: { unread: number }) {
    const label = unread > 0 ? `Avisos: ${unread} ${unread === 1 ? "novo" : "novos"}` : "Avisos";
    return (
        <Link href="/notifications" className="notification-bell" aria-label={label}>
            <Icon name="bell" />
            {unread > 0 && (
                <span className="notification-bell__count" aria-hidden="true">
                    {unread > 9 ? "9+" : unread}
                </span>
            )}
        </Link>
    );
}
