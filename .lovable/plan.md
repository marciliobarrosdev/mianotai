# Corrigir a MIA no WhatsApp e os avisos diários

## O que encontrei
- A última mensagem recebida pela MIA no WhatsApp foi em 25/11. Nenhuma mensagem enviada hoje chegou ao sistema; o problema não é a MIA deixar de responder, é a mensagem não chegar até ela.
- O canal do WhatsApp (QR Code) foi reconectado hoje às 18:28. O endereço de recebimento é montado a partir da página de onde o Master clicou em conectar; se isso foi feito na pré-visualização, o WhatsApp passou a entregar as mensagens em um endereço que não é o oficial.
- Aviso das 20:00 (resumo de gastos do dia): já agendado corretamente.
- Aviso da manhã (contas e compromissos): hoje está às 10:00; você pediu 08:00.
- Modelo de IA ativo: Gemini (gemini-3.5-flash-lite), último teste OK, sem falhas seguidas.

## O que vou fazer
1. Confirmar com o serviço de WhatsApp para qual endereço as mensagens estão indo e apontá-lo sempre para o domínio oficial https://mianota.zapyertech.com, nunca para a pré-visualização.
2. Fazer o mesmo para os números conectados pelos assinantes, para que o problema não volte.
3. Simular mensagens de ponta a ponta: "Gastei R$ 42,90 no almoço", "Recebi R$ 1.500 de um cliente", "Marque reunião com cliente amanhã às 15h", "Lembrar de enviar mensagem ao cliente sexta 9h" — conferindo resposta, confirmação e o registro em Movimentações e no quadro Compromissos de /app/planejamento.
4. Ampliar o que a MIA reconhece como compromisso: reuniões, visitas, enviar mensagem a cliente, ligações e outros.
5. Mudar o aviso da manhã para 08:00 (contas a pagar, atrasadas, próximos dias e compromissos do dia), por WhatsApp e notificação no sistema. Manter o das 20:00.
6. Testar o modelo de IA ativo e o plano B automático, e conferir as telas no navegador.

## Detalhes técnicos
- `currentOrigin()` em `master-whatsapp.functions.ts` e `buildWebhookUrl` em `evolution.functions.ts` passam a usar a URL pública oficial fixa; reaplicar `evoSetWebhook` na instância `marcia-support-ae341112b6`.
- Agendamento `mianota-daily-reminders`: `0 13 * * *` → `0 11 * * *` (08:00 Brasília) via update_http_schedule; o resumo `0 23 * * *` fica.
- Avisos podem chegar até ~30 s após o horário.
- Testes de regra para intenção de compromisso e horário.

## Depende de você
- Depois da correção, enviar uma mensagem real para a MIA pelo WhatsApp para confirmar a chegada.
