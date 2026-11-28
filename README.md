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
- Fechamento da conta em duas etapas: pedir a conta (mesa bloqueada para novos itens) e confirmar o pagamento
  (pedido encerrado e enviado ao histórico).
- Transferência de linhas de itens entre mesas, de forma atômica, restrita ao gerente.
- Histórico de pedidos encerrados, consultável pelo gerente.
- Cadastro de itens de cardápio (título e preço) por restaurante.
- Gestão de funcionários com perfis de garçom e gerente, por meio de login do restaurante e login de funcionário.

**Como ajuda o usuário.** Elimina a transcrição manual entre salão e cozinha/caixa, dá aos garçons uma fonte única e
atualizada do estado das mesas e garante um histórico fiel de preços no fechamento da conta.

**Próximos passos (ainda não implementados).** Fechamento da conta com divisão entre clientes, envio automático do
pedido para a cozinha/impressora, integração com meios de pagamento e modo offline com sincronização posterior — itens
que fazem parte da visão da solução, mas não do escopo já implementado nesta entrega.

### API REST

**Tecnologias.** TypeScript, Node.js, Express 4, Firebase Admin SDK (Authentication + Firestore), `class-validator` e
`class-transformer` para validação, `bcrypt` para hash de senhas, `ts-node-dev` para desenvolvimento e ESLint para
lint. Os testes manuais dos endpoints foram feitos no Insomnia.

**Execução.**

Pré-requisitos:

- Node.js 20+ e npm.
- Projeto Firebase com **Authentication (e-mail/senha)** e **Firestore** habilitados.
- Chave de conta de serviço do Firebase (Admin SDK) em um arquivo JSON.

Instalação:

```bash
git clone https://github.com/sofiasaless/mini-pdv-backend.git
cd mini-pdv-backend
npm install
```

Variáveis de ambiente (`.env` na raiz):

```env
PORT=3000
FIREBASE_WEB_API_KEY=sua-chave-web-do-firebase
FIREBASE_SERVICE_ACCOUNT_PATH=./pdv-mini-firebase-adminsdk-fbsvc-8420029229.json
```

- `PORT` (opcional): porta HTTP da API. Padrão `3000`.
- `FIREBASE_WEB_API_KEY` (obrigatória): chave web usada no login do restaurante via Identity Toolkit.
- `FIREBASE_SERVICE_ACCOUNT_PATH` (opcional): caminho do JSON da conta de serviço. Se omitido, a API usa o arquivo
  `pdv-mini-firebase-adminsdk-fbsvc-8420029229.json` na raiz do projeto.

Comandos:

```bash
npm run dev        # inicia com ts-node-dev em modo watch
npm run build      # compila o TypeScript para dist/
npm start          # executa a versão compilada
npm run typecheck  # checagem de tipos sem emitir arquivos
npm run lint       # ESLint
```

A API sobe em `http://localhost:3000` e expõe `GET /health` para verificação rápida.

**Entidades.**

| Entidade          | Coleção             | Atributos principais                                                                                               |
| ----------------- | ------------------- | ------------------------------------------------------------------------------------------------------------------ |
| `Restaurant`      | `restaurants`       | `id`, `name`, `email`, `address`, `createdAt`                                                                      |
| `User`            | `users`             | `id`, `name`, `password` (hash bcrypt), `type` (`Garçom` \| `Gerente`), `restaurantRef`, `createdAt`               |
| `RestaurantTable` | `restaurant_tables` | `id`, `restaurantRef`, `number`, `createdAt`                                                                       |
| `MenuItem`        | `menu_items`        | `id`, `restaurantRef`, `title`, `price`, `createdAt`                                                               |
| `Order`           | `orders`            | `id`, `restaurantRef`, `restaurantTableRef`, `status`, `isPaid`, `finishedAt?`, `orderItemSnapshot[]`, `createdAt` |

O `Order` guarda um **snapshot** dos itens vendidos em `orderItemSnapshot`, com `id`, `title`, `price`, `quantity` e
`createdAt`. O preço fica congelado no momento do lançamento e não muda se o cardápio for editado depois.

Estados do pedido e reflexo na mesa:

| Status do pedido | Significado                              | Mesa no app        |
| ---------------- | ---------------------------------------- | ------------------ |
| `Ocupada`        | pedido aberto, aceita novos itens        | ocupada (verde)    |
| `Fechada`        | conta pedida, bloqueada para novos itens | fechada (vermelha) |
| `Encerrado`      | conta paga, disponível no histórico      | livre (sem pedido) |

Uma mesa é considerada **livre** quando não possui pedido pendente (`isPaid = false`). Pedidos `Encerrado` não aparecem
na mesa.

**Endpoints.**

Autenticação das rotas protegidas:

- `Authorization: Bearer <idToken do Firebase>`
- `X-Employee-Id: <id do funcionário>` (opcional). Sem o header, a requisição é tratada como o proprietário/gerente.
  Com o header, o papel (`Garçom` ou `Gerente`) vem do cadastro do funcionário.

| Método | Rota                       | Acesso      | Finalidade                                                  |
| ------ | -------------------------- | ----------- | ----------------------------------------------------------- |
| GET    | `/health`                  | público     | Verificação de saúde da API                                 |
| POST   | `/auth/login`              | público     | Login do restaurante (Firebase) e retorno do `idToken`      |
| POST   | `/auth/employee-login`     | autenticado | Login do funcionário por nome e senha dentro do restaurante |
| GET    | `/restaurants/me`          | autenticado | Dados do restaurante logado                                 |
| POST   | `/restaurants`             | público     | Cria restaurante + gerente inicial                          |
| PUT    | `/restaurants`             | gerente     | Atualiza o restaurante logado                               |
| DELETE | `/restaurants`             | gerente     | Remove o restaurante logado                                 |
| GET    | `/users`                   | gerente     | Lista funcionários (sem senha)                              |
| GET    | `/users/:id`               | gerente     | Busca funcionário                                           |
| POST   | `/users`                   | gerente     | Cria funcionário                                            |
| PUT    | `/users/:id`               | gerente     | Atualiza funcionário                                        |
| DELETE | `/users/:id`               | gerente     | Remove funcionário (não permite remover o último gerente)   |
| GET    | `/restaurant-tables`       | autenticado | Lista mesas com o pedido pendente associado                 |
| GET    | `/restaurant-tables/:id`   | autenticado | Detalhe da mesa com o pedido pendente                       |
| POST   | `/restaurant-tables`       | gerente     | Cria uma mesa                                               |
| POST   | `/restaurant-tables/bulk`  | gerente     | Cria mesas em lote (`quantity`)                             |
| PUT    | `/restaurant-tables/:id`   | gerente     | Atualiza o número da mesa                                   |
| DELETE | `/restaurant-tables/:id`   | gerente     | Remove a mesa                                               |
| GET    | `/menu-items`              | autenticado | Lista o cardápio do restaurante                             |
| GET    | `/menu-items/:id`          | autenticado | Detalhe do item                                             |
| POST   | `/menu-items`              | gerente     | Cria item do cardápio                                       |
| PUT    | `/menu-items/:id`          | gerente     | Atualiza item                                               |
| DELETE | `/menu-items/:id`          | gerente     | Remove item                                                 |
| GET    | `/orders`                  | autenticado | Lista pedidos do restaurante                                |
| GET    | `/orders/history`          | gerente     | Lista pedidos `Encerrado`, mais recentes primeiro           |
| GET    | `/orders/:id`              | autenticado | Detalhe do pedido                                           |
| POST   | `/orders`                  | autenticado | Abre pedido para uma mesa (bloqueia duplicidade)            |
| POST   | `/orders/transfer`         | gerente     | Transfere linhas de itens entre mesas (transação)           |
| PUT    | `/orders/add-items/:id`    | autenticado | Adiciona itens a um pedido `Ocupada`                        |
| PUT    | `/orders/remove-items/:id` | gerente     | Remove itens de um pedido `Ocupada`                         |
| PUT    | `/orders/request-bill/:id` | autenticado | Pede a conta (`Ocupada` → `Fechada`)                        |
| PUT    | `/orders/finish/:id`       | autenticado | Confirma o pagamento (`Fechada` → `Encerrado`)              |
| PUT    | `/orders/reopen/:id`       | autenticado | Reabre a mesa (`Fechada` → `Ocupada`)                       |
| DELETE | `/orders/:id`              | autenticado | Remove um pedido                                            |

Exemplos de entrada e saída:

```http
POST /auth/login
Content-Type: application/json

{ "email": "restaurante@email.com", "password": "123456" }
```

```json
{ "token": "<firebase-id-token>" }
```

```http
POST /orders
Authorization: Bearer <token>
Content-Type: application/json

{
  "orderItemSnapshot": [
    {
      "id": "item-1",
      "title": "Cerveja",
      "price": 8,
      "quantity": 2,
      "createdAt": "2026-11-28T20:00:00.000Z"
    }
  ],
  "status": "Ocupada",
  "isPaid": false,
  "restaurantTableRef": "<id-da-mesa>"
}
```

Resposta `201` com o pedido criado (`id`, `createdAt`, `status`, `isPaid`, `orderItemSnapshot`, `restaurantTableRef`).

```http
POST /orders/transfer
Authorization: Bearer <token>
X-Employee-Id: <id-do-gerente>
Content-Type: application/json

{
  "sourceOrderId": "<pedido-origem>",
  "destinationTableId": "<mesa-destino>",
  "itemIds": ["item-1", "item-2"]
}
```

```json
{
  "source": null,
  "destination": {
    "id": "novo-pedido",
    "status": "Ocupada",
    "isPaid": false,
    "restaurantTableRef": "<mesa-destino>",
    "orderItemSnapshot": [
      {
        "id": "novo-item",
        "title": "Cerveja",
        "price": 8,
        "quantity": 2,
        "createdAt": "2026-11-28T20:00:00.000Z"
      }
    ]
  }
}
```

`source` é `null` quando todos os itens são transferidos e o pedido de origem é descartado.

**Validações e respostas de erro.**

- Os DTOs usam `class-validator`. Corpo inválido retorna `400` com
  `{ "message": "Validation failed", "errors": [{ "property": "...", "constraints": { ... } }] }`.
- `401`: token ausente/inválido, credenciais inválidas ou funcionário não identificado.
- `403`: rota restrita a gerente acessada por garçom.
- `404`: recurso inexistente ou de outro restaurante (o escopo por `restaurantRef` é aplicado nas consultas).
- `409`: conflitos de domínio, como mesa com pedido pendente, transição de status inválida, transferência com item já
  removido, destino aguardando pagamento ou tentativa de remover o último gerente.
- `500`: erro inesperado.

Regras principais:

- E-mail válido; senha do restaurante com no mínimo 6 caracteres; senha de funcionário com no mínimo 4 no login e 6 no
  cadastro.
- `price >= 0` e `quantity >= 1` nos itens.
- No máximo um pedido pendente por mesa.
- Itens só podem ser adicionados/removidos em pedido `Ocupada`.
- Ações de gerente: CRUD de funcionários, CRUD de cardápio, CRUD de mesas, remoção de itens, transferência e histórico.
- A transferência é atômica (`runTransaction`): se qualquer validação falhar, origem e destino ficam intactos.

**Persistência.**

Os dados ficam no **Firebase Firestore** (NoSQL), acessado pelo Admin SDK com conta de serviço. As coleções são
`restaurants`, `users`, `restaurant_tables`, `menu_items` e `orders`. Cada documento carrega `restaurantRef` (exceto o
próprio restaurante) para isolar os dados por estabelecimento. Os itens do pedido são embutidos em
`orders.orderItemSnapshot`, e a transferência entre mesas usa uma transação do Firestore para não duplicar nem perder
itens. Datas são gravadas como `Timestamp` do Firestore e convertidas para `Date` na leitura.

### Aplicação mobile

O aplicativo móvel que consome esta API está no repositório
[widneyl/pdv-mini](https://github.com/widneyl/pdv-mini), desenvolvido em Expo/React Native com TypeScript e Tamagui.
Ele cobre login do restaurante, seleção de funcionário, salão de mesas, cardápio, pedidos, transferência de itens e
histórico de pedidos encerrados. O detalhamento de telas, execução e integração está no README do repositório mobile.

[Protótipo](https://www.figma.com/design/gqgo0YGZtCXPUsIbT50PgB/Prot%C3%B3tipo-PDV-Mini?node-id=0-1&t=gwE4P98AwoZse6uR-1)

### Organização Git

O repositório segue um fluxo com branches de funcionalidade integradas por pull request:

- `main`: versão estável/entregável do projeto.
- `develop`: integração das funcionalidades em desenvolvimento.
- `feature/*` / `task/*`: branches específicas, como `task/cruds`, usadas para desenvolver e revisar cada entrega antes
  do merge em `develop`.

Contribuições:

| Integrante          | GitHub       | Contribuições no backend                                                                                                                                                                   |
| ------------------- | ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Sofia Sales Lima    | @sofiasaless | Estrutura inicial, autenticação Firebase + middleware, CRUDs base, mesas em lote, ciclo de vida dos pedidos, transferência transacional, histórico e restrições de papel. PRs #1, #2 e #3. |
| Antonio Widney Lima | @widneyl     | Aplicativo mobile consumidor da API (repositório [widneyl/pdv-mini](https://github.com/widneyl/pdv-mini)), incluindo fluxo de login, telas de salão e integração com os endpoints.         |

Os pull requests do backend estão em
[sofiasaless/mini-pdv-backend/pulls](https://github.com/sofiasaless/mini-pdv-backend/pulls).
