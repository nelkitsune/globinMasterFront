import type { NextConfig } from "next";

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

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [{ protocol: "https", hostname: "res.cloudinary.com" }],
  },
  async redirects() {
    return legacyRoutes.map(([source, destination]) => ({ source, destination, permanent: true }));
  },
};

export default nextConfig;
