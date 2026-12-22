import os from "node:os";
import path from "node:path";
import { defineConfig, devices } from "@playwright/test";

/**
 * Pruebas end-to-end contra la aplicación real:
 *  - backend (jar) en el puerto 8081 sobre la base gm_test (separada de la de desarrollo);
 *  - frontend compilado en .next-e2e y servido en el puerto 3001;
 *  - servicio de imágenes (image-service) en el 3101, con una carpeta temporal propia: no
 *    comparte archivos ni secretos con el de desarrollo (3100).
 * Requisitos: MySQL de Docker levantado, gm_test creada e importada, y el jar compilado
 * (`./mvnw -DskipTests package` en GoblinMaster). Ver docs/testing.md.
 */
// E2E_API_PORT permite mover el backend si el 8081 está ocupado por otro programa
// (reuseExistingServer tomaría a ese programa por el backend).
const API_PORT = process.env.E2E_API_PORT ?? "8081";
const API = `http://localhost:${API_PORT}`;
const WEB = "http://localhost:3001";
const IMAGES_PORT = process.env.E2E_IMAGES_PORT ?? "3101";
const IMAGES = `http://127.0.0.1:${IMAGES_PORT}`;
// Secretos solo para esta prueba local (el servicio de los E2E escucha en 127.0.0.1 y se borra
// con la carpeta temporal). No son los de desarrollo ni los de producción.
const IMAGES_ENV = {
  IMAGE_SERVICE_TOKEN: "e2e-token-solo-para-pruebas-0123456789abcdef",
  IMAGE_URL_SIGNING_KEYS: "e2e:e2e-firma-solo-para-pruebas-0123456789abcdef",
};

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: false,
  workers: 1,
  retries: 0,
  timeout: 45_000,
  expect: { timeout: 10_000 },
  reporter: [["list"], ["html", { open: "never" }]],
  use: { baseURL: WEB, trace: "retain-on-failure", screenshot: "only-on-failure", locale: "es-AR" },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"] } },
    { name: "mobile", use: { ...devices["Pixel 7"] }, grep: /@mobile/ },
  ],
  webServer: [
    {
      command: "java -jar ../GoblinMaster/target/goblinmaster-0.0.1-SNAPSHOT.jar",
      cwd: "../GoblinMaster",
      url: `${API}/api/rules`,
      reuseExistingServer: true,
      timeout: 120_000,
      env: {
        SERVER_PORT: API_PORT,
        DB_URL: "jdbc:mysql://localhost:3307/gm_test?useSSL=false&allowPublicKeyRetrieval=true&serverTimezone=UTC",
        CORS_ALLOWED_ORIGINS: WEB,
        // Todos los escenarios registran usuarios desde la misma IP: el límite real se prueba en el backend (SE-05).
        RATE_LIMIT_REGISTER_PER_IP: "100000",
        RATE_LIMIT_LOGIN_PER_IP: "100000",
        RATE_LIMIT_DICE_PER_MINUTE: "100000",
        RATE_LIMIT_CRAFTING_PER_MINUTE: "100000",
        IMAGE_SERVICE_URL: IMAGES,
        // Sin barrido de huérfanas: el servicio de los E2E puede tener imágenes de corridas anteriores.
        IMAGE_ORPHAN_SWEEP_ENABLED: "false",
        ...IMAGES_ENV,
      },
    },
    {
      command: "npm run build && npm start",
      cwd: "../GoblinMaster/image-service",
      url: `${IMAGES}/health`,
      reuseExistingServer: true,
      timeout: 120_000,
      env: {
        HOST: "127.0.0.1",
        PORT: IMAGES_PORT,
        STORAGE_DIR: path.join(os.tmpdir(), "goblinmaster-e2e-images"),
        LOG_LEVEL: "warn",
        RATE_LIMIT_MEDIA_PER_MINUTE: "100000",
        RATE_LIMIT_INTERNAL_PER_MINUTE: "100000",
        ...IMAGES_ENV,
      },
    },
    {
      command: "npm run build && npx next start -p 3001",
      url: WEB,
      reuseExistingServer: true,
      timeout: 300_000,
      env: { NEXT_DIST_DIR: ".next-e2e", BACKEND_URL: API, IMAGE_SERVICE_URL: IMAGES },
    },
  ],
});
