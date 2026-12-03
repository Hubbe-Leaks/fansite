import { getMockMedia } from "@/lib/mock/media";

// MOCK: serve as fotos e banners enviados. Cada envio gera um id novo, então o cache pode ser eterno.
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
    const { id } = await params;
    const image = getMockMedia(id);
    if (!image) {
        return new Response("Imagem não encontrada.", { status: 404 });
    }
    return new Response(new Uint8Array(image), {
        headers: {
            "Content-Type": "image/webp",
            "Cache-Control": "public, max-age=31536000, immutable",
        },
    });
}
