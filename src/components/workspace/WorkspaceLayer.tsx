"use client";

import { useEffect } from "react";
import { useTranslations } from "next-intl";
import { useAuthStore } from "@/store/useAuthStore";
import { useWorkspaceStore, type FloatingWindowState } from "@/store/useWorkspaceStore";
import { Icon, toast } from "@/components/ui";
import { FloatingWindow } from "./FloatingWindow";
import { openToolWindow } from "./openToolWindow";
import { TOOLS, useToolTitle } from "./tools";

function ToolWindow({ win }: { win: FloatingWindowState }) {
  const tw = useTranslations("windows");
  const close = useWorkspaceStore((s) => s.close);
  const title = useToolTitle(win.tool, win.campaignName);
  const tool = TOOLS[win.tool];
  return (
    <FloatingWindow
      win={win}
      title={title}
      icon={tool.icon}
      onPopOut={() => {
        if (openToolWindow(win.tool, win.campaignId)) close(win.id);
        else toast.error(tw("popupBlocked"));
      }}
    >
      {tool.render({ campaignId: win.campaignId, embedded: true })}
    </FloatingWindow>
  );
}

function MinimizedButton({ win }: { win: FloatingWindowState }) {
  const tw = useTranslations("windows");
  const restore = useWorkspaceStore((s) => s.restore);
  const title = useToolTitle(win.tool, win.campaignName);
  return (
    <li>
      <button
        type="button"
        onClick={() => restore(win.id)}
        aria-label={tw("restore", { title })}
        className="pointer-events-auto flex max-w-64 items-center gap-2 rounded-[var(--radius-control)] border border-line-strong bg-paper px-3 py-2 text-sm font-semibold shadow-[var(--shadow-float)] hover:bg-moss-50"
      >
        <Icon name={TOOLS[win.tool].icon} size={16} className="shrink-0 text-moss-700" />
        <span className="truncate">{title}</span>
      </button>
    </li>
  );
}

/**
 * Las ventanas flotantes de la app. Va en el layout, así siguen abiertas al navegar entre
 * páginas. Queda por encima del contenido (la barra de turno es z-20) y por debajo de la barra de
 * navegación (z-30, con sus menús), los modales (z-50) y los avisos. Las ventanas de campañas solo
 * se muestran con sesión.
 */
export function WorkspaceLayer() {
  const tw = useTranslations("windows");
  const windows = useWorkspaceStore((s) => s.windows);
  const hydrated = useAuthStore((s) => s.hydrated);
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);

  useEffect(() => {
    void useWorkspaceStore.persist.rehydrate();
    // Si la pantalla se achica, las ventanas vuelven a quedar a la vista.
    const onResize = () => {
      const { windows: list, setRect } = useWorkspaceStore.getState();
      list.forEach((w) => setRect(w.id, w));
    };
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  const visible = windows.filter((w) => w.campaignId === null || (hydrated && isAuthenticated));
  if (visible.length === 0) return null;
  const minimized = visible.filter((w) => w.minimized);

  return (
    <div className="pointer-events-none fixed inset-0 z-[25]" data-workspace="">
      {visible.map((w) => (
        <ToolWindow key={w.id} win={w} />
      ))}
      {minimized.length > 0 ? (
        <nav aria-label={tw("minimizedBar")} className="absolute bottom-3 left-3 right-3">
          <ul className="flex flex-wrap gap-2">
            {minimized.map((w) => (
              <MinimizedButton key={w.id} win={w} />
            ))}
          </ul>
        </nav>
      ) : null}
    </div>
  );
}
