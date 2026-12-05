import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

const withNextIntl = createNextIntlPlugin("./src/i18n/request.ts");

/**
 * Las rutas se normalizaron al español. Las direcciones anteriores redirigen a las
 * nuevas para no romper marcadores ni enlaces compartidos.
 */
const legacyRoutes: Array<[string, string]> = [
  ["/campaing", "/campanas"],
  ["/campaing/:id", "/campanas/:id"],
  ["/gestorDeIniciativa", "/iniciativa"],
  ["/miPerfil", "/perfil"],
  ["/homerules/rules", "/reglas-caseras"],
  ["/spells", "/conjuros"],
  ["/spells/class/:id", "/conjuros/clase/:id"],
  ["/spells/:id", "/conjuros/:id"],
  ["/feats", "/dotes"],
  ["/feats/:id", "/dotes/:id"],
  ["/rules", "/reglas"],
  ["/rules/:id", "/reglas/:id"],
  ["/dashboard", "/campanas"],
  ["/admin/feats", "/admin"],
  ["/admin/rules", "/admin"],
  ["/admin/spells", "/admin"],
];

/** Origen del backend. El navegador le habla a través de Next (rewrites), nunca directo. */
const backendUrl = (process.env.BACKEND_URL || "http://localhost:8080").replace(/\/+$/, "");

/**
 * Cabeceras de seguridad de todas las respuestas. La CSP no va acá: lleva un nonce por
 * petición y la arma src/middleware.ts. HSTS solo tiene efecto cuando el sitio se sirve por
 * https; en local los navegadores lo ignoran.
 */
const securityHeaders = [
  { key: "Strict-Transport-Security", value: "max-age=31536000; includeSubDomains" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(), usb=()" },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
];

const nextConfig: NextConfig = {
  // Los E2E compilan en otra carpeta para no pisar el build ni el servidor de desarrollo.
  distDir: process.env.NEXT_DIST_DIR || ".next",
  // La imagen de Docker compila en modo standalone (servidor mínimo con solo las dependencias que
  // usa). En local y en los E2E se sigue usando "next start", que no admite standalone.
  output: process.env.NEXT_STANDALONE === "1" ? "standalone" : undefined,
  // Los documentos legales se leen del disco en cada petición: se copian al build standalone.
  outputFileTracingIncludes: { "/legal/[doc]": ["./content/legal/**/*"] },
  poweredByHeader: false,
  // Next 15 manda los metadatos (title, description) por streaming al final del HTML, salvo para
  // una lista de bots. Acá salen siempre en el <head>: los genera el servidor con traducciones o
  // con el dato que la ficha ya espera, así que no agregan demora, y los lee cualquier cliente
  // (buscadores, vistas previas de enlaces, lectores de pantalla).
  htmlLimitedBots: /.*/,
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
  images: {
    // Las imágenes las redimensiona Cloudinary (src/lib/cloudinaryLoader.ts), no el servidor de Next.
    loader: "custom",
    loaderFile: "./src/lib/cloudinaryLoader.ts",
  },
  async rewrites() {
    return [
      { source: "/api/:path*", destination: `${backendUrl}/api/:path*` },
      { source: "/auth/:path*", destination: `${backendUrl}/auth/:path*` },
    ];
  },
  async redirects() {
    return legacyRoutes.map(([source, destination]) => ({ source, destination, permanent: true }));
  },
};

export default withNextIntl(nextConfig);
