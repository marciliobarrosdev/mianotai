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

/**
 * Endereço permanente do app publicado, usado para chamadas de máquina para máquina
 * (entregas do WhatsApp, disparo de push, avisos do Resend). Não muda com renomeações
 * do projeto nem com troca de domínio, e responde sem redirecionar.
 */
export const WEBHOOK_ORIGIN = "https://project--f54f07b5-8433-432b-b823-85fcefad1fdc.lovable.app";

export function webhookOrigin(): string {
  const fromEnv = (typeof process !== "undefined" ? process.env["PUBLIC_WEBHOOK_URL"] : "") || "";
  const clean = fromEnv.trim().replace(/\/+$/, "");
  return /^https:\/\//.test(clean) ? clean : WEBHOOK_ORIGIN;
}
