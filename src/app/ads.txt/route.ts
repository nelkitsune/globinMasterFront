import { adsPublisherId } from "@/lib/ads/config";

/**
 * /ads.txt: declara qué cuenta de AdSense puede vender anuncios en este dominio. Google lo pide
 * para pagar los anuncios. Sin NEXT_PUBLIC_ADSENSE_CLIENT responde 404.
 * El último campo es el ID fijo de Google en el registro de vendedores de la IAB.
 */
export const dynamic = "force-static";

export function GET() {
  const publisher = adsPublisherId();
  if (!publisher) return new Response("Not found", { status: 404 });
  return new Response(`google.com, ${publisher}, DIRECT, f08c47fec0942fa0\n`, {
    headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "public, max-age=86400" },
  });
}
