/** Texto para comparar en búsquedas: minúsculas y sin tildes ("Ácido" y "acido" coinciden). */
export const normalizeSearch = (text: string): string =>
  text.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
