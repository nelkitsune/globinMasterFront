"use client";

import { useTranslations } from "next-intl";
import type { ToolId } from "@/lib/routes";
import { Icon, type IconName } from "@/components/ui";
import { ToolLaunchButtons } from "./ToolLaunchButtons";

const TOOL_CARDS: Array<{ id: ToolId; icon: IconName; key: "initiative" | "dice" | "crafting" }> = [
  { id: "initiative", icon: "swords", key: "initiative" },
  { id: "dice", icon: "dice", key: "dice" },
  { id: "crafting", icon: "hammer", key: "crafting" },
];

/** Tarjetas de las herramientas de mesa con sus tres formas de abrirlas. */
export function ToolCards({ headingLevel = 2 }: { headingLevel?: 2 | 3 }) {
  const t = useTranslations("toolsPage");
  const Heading = headingLevel === 3 ? "h3" : "h2";
  return (
    <ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
      {TOOL_CARDS.map((tool) => (
        <li key={tool.id} className="flex flex-col gap-4 rounded-[var(--radius-card)] border border-line bg-paper p-5">
          <div className="flex items-start gap-3">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-moss-50 text-moss-700">
              <Icon name={tool.icon} size={22} />
            </span>
            <div>
              <Heading className="flex flex-wrap items-center gap-2 text-xl font-bold">
                {t(`${tool.key}.title`)}
              </Heading>
              <p className="mt-1 text-ink-soft">{t(`${tool.key}.text`)}</p>
            </div>
          </div>
          <div className="mt-auto">
            <ToolLaunchButtons tool={tool.id} size="sm" />
          </div>
        </li>
      ))}
    </ul>
  );
}
