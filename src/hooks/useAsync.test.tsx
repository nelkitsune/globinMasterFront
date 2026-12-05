import { act, renderHook, waitFor } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { useState, type ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";
import es from "../../messages/es.json";
import { useAsync } from "./useAsync";

let setLocale: (l: "es" | "en") => void = () => undefined;

function Wrapper({ children }: { children: ReactNode }) {
  const [locale, set] = useState<"es" | "en">("es");
  setLocale = set;
  return (
    <NextIntlClientProvider locale={locale} messages={es} timeZone="UTC">
      {children}
    </NextIntlClientProvider>
  );
}

const deferred = <T,>() => {
  let resolve!: (v: T) => void;
  const promise = new Promise<T>((r) => (resolve = r));
  return { promise, resolve };
};

// FC-08
describe("useAsync", () => {
  it("pasa de cargando a los datos", async () => {
    const { result } = renderHook(() => useAsync(() => Promise.resolve(42), []), { wrapper: Wrapper });
    expect(result.current.loading).toBe(true);
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.data).toBe(42);
    expect(result.current.error).toBeNull();
  });

  it("expone el error y el estado HTTP, y reintenta con reload", async () => {
    const fn = vi
      .fn<() => Promise<string>>()
      .mockRejectedValueOnce({ isAxiosError: true, response: { status: 404, data: {} } })
      .mockResolvedValueOnce("ok");
    const { result } = renderHook(() => useAsync(fn, []), { wrapper: Wrapper });
    await waitFor(() => expect(result.current.status).toBe(404));
    expect(result.current.error).toBeTruthy();
    act(() => result.current.reload());
    await waitFor(() => expect(result.current.data).toBe("ok"));
    expect(result.current.error).toBeNull();
    expect(fn).toHaveBeenCalledTimes(2);
  });

  it("descarta la respuesta de una carga anterior si cambian las dependencias", async () => {
    const first = deferred<string>();
    const second = deferred<string>();
    const { result, rerender } = renderHook(({ id }) => useAsync(() => (id === 1 ? first.promise : second.promise), [id]), {
      wrapper: Wrapper,
      initialProps: { id: 1 },
    });
    rerender({ id: 2 });
    second.resolve("dos");
    await waitFor(() => expect(result.current.data).toBe("dos"));
    await act(async () => first.resolve("uno"));
    expect(result.current.data).toBe("dos");
  });

  it("no carga si está deshabilitado", () => {
    const fn = vi.fn(() => Promise.resolve(1));
    const { result } = renderHook(() => useAsync(fn, [], { enabled: false }), { wrapper: Wrapper });
    expect(fn).not.toHaveBeenCalled();
    expect(result.current.loading).toBe(false);
  });

  it("con initialData no repite la primera carga, pero sí las siguientes", async () => {
    const fn = vi.fn((id: number) => Promise.resolve(`dato ${id}`));
    const { result, rerender } = renderHook(({ id }) => useAsync(() => fn(id), [id], { initialData: "del servidor" }), {
      wrapper: Wrapper,
      initialProps: { id: 1 },
    });
    expect(result.current).toMatchObject({ data: "del servidor", loading: false });
    expect(fn).not.toHaveBeenCalled();
    rerender({ id: 2 });
    await waitFor(() => expect(result.current.data).toBe("dato 2"));
    act(() => setLocale("en"));
    await waitFor(() => expect(fn).toHaveBeenCalledTimes(2));
  });

  it("vuelve a cargar al cambiar el idioma de la interfaz", async () => {
    const fn = vi.fn(() => Promise.resolve("x"));
    const { result } = renderHook(() => useAsync(fn, []), { wrapper: Wrapper });
    await waitFor(() => expect(result.current.loading).toBe(false));
    act(() => setLocale("en"));
    await waitFor(() => expect(fn).toHaveBeenCalledTimes(2));
  });
});
