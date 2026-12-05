import { readFile } from "node:fs/promises";
import path from "node:path";
import type { LegalDocSlug } from "./legalDocList";

export { LEGAL_DOCS, isLegalDoc, type LegalDocSlug } from "./legalDocList";

/**
 * Lee un documento legal en el servidor. Por ahora existen solo en español: la versión en
 * inglés se traduce después de la revisión legal.
 */
export async function readLegalDoc(slug: LegalDocSlug): Promise<string> {
  return readFile(path.join(process.cwd(), "content", "legal", "es", `${slug}.md`), "utf8");
}
