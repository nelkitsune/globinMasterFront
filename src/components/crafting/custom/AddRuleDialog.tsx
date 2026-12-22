"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { Alert, Button, Field, Input, Modal, Select, Textarea } from "@/components/ui";
import type { RulesetRule } from "@/types/craftingRulesets";
import { ParamsEditor, type JsonObject } from "./ParamsEditor";

const NOTE_CATEGORIES = ["GENERAL", "MUNDANE", "MAGIC", "MATERIAL", "POISON", "CURSED"] as const;

export type NewRule = { kind: "MATERIAL" | "NOTE"; category?: string; name: string; summary: string | null; params?: JsonObject };

/**
 * Agregar una regla al conjunto: un material especial (se arma desde uno del libro, con otro código y otros costes)
 * o una nota para la mesa. El servidor valida el material con las mismas reglas que los del libro.
 */
export function AddRuleDialog({ kind, open, rules, busy, error, onClose, onAdd }: {
  kind: "MATERIAL" | "NOTE";
  open: boolean;
  /** Las reglas del conjunto (de ahí salen los materiales que sirven de modelo). */
  rules: RulesetRule[];
  busy: boolean;
  error: string | null;
  onClose: () => void;
  onAdd: (r: NewRule) => void;
}) {
  const t = useTranslations("crafting.custom.add");
  const tc = useTranslations("crafting.custom.categories");
  const models = rules.filter((r) => r.kind === "MATERIAL" && r.params);
  const [name, setName] = useState("");
  const [summary, setSummary] = useState("");
  const [category, setCategory] = useState<string>("GENERAL");
  const [model, setModel] = useState(models[0]?.code ?? "");
  const [params, setParams] = useState<JsonObject>(() => template(models[0]));

  const pickModel = (code: string) => {
    setModel(code);
    setParams(template(models.find((m) => m.code === code)));
  };

  const submit = () => {
    if (kind === "MATERIAL") onAdd({ kind, name: name.trim(), summary: summary.trim() || null, params });
    else onAdd({ kind, category, name: name.trim(), summary: summary.trim() || null });
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      busy={busy}
      size={kind === "MATERIAL" ? "xl" : "md"}
      title={t(kind === "MATERIAL" ? "materialTitle" : "noteTitle")}
      description={t(kind === "MATERIAL" ? "materialHint" : "noteHint")}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={busy}>{t("cancel")}</Button>
          <Button icon="plus" loading={busy} disabled={!name.trim()} onClick={submit}>{t("add")}</Button>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        {error ? <Alert tone="error">{error}</Alert> : null}
        <Field label={t("name")} required>
          {(f) => <Input id={f.id} maxLength={200} value={name} onChange={(e) => setName(e.target.value)} />}
        </Field>
        <Field label={t("summary")}>
          {(f) => <Textarea id={f.id} rows={3} maxLength={2000} value={summary} onChange={(e) => setSummary(e.target.value)} />}
        </Field>
        {kind === "NOTE" ? (
          <Field label={t("category")}>
            {(f) => (
              <Select id={f.id} value={category} onChange={(e) => setCategory(e.target.value)}>
                {NOTE_CATEGORIES.map((c) => <option key={c} value={c}>{tc(c)}</option>)}
              </Select>
            )}
          </Field>
        ) : (
          <>
            <Field label={t("model")} hint={t("modelHint")}>
              {(f) => (
                <Select id={f.id} aria-describedby={f.describedBy} value={model} onChange={(e) => pickModel(e.target.value)}>
                  {models.map((m) => <option key={m.code} value={m.code}>{m.name}</option>)}
                </Select>
              )}
            </Field>
            <ParamsEditor value={params} official={null} onChange={setParams} />
          </>
        )}
      </div>
    </Modal>
  );
}

/** Copia de los valores de un material del libro, sin su código (el material nuevo necesita uno propio). */
function template(model: RulesetRule | undefined): JsonObject {
  const p = structuredClone((model?.params ?? {}) as JsonObject);
  if ("material" in p) p.material = "";
  return p;
}
