import { createFileRoute } from "@tanstack/react-router";
import { authenticateCronRequest } from "@/integrations/supabase/cron-auth";

// A cada minuto: entrega à MIA as mensagens que o servidor do WhatsApp recebeu
// mas não repassou ao MIAnota. Processa poucas por vez para responder rápido.
export const Route = createFileRoute("/api/public/cron/whatsapp-poll")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const authFailure = await authenticateCronRequest(request);
        if (authFailure) return authFailure;
        try {
          const { pollSupportEvolution } = await import("@/lib/whatsapp/support-poll.server");
          const result = await pollSupportEvolution({ budgetMs: 20_000, maxMessages: 3 });
          return Response.json({ ok: true, ...result });
        } catch (error) {
          console.error("[cron.whatsapp-poll]", error instanceof Error ? error.message : error);
          return Response.json({ ok: false }, { status: 500 });
        }
      },
    },
  },
});
