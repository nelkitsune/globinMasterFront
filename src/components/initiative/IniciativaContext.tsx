"use client";

import { createContext, useContext, type ReactNode } from "react";
import { useStore } from "zustand";
import { useIniciativaStore, type IniciativaState, type IniciativaStore } from "@/store/useIniciativaStore";

type IniciativaContextValue = { store: IniciativaStore; readOnly: boolean };

const IniciativaContext = createContext<IniciativaContextValue>({ store: useIniciativaStore, readOnly: false });

/** Elige qué combate muestran los componentes de adentro: el local (por defecto) o el de una campaña. */
export function IniciativaProvider({ store, readOnly = false, children }: { store: IniciativaStore; readOnly?: boolean; children: ReactNode }) {
  return <IniciativaContext.Provider value={{ store, readOnly }}>{children}</IniciativaContext.Provider>;
}

/** Lee el combate del contexto con un selector, igual que un store de zustand. */
export function useIniciativa<T>(selector: (s: IniciativaState) => T): T {
  return useStore(useContext(IniciativaContext).store, selector);
}

/** true si el combate es de solo lectura (campaña archivada). */
export const useIniciativaReadOnly = () => useContext(IniciativaContext).readOnly;
