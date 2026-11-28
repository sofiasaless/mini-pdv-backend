# Trabalho final - Desenvolvimento Mobile

## Identificação da Equipe

- **Disciplina**: Programação para Dispositivos Móveis
- **Período**: 2026.2
- **Projeto**: Mini PDV

Equipe:

| Nome completo       | Matrícula | Turma | Turno | GitHub       |
| ------------------- | --------- | ----- | ----- | ------------ |
| Sofia Sales Lima    | 556347    | 02    | Noite | @sofiasaless |
| Antonio Widney Lima | 552200    | 02    | Noite | @widneyl     |

### Descrição do projeto

O Mini PDV é uma solução de ponto de venda (PDV) voltada para bares e restaurantes de pequeno e médio porte que hoje
controlam o salão por comandas de papel. O caso de uso que motiva o projeto é concreto: um bar com um salão fixo de
mesas, dois ou três garçons revezando o atendimento e uma política de preços que muda ao longo da noite (happy hour e
promoções por horário). Nesse cenário, a comanda de papel gera três dores recorrentes:

1. **Erro na transmissão do pedido.** O garçom anota à mão e depois alguém transcreve para a cozinha/caixa, o que
   provoca itens esquecidos, quantidades trocadas e retrabalho.
2. **Estado das mesas não compartilhado.** Sem uma visão única do salão, dois garçons podem abrir a mesma mesa (pedido
   duplicado) ou um cliente fica sem atendimento porque ninguém sabe que a mesa está aguardando.
3. **Preço da venda se perde.** Como o valor do item pode mudar durante o turno, ao fechar a conta não se sabe qual preço
   foi praticado no momento de cada pedido — o total vira uma negociação manual e sujeita a discussão.

**Público-alvo.** Donos e gerentes desses estabelecimentos, que não têm um PDV de grande porte nem querem arcar com um
sistema caro, e os garçons que operam o salão pelo celular.

**Objetivo principal.** Substituir a comanda de papel por um PDV mobile multi-tenant — cada restaurante acessa somente
os próprios dados — que mantenha salão e comandas sincronizados. Para isso, o sistema gira em torno de restaurante,
mesas, cardápio, pedidos e funcionários, com autenticação própria por restaurante e perfis de acesso distintos
(garçom e gerente).

**Funcionalidades previstas:**

- Criação e gestão de mesas do salão (inclusive em lote, informando a quantidade), com estados livre, ocupada e fechada.
- Abertura de pedido por mesa com **bloqueio de pedido duplicado**: uma mesa só pode ter um pedido pendente por vez.
- Montagem do pedido a partir do cardápio do restaurante, gravando o **preço do item no momento da venda** (snapshot),
  de forma que alterações posteriores no cardápio não afetem contas já abertas.
- Cadastro de itens de cardápio (título e preço) por restaurante.
- Gestão de funcionários com perfis de garçom e gerente, por meio de login do restaurante e login de funcionário.

**Como ajuda o usuário.** Elimina a transcrição manual entre salão e cozinha/caixa, dá aos garçons uma fonte única e
atualizada do estado das mesas e garante um histórico fiel de preços no fechamento da conta.

**Próximos passos (ainda não implementados).** Fechamento da conta com divisão entre clientes, envio automático do
pedido para a cozinha/impressora, integração com meios de pagamento e modo offline com sincronização posterior — itens
que fazem parte da visão da solução, mas não do escopo já implementado nesta entrega.

### API REST

- Tecnologias: TypeScript, Node.js, Express, Firebase Firestore (NoSQL), Insomnia.
- Execução: [pré-requisitos, instalação, variáveis de ambiente e comandos para iniciar a API].
- Entidades: [nomes e atributos principais].
- Endpoints: [método HTTP, rota, finalidade e exemplo de entrada/saída].
- Validações: [regras e respostas de erro].
- Persistência: [como e onde os dados são armazenados].

### Aplicação mobile

[Protótipo](https://www.figma.com/design/gqgo0YGZtCXPUsIbT50PgB/Prot%C3%B3tipo-PDV-Mini?node-id=0-1&t=gwE4P98AwoZse6uR-1)

### Organização Git

main: [versão estável/entregável do projeto]. develop: [integração das funcionalidades em desenvolvimento]. feature/\*:
[branches específicas, por exemplo, feature/login ou feature/cadastro]. Contribuições: [relacione cada integrante às
funcionalidades, commits e/ou pull requests de sua responsabilidade, preferencialmente com links].
