// Traduz falhas de rede/HTTP do servidor Evolution em mensagens claras para o dono.
// 520–524 são códigos do proxy (Cloudflare) quando a VPS por trás não responde.
export const EVOLUTION_OFFLINE_MESSAGE =
  "Servidor do WhatsApp fora do ar: a VPS da Evolution não respondeu. Verifique se a VPS está ligada, se o Evolution está rodando e se a porta está liberada.";

export function isEvolutionOfflineStatus(status: number): boolean {
  return [502, 503, 504, 520, 521, 522, 523, 524].includes(status);
}

export function friendlyEvolutionError(input: { status?: number; networkError?: unknown }): string | null {
  if (input.networkError !== undefined && input.networkError !== null) return EVOLUTION_OFFLINE_MESSAGE;
  if (typeof input.status === "number" && isEvolutionOfflineStatus(input.status)) return EVOLUTION_OFFLINE_MESSAGE;
  return null;
}
