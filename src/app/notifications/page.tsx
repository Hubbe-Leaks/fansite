import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { ContentPage } from "@/components/ContentPage/ContentPage";
import { NotificationList } from "@/components/NotificationList/NotificationList";
import { services } from "@/lib/services";

export const metadata: Metadata = {
    title: "Avisos",
    description: "Avisos da sua conta no Leaks, como publicações aprovadas ou reprovadas.",
    robots: { index: false, follow: false },
};

export default async function NotificationsPage() {
    const viewer = await services.auth.getViewer();
    if (!viewer) {
        redirect("/login?redirectTo=/notifications");
    }
    const items = await services.notifications.list();

    return (
        <ContentPage title="Avisos" intro="Aprovações e reprovações das suas publicações com perfil. Publicações anônimas são acompanhadas pelo código.">
            <NotificationList items={items} />
        </ContentPage>
    );
}
