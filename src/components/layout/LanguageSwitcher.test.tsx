import { beforeEach, describe, expect, it, vi } from "vitest";
import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

const refresh = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh, replace: vi.fn(), push: vi.fn() }) }));
vi.mock("@/api/profileApi", () => ({ updatePreferences: vi.fn(() => Promise.resolve()) }));

import { updatePreferences } from "@/api/profileApi";
import { useAuthStore } from "@/store/useAuthStore";
import { renderWithIntl } from "@/test/render";
import { LanguageSwitcher } from "./LanguageSwitcher";

const initial = useAuthStore.getState();

// FC-04
describe("LanguageSwitcher", () => {
  beforeEach(() => {
    useAuthStore.setState(initial, true);
    vi.mocked(updatePreferences).mockClear();
    refresh.mockClear();
  });

  it("sin sesión guarda la cookie y no llama al backend", async () => {
    renderWithIntl(<LanguageSwitcher />);
    await userEvent.click(screen.getByRole("button", { name: /en/i }));
    expect(document.cookie).toContain("NEXT_LOCALE=en");
    expect(updatePreferences).not.toHaveBeenCalled();
    expect(refresh).toHaveBeenCalled();
  });

  it("con sesión también guarda el idioma en el perfil", async () => {
    useAuthStore.setState({ isAuthenticated: true, user: { id: 1, username: "a", email: "a@b.co", role: "USER", user_code: null, avatar_url: null, locale: "es" } });
    renderWithIntl(<LanguageSwitcher />);
    await userEvent.click(screen.getByRole("button", { name: /en/i }));
    expect(updatePreferences).toHaveBeenCalledWith({ locale: "en" });
    expect(useAuthStore.getState().user?.locale).toBe("en");
  });

  it("elegir el idioma actual no hace nada", async () => {
    renderWithIntl(<LanguageSwitcher />);
    await userEvent.click(screen.getByRole("button", { name: /es/i }));
    expect(refresh).not.toHaveBeenCalled();
  });
});
