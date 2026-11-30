import { validateVault, type Validated } from "./validate";

export async function importJsonFile(file: File): Promise<Validated> {
  if (file.size > 20 * 1024 * 1024) return { ok: false, error: "That file is too large." };
  try {
    const text = await file.text();
    const parsed: unknown = JSON.parse(text);
    const result = validateVault(parsed);
    if (result.ok) {
      const count = Object.keys(result.vault.nodes).length;
      result.warnings.push(`Imported ${count} note${count === 1 ? "" : "s"}.`);
    }
    return result;
  } catch {
    return { ok: false, error: "That file is not valid JSON." };
  }
}
