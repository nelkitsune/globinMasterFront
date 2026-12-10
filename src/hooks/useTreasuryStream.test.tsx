import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { affectsWallet, parseStreamEvent, RESYNC } from "@/lib/treasury/stream";
import { COALESCE_MS, POLL_MS, useTreasuryStream } from "./useTreasuryStream";

// TF-30..35 (tesorería, Etapa D: tiempo real)

class FakeEventSource {
  static CONNECTING = 0;
  static OPEN = 1;
  static CLOSED = 2;
  static instances: FakeEventSource[] = [];
  readyState = FakeEventSource.CONNECTING;
  onerror: (() => void) | null = null;
  closed = false;
  private listeners = new Map<string, Array<(e: MessageEvent<string>) => void>>();

  constructor(public url: string, public init?: EventSourceInit) {
    FakeEventSource.instances.push(this);
  }
  addEventListener(type: string, fn: (e: MessageEvent<string>) => void) {
    this.listeners.set(type, [...(this.listeners.get(type) ?? []), fn]);
  }
  close() {
    this.closed = true;
    this.readyState = FakeEventSource.CLOSED;
  }
  emit(type: string, data = "{}") {
    this.readyState = FakeEventSource.OPEN;
    for (const fn of this.listeners.get(type) ?? []) fn(new MessageEvent(type, { data }));
  }
  fail(closed: boolean) {
    this.readyState = closed ? FakeEventSource.CLOSED : FakeEventSource.CONNECTING;
    this.onerror?.();
  }
}

const last = () => FakeEventSource.instances[FakeEventSource.instances.length - 1];

describe("lib/treasury/stream", () => {
  it("TF-30: lee los eventos y decide qué monedero recargar", () => {
    expect(parseStreamEvent("movement", '{"walletIds":[3,"x"],"movementId":12}')).toEqual({ type: "movement", walletIds: [3], movementId: 12 });
    expect(parseStreamEvent("movement", '{"walletIds":[3],"movementId":null}').movementId).toBeNull();
    expect(parseStreamEvent("movement", "no es json")).toEqual(RESYNC);
    const theft = { type: "movement" as const, walletIds: [3], movementId: null };
    expect(affectsWallet([theft], 3)).toBe(true);
    expect(affectsWallet([theft], 4)).toBe(false);
    expect(affectsWallet([{ type: "settings", walletIds: [], movementId: null }], 4)).toBe(true);
  });
});

describe("useTreasuryStream", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    FakeEventSource.instances = [];
    vi.stubGlobal("EventSource", FakeEventSource);
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it("TF-31: se conecta a la campaña y junta los eventos seguidos en una sola tanda", () => {
    const onChange = vi.fn();
    const { result } = renderHook(() => useTreasuryStream(5, onChange));
    expect(last().url).toBe("/api/campaigns/5/treasury/stream");
    expect(result.current).toBe("connecting");
    act(() => last().emit("ready"));
    expect(result.current).toBe("live");
    act(() => {
      last().emit("movement", '{"walletIds":[2,3],"movementId":11}');
      last().emit("reveal", '{"walletIds":[3],"movementId":11}');
    });
    expect(onChange).not.toHaveBeenCalled();
    act(() => vi.advanceTimersByTime(COALESCE_MS));
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange.mock.calls[0][0].map((e: { type: string }) => e.type)).toEqual(["movement", "reveal"]);
  });

  it("TF-32: al reconectar pide todo de nuevo (por lo que se perdió en el medio)", () => {
    const onChange = vi.fn();
    const { result } = renderHook(() => useTreasuryStream(5, onChange));
    act(() => last().emit("ready"));
    act(() => last().fail(false));
    expect(result.current).toBe("connecting");
    act(() => last().emit("ready"));
    act(() => vi.advanceTimersByTime(COALESCE_MS));
    expect(onChange).toHaveBeenCalledWith([RESYNC]);
    expect(result.current).toBe("live");
  });

  it("TF-33: si el servidor rechaza la conexión, consulta cada 30 s y vuelve a intentar", () => {
    const onChange = vi.fn();
    const { result } = renderHook(() => useTreasuryStream(5, onChange));
    act(() => last().fail(true));
    expect(result.current).toBe("polling");
    expect(FakeEventSource.instances).toHaveLength(1);
    act(() => vi.advanceTimersByTime(POLL_MS + COALESCE_MS));
    expect(onChange).toHaveBeenCalledWith([RESYNC]);
    expect(FakeEventSource.instances).toHaveLength(2); // reintentó
    act(() => last().emit("ready"));
    expect(result.current).toBe("live");
    onChange.mockClear();
    act(() => vi.advanceTimersByTime(POLL_MS * 2));
    expect(onChange).not.toHaveBeenCalled(); // conectado: deja de consultar
  });

  it("TF-34: al desmontar cierra la conexión y no avisa nada más", () => {
    const onChange = vi.fn();
    const { unmount } = renderHook(() => useTreasuryStream(5, onChange));
    const es = last();
    act(() => es.emit("ready"));
    act(() => es.emit("movement", '{"walletIds":[3],"movementId":1}'));
    unmount();
    expect(es.closed).toBe(true);
    act(() => vi.advanceTimersByTime(POLL_MS));
    expect(onChange).not.toHaveBeenCalled();
  });

  it("TF-35: sin EventSource en el navegador, consulta cada 30 s", () => {
    vi.stubGlobal("EventSource", undefined);
    const onChange = vi.fn();
    const { result } = renderHook(() => useTreasuryStream(5, onChange));
    expect(result.current).toBe("polling");
    act(() => vi.advanceTimersByTime(POLL_MS + COALESCE_MS));
    expect(onChange).toHaveBeenCalledWith([RESYNC]);
  });
});
