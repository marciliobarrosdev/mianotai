# Compromissos completos: MIA pergunta, sistema mostra, edita, exclui e põe no calendário

## O que muda para o assinante

1. **MIA coleta tudo antes de agendar** (WhatsApp e "Falando com a MIA" no app)
   - Obrigatórios: descrição, data e horário. Se faltar algum, a MIA pergunta só o que falta (ex.: "Que horas é a reunião?").
   - Observação é opcional: com descrição, data e horário em mãos, a MIA pergunta "Quer acrescentar alguma observação? Se não, responda *não*."
   - Depois mostra o resumo (descrição, data, horário, observação) e grava. Respostas como "não", "sem observação" seguem sem observação.
   - Se a mensagem já trouxer tudo, incluindo a observação ("Reunião amanhã 15h, obs: levar contrato"), ela grava direto.

2. **Lista de compromissos em Planejamento** com três ações por item:
   - **Ver**: janela com descrição, data, horário, observação, origem (WhatsApp, MIA no app ou manual) e situação.
   - **Editar**: mesmos campos, salvar atualiza a lista e o calendário.
   - **Excluir**: pede confirmação antes de apagar.
   - O cadastro manual também passa a ter o campo de observação e exige horário.

3. **Compromissos no calendário**
   - Cada compromisso aparece no dia certo do calendário (mês e semana), com cor e ícone próprios, separado das contas.
   - Clicar nele no calendário abre a mesma janela de Ver/Editar/Excluir.
   - O filtro do calendário ganha a opção "Compromissos"; o arquivo de agenda exportado inclui os compromissos.

## Detalhes técnicos

- Banco: `fin_compromisso` já tem `titulo`, `data`, `hora`, `notas`, `status`. Nenhuma coluna nova. Conferir na implementação se a política permite UPDATE/DELETE para membros da empresa; se não, migração ajustando a política.
- Conversa em etapas: rascunho pendente em `marcia_ai_command` (status de espera) com os campos já obtidos; a próxima mensagem do mesmo usuário completa o rascunho. Regra pura `appointmentMissingField(draft)` → `"summary" | "date" | "time" | "notes_question" | null` em `finance-command-rules.ts`, usada pelo WhatsApp e pelo chat do app.
- `saveAppointment` passa a gravar `notas` e exige `hora`.
- Novas funções de servidor em `appointments.functions.ts`: `updateAppointment`, `deleteAppointment` (com checagem de empresa).
- `planner-view.tsx` recebe os compromissos do mês e os desenha nas células; `appointments-panel.tsx` ganha diálogo de ver/editar e confirmação de exclusão.
- Testes: regra de campos faltantes (sem horário pergunta horário; tudo preenchido pergunta observação; "não" encerra sem observação) e o texto de confirmação.
- Verificação no navegador: criar, ver, editar, excluir e conferir no calendário; simular conversa pelo chat do app.
