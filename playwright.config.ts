import { defineConfig, devices } from "@playwright/test";

/**
 * Pruebas end-to-end contra la aplicación real:
 *  - backend (jar) en el puerto 8081 sobre la base gm_test (separada de la de desarrollo);
 *  - frontend compilado en .next-e2e y servido en el puerto 3001.
 * Requisitos: MySQL de Docker levantado, gm_test creada e importada, y el jar compilado
 * (`./mvnw -DskipTests package` en GoblinMaster). Ver docs/testing.md.
 */
// E2E_API_PORT permite mover el backend si el 8081 está ocupado por otro programa
// (reuseExistingServer tomaría a ese programa por el backend).
const API_PORT = process.env.E2E_API_PORT ?? "8081";
const API = `http://localhost:${API_PORT}`;
const WEB = "http://localhost:3001";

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
      },
    },
    {
      command: "npm run build && npx next start -p 3001",
      url: WEB,
      reuseExistingServer: true,
      timeout: 300_000,
      env: { NEXT_DIST_DIR: ".next-e2e", BACKEND_URL: API },
    },
  ],
});
