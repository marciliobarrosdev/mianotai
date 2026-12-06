# Conexão do WhatsApp por QR Code (Evolution)

## O que foi verificado
- As chaves estão configuradas, tanto em Secrets quanto no painel Master (o painel tem prioridade; ambos apontam para o mesmo servidor na Hostinger).
- O servidor Evolution da Hostinger **não responde**: teste direto daqui esgotou o tempo (15 s sem resposta). O MIAnota registrou "error code: 522" e "O servidor Evolution não respondeu (timeout)" às 16:27.
- 522 significa que o endereço existe, mas a VPS por trás dele está fora do ar ou bloqueando a porta. Não é erro de chave nem do MIAnota.

## O que você precisa fazer na Hostinger (VPS)
1. Abrir o painel da VPS e confirmar que ela está ligada.
2. Reiniciar o Evolution (ex.: `docker compose restart` na pasta do Evolution) e conferir se o container está "Up".
3. Confirmar que a porta do Evolution está liberada no firewall e que o proxy (Traefik/Nginx) está rodando.
4. Abrir o endereço do Evolution no navegador: deve aparecer uma mensagem de boas-vindas da API.

## O que eu farei no MIAnota (após aprovação)
1. Mensagem clara na tela do QR Code quando o servidor estiver fora do ar ("Servidor do WhatsApp fora do ar — verifique sua VPS"), em vez do erro técnico.
2. Botão "Testar servidor" na tela do QR Code, mostrando se o servidor respondeu e em quanto tempo.
3. Indicar na tela se as credenciais em uso vêm do painel ou de Secrets, com opção de voltar a usar as de Secrets.
4. Assim que o servidor voltar, testar a conexão, gerar o QR Code e reaplicar o endereço de entrega das mensagens.

## Detalhes técnicos
- Credenciais lidas por `resolveIntegration` (painel > env). Ajustes em `master-whatsapp.functions.ts` e `whatsapp-setup.tsx`; mapear 520–524/timeout para mensagem amigável.
