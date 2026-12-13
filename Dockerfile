# Imagen de producción del front (Next.js en modo standalone).
# Las rutas /api y /auth se reescriben al backend en el build: BACKEND_URL tiene que ser la
# dirección interna del backend (en el compose de producción, http://api:8080). /media va al
# servicio de imágenes (IMAGE_SERVICE_URL); en el compose de producción Caddy ya lo pasa directo.

FROM node:24-alpine AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund

FROM node:24-alpine AS build
WORKDIR /app
ARG BACKEND_URL=http://api:8080
ARG IMAGE_SERVICE_URL=http://images:3100
# Origen público (sitemap y robots.txt) y Google AdSense. Vacíos: sin anuncios.
ARG NEXT_PUBLIC_SITE_URL=
ARG NEXT_PUBLIC_ADSENSE_CLIENT=
ARG NEXT_PUBLIC_ADSENSE_SLOT_COMPENDIUM=
ARG NEXT_PUBLIC_ADSENSE_SLOT_TOOLS=
ENV BACKEND_URL=$BACKEND_URL     IMAGE_SERVICE_URL=$IMAGE_SERVICE_URL \
    NEXT_PUBLIC_SITE_URL=$NEXT_PUBLIC_SITE_URL \
    NEXT_PUBLIC_ADSENSE_CLIENT=$NEXT_PUBLIC_ADSENSE_CLIENT \
    NEXT_PUBLIC_ADSENSE_SLOT_COMPENDIUM=$NEXT_PUBLIC_ADSENSE_SLOT_COMPENDIUM \
    NEXT_PUBLIC_ADSENSE_SLOT_TOOLS=$NEXT_PUBLIC_ADSENSE_SLOT_TOOLS \
    NEXT_STANDALONE=1 \
    NEXT_TELEMETRY_DISABLED=1
COPY --from=deps /app/node_modules ./node_modules
COPY . .
# public/ puede no existir (git no guarda carpetas vacías): se crea para que el COPY de abajo no falle.
RUN mkdir -p public && npm run build

FROM node:24-alpine AS run
WORKDIR /app
ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    HOSTNAME=0.0.0.0 \
    PORT=3000
# El usuario "node" ya existe en la imagen oficial y no tiene privilegios.
COPY --from=build --chown=node:node /app/.next/standalone ./
COPY --from=build --chown=node:node /app/.next/static ./.next/static
COPY --from=build --chown=node:node /app/public ./public
USER node
EXPOSE 3000
CMD ["node", "server.js"]
