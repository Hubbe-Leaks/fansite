import { Button } from "@/components/Button/Button";
import { ContentPage } from "@/components/ContentPage/ContentPage";

export default function NotFound() {
    return (
        <ContentPage title="Essa página sumiu do hotel" intro="O link pode estar errado ou a publicação foi removida.">
            <div>
                <Button href="/" variant="primary">
                    Voltar ao feed
                </Button>
            </div>
        </ContentPage>
    );
}
