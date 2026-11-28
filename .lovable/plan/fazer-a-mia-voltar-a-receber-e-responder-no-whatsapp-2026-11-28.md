# Fazer a MIA voltar a receber e responder no WhatsApp

## O que a investigação encontrou

- O número da MIA (+55 87 9631-6081) está **conectado** no servidor do WhatsApp, e o endereço de entrega já aponta para `https://mianota.zapyertech.com`, com a chave correta.
- O servidor do WhatsApp **recebeu** suas mensagens de hoje ("VINCULAR 06684677" às 18:51, "VINCULAR 53707097" às 18:56, "VINCULAR 31769855" às 19:03).
- Mas **nenhuma delas chegou ao MIAnota**: o registro do site oficial não mostra nenhuma entrega vinda do WhatsApp na última hora. A última mensagem que a MIA processou foi em 25/11.
- Por isso o código de vínculo "não faz nada" e gastos, receitas e compromissos não são registrados: a MIA nunca vê a mensagem.
- Problema extra: o WhatsApp passou a identificar seu número por um código interno (formato novo "@lid"). Hoje o MIAnota leria esse código como se fosse o telefone, então mesmo quando a mensagem chegar o vínculo ligaria o número errado.
- O endereço antigo `mianota.lovable.app` deixou de existir após a mudança de espaço de trabalho, e ainda é usado pelas notificações push, pelo aviso de e-mails do Resend, pelo link do e-mail de boas-vindas e pela página de implantação.

## O que será feito

1. **Ler o número real do remetente** quando o WhatsApp mandar o formato "@lid" (usar o telefone alternativo que vem junto), no canal central da MIA e nos números conectados pelos assinantes. Evita vincular o número errado e responder para o lugar errado.
2. **Busca de segurança das mensagens**: uma rotina a cada minuto pergunta ao servidor do WhatsApp pelas mensagens novas e entrega à MIA as que ainda não foram processadas (sem duplicar, ignorando grupos, mensagens enviadas pela própria MIA e mensagens antigas de antes da correção). Assim a MIA responde em até ~1 minuto mesmo se a entrega direta falhar.
3. **Registro de chegada**: guardar a hora da última entrega direta e da última busca, e mostrar isso no Master (WhatsApp central), com um botão "Buscar mensagens agora".
4. **Trocar o endereço antigo pelo oficial** em: notificações push, endereço de avisos do Resend (atualizar também na conta Resend), link do e-mail de boas-vindas, página de implantação.
5. **Testes de regra**: leitura do telefone no formato "@lid", filtro de mensagens (grupo, próprias, antigas, repetidas).
6. **Teste de ponta a ponta após publicar**: você gera um novo código em /app/conexao e envia "VINCULAR xxxxxxxx" do seu celular; depois "Gastei R$ 10,00 no lanche", "Recebi R$ 100,00 de cliente" e "Reunião amanhã às 15h". Eu confiro no banco que o vínculo, o gasto, a receita e o compromisso foram gravados e que a MIA respondeu.

## Importante

- As entregas do WhatsApp vão para o site publicado, então a correção só vale depois de **publicar**.
- O motivo exato de o servidor do WhatsApp (na Hostinger) não estar entregando não aparece daqui. Se quiser investigar a origem, confira os registros do Evolution no painel da Hostinger procurando erros de "webhook". A busca de segurança do item 2 faz a MIA funcionar mesmo assim.

## Detalhes técnicos

- Evolution 2.3.7, instância `marcia-support-ae341112b6`, estado `open`, webhook `enabled`, eventos `MESSAGES_UPSERT/MESSAGES_UPDATE`, token igual ao do banco. Logs do worker publicado: nenhum POST do Evolution.
- `@lid`: usar `key.remoteJidAlt` (ou `key.senderPn`) quando `remoteJid` termina em `@lid`; helper puro `resolveEvolutionPhone` em `src/lib/whatsapp/evolution-inbound-rules.ts`, usado em `support-whatsapp-webhook.ts` e `whatsapp-webhook.ts`.
- Poller: `POST /chat/findMessages/{instance}` (página recente), filtra `fromMe`, `@g.us`, `messageTimestamp` > max(último processado, implantação), dedupe por `provider_message_id` em `platform_support_message`; reaproveita o mesmo processamento do webhook extraído para `processEvolutionInbound()`. Agendado via `create_http_schedule` (`* * * * *`, rota `/api/public/cron/whatsapp-poll`, protegida pelo segredo de cron) e chamado também pelo botão do Master.
- Colunas novas em `platform_support_channel`: `last_webhook_at`, `last_poll_at` (migração).
- `dispatch_marcia_push()`: trocar URL para `https://mianota.zapyertech.com/api/public/push/dispatch` (migração). Resend: atualizar endpoint pelo conector; constantes em `emails.tsx`, `implantacao.tsx`, `welcome-email-rules.ts`, `ai-provider.server.ts` passam a usar `officialOrigin()`.
