import { describe, expect, it, vi } from "vitest";
import { onSessionMessage, SESSION_CHANNEL } from "./sessionChannel";

// SC-01 (Etapa 5): el cambio de idioma llega a las otras ventanas por el mismo canal que la sesión.
describe("sessionChannel", () => {
  it("SC-01: entrega login, logout y locale, e ignora lo demás", async () => {
    const received: string[] = [];
    const stop = onSessionMessage((m) => received.push(m.type));
    const other = new BroadcastChannel(SESSION_CHANNEL);
    for (const type of ["locale", "login", "otro", "logout"]) other.postMessage({ type });
    await vi.waitFor(() => expect(received).toEqual(["locale", "login", "logout"]));
    stop();
    other.close();
  });
});
