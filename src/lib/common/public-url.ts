/**
 * Endereço público oficial do MIAnota. Webhooks externos (WhatsApp) sempre apontam para cá,
 * nunca para a pré-visualização, que pode exigir login ou ficar fora do ar.
 */
export const OFFICIAL_ORIGIN = "https://mianota.zapyertech.com";

export function officialOrigin(): string {
  const fromEnv = (typeof process !== "undefined" ? process.env["PUBLIC_APP_URL"] : "") || "";
  const clean = fromEnv.trim().replace(/\/+$/, "");
  return /^https:\/\//.test(clean) ? clean : OFFICIAL_ORIGIN;
}
