# Romaria 26 — P0: listagens sem consultas de lotação

Amostra 19/12: 780 operações. O site ocultou os números de vagas dos cards, mas as consultas continuam calculando a lotação para todo passeio. A conversão de cada registro chama getPackageRemainingCapacity, que relê o pacote, executa a expiração de reservas pendentes e agrega reservas ocupantes. Isso acontece também no widget de atendimento e no metadata do detalhe.

## Alterado
- Inicial, listagem de passeios e chat recebem o mesmo conjunto e metadados dos pacotes ativos, sem cálculos de lotação nem gatilho de expiração nesse caminho.
- Metadata faz somente leitura do pacote público. Detalhe continua calculando a capacidade atual e passa remainingPlaces ao formulário.
- React cache (memoização por requisição) para menu, configurações e lookup de pacote usado no metadata/detalhe. Não há cache persistente ou de usuário, capacidade, sessão, pagamentos ou reservas.
- Nenhuma alteração em schema, dados, transação de criação de reserva, regra de expiração, cron ou administração.

## Gate de produção
**Não publicar até validar em ambiente com banco isolado.** A listagem deixará de acionar a expiração de reservas; o detalhe e a criação de reserva ainda a chamam. O endpoint de cron administrativo existe, mas o vercel.json atual não agenda essa expiração; avaliar e validar um mecanismo periódico antes de aceitar o impacto de frescor dos dashboards/estados pendentes. Não testar o detalhe público ou criar reservas contra preview que compartilhe banco de produção, pois o detalhe atualmente pode escrever ao expirar pendentes.

Validação estática (Node 24): node --test tests/db-operations-p0.test.mjs. Build de preview; verificação de home, listagem, widget e metadata; testes integrados de lotação, concorrência para última vaga, reserva pendente expirada e capacidade devolvida, criação de reserva, pagamentos e regras de estado. Medição real após release com janela equivalente.
