# Mundo Ki Sabor: pedidos pelo celular

Sistema de pedidos da **Mundo Ki Sabor**, sorveteria e açaiteria de Sant'Ana do Livramento (RS). A cliente monta o açaí no celular com prévia em 3D, escolhe milkshakes e sorvetes, paga com Pix ou cartão e acompanha o preparo. A loja recebe os pedidos num painel e um telão no balcão chama as senhas.

Feito a partir do [SelfCheckApp](https://github.com/Dot010/SelfCheckApp), projeto de autoatendimento do mesmo autor.

O projeto é construído em partes, uma branch por parte:

| Parte | Branch               | O que entra                                                                                                        |
| ----- | -------------------- | ------------------------------------------------------------------------------------------------------------------ |
| 1     | `feat/ki-sabor-base` | Cardápio da Ki Sabor (combos, monta o teu, milkshakes e sorvetes), cores, fontes e ilustrações                     |
| 2     | `feat/visual-previa` | Visual da prévia: carregamento, capa com copo 3D, cardápio de parede, canhoto e ficha de senha                     |
| 3     | `feat/delivery`      | Delivery: pedido com nome e WhatsApp (Brasil ou Uruguai) no lugar do CPF, entrega por bairro, pagamento na entrega |

## Tecnologias

- Next.js 15 (App Router, Server Components e Server Actions)
- React 19 e TypeScript
- Tailwind CSS e shadcn/ui
- Prisma ORM com PostgreSQL
- Stripe Checkout e webhooks
- Zod e React Hook Form para validação
- three.js e GSAP na prévia 3D do açaí
- Vitest, Playwright e GitHub Actions

## Cardápio

O seed cria a **Mundo Ki Sabor** com o cardápio do Instagram da loja: monta o teu açaí (300, 500 e 700 ml), os combos Clássico, Ki Sabor, Gourmet e Tropical, 13 milkshakes (440 e 550 ml) e 8 sorvetes especiais. Os preços dos adicionais e as taxas de entrega por bairro são de exemplo até a loja confirmar. As ilustrações são originais, em SVG, e ficam em `public/kisabor`.

## Funcionalidades

- Delivery em Sant'Ana do Livramento e Rivera: o cliente escolhe o bairro, vê a taxa na hora e informa rua, número, complemento e referência. Pedido mínimo opcional e link pro WhatsApp da loja se o bairro não estiver na lista
- Também retirar na loja e, com totem, comer aqui. A loja liga e desliga cada opção no painel
- Cardápio por categorias, página de produto e sacola salva no navegador
- Monta o teu açaí: tamanho, adicionais com preço e limite de escolhas, observação e prévia em 3D (three.js + GSAP)
- Checkout com nome e WhatsApp, do Brasil (+55) ou do Uruguai (+598)
- Pagamento com Pix, cartão ou boleto pelo Stripe Checkout, ou, no delivery, na entrega: dinheiro em reais ou pesos uruguaios (com a cotação definida pela loja e troco) ou maquininha. Pedidos de pagar na entrega vão direto pra cozinha, e o painel mostra quanto cobrar e quanto levar de troco
- Status do pedido atualizado pelo webhook do Stripe, inclusive para pagamentos assíncronos (Pix e boleto)
- Consulta de pedidos pelo WhatsApp, guardado em cookie e nunca na URL (o celular que fez o pedido abre direto)
- Status do pedido atualizado sozinho enquanto ele está em andamento, com aviso quando fica pronto
- Modo totem: abra qualquer página com `?totem=1` no aparelho do balcão. Depois de 60 s sem uso ele pergunta "Ainda está aí?" e, sem resposta, limpa a sacola e o número e volta ao início (`?totem=0` desliga)

### Modo demonstração (`DEMO_MODE="true"`)

Feito para a versão pública do portfólio, para qualquer pessoa testar sem cadastro:

- A tela inicial explica a demonstração e leva ao painel da cozinha e ao telão
- Login no painel com um clique
- No checkout, aviso do cartão de teste do Stripe e botão que preenche nome e um WhatsApp de teste
- A loja fica aberta 24 horas, para visitantes de qualquer fuso
- Todo dia às 3h (horário de Brasília) os dados voltam ao original, desfazendo o que os visitantes mudaram (Vercel Cron em `vercel.json`)

### Telão de senhas (`/kisabor/telao`)

- Números em preparo e prontos para retirar, para uma TV no balcão (pedidos de delivery não aparecem)
- Destaque e aviso sonoro (após um toque em "Ativar som") quando um pedido fica pronto

### Painel do restaurante (`/kisabor/admin`)

- Login com senha (hash scrypt) e sessão em cookie assinado (JWT)
- Quadro de pedidos: Novos → Em preparo → Prontos → (Saiu pra entrega) → Entregue, com atualização automática e som quando chega pedido novo
- Cada pedido tem botão de WhatsApp com mensagem pronta pro cliente e, no delivery, botão que abre o endereço no Google Maps
- Cardápio: marcar produtos como esgotados e editar nome, descrição e preço
- Configurações: pausar pedidos, dados da loja, horário de funcionamento por dia e delivery (bairros e taxas de Livramento e Rivera, pedido mínimo, WhatsApp da loja, pagamento na entrega, cotação do peso e quais opções de pedido ficam ligadas)

## Decisões técnicas

- **Preços em centavos (inteiros).** Valores monetários nunca usam ponto flutuante, evitando erros de arredondamento no total e no Stripe.
- **O servidor não confia no cliente.** Server Actions validam a entrada com Zod e buscam preços e itens no banco. A sessão do Stripe é montada a partir do pedido salvo.
- **Opções validadas no servidor.** Tamanho e complementos são conferidos contra os grupos do produto (mínimo, máximo e se a opção pertence ao produto), e o preço é recalculado pelo banco. O pedido guarda uma cópia das opções escolhidas.
- **Autenticação sem dependências pesadas.** Senhas com `scrypt` do próprio Node e sessão em JWT assinado com `jose`. O middleware protege as páginas do painel e cada server action confere a sessão de novo, porque actions podem ser chamadas diretamente.
- **Horário local do restaurante.** "Hoje", "aberto agora" e os horários de pedidos usam o fuso de São Paulo, independente do fuso do servidor.
- **Atualização por consulta periódica.** Pedidos, painel e telão recarregam os dados a cada poucos segundos (`router.refresh()`), só enquanto a aba está visível e, para o cliente, só enquanto há pedido em andamento. Em hospedagem serverless (Vercel) conexões longas como WebSocket não ficam abertas, então consultar periodicamente é o caminho mais confiável.
- **Webhook idempotente.** Só pedidos pendentes mudam de status, então eventos repetidos do Stripe não causam efeitos duplicados.
- **Testes onde o erro custa caro.** Os testes unitários cobrem telefone (Brasil e Uruguai), regras de opções e preço, horário de funcionamento, senha e sessão. O teste ponta a ponta faz o caminho inteiro: monta um açaí, cria o pedido, confirma o pagamento por um webhook assinado (enviado duas vezes, para provar a idempotência), avança o pedido no painel e confere o telão e a tela do cliente.

## Estrutura

```text
src/
├── app/
│   ├── [slug]/                 # Páginas de cada restaurante
│   │   ├── menu/               # Cardápio, produto, sacola e checkout
│   │   │   ├── actions/        # Server Actions (criar pedido, checkout)
│   │   │   └── contexts/       # Contexto da sacola
│   │   ├── orders/             # Acompanhamento de pedidos
│   │   ├── admin/              # Painel do restaurante (login, pedidos, cardápio, configurações)
│   │   └── telao/              # Telão de senhas
│   └── api/webhooks/stripe/    # Webhook do Stripe
├── components/                 # Componentes compartilhados e shadcn/ui
├── data/                       # Consultas reutilizáveis
├── helpers/                    # Moeda, opções, status e horário do restaurante
├── lib/                        # Prisma, Stripe, autenticação, telefone, cena 3D
└── middleware.ts               # Protege o painel
prisma/
├── schema.prisma
├── migrations/
└── seed.ts
tests/
├── unit/                       # Vitest
└── e2e/                        # Playwright
```

## Rodando localmente

Pré-requisitos: Node.js 20+, PostgreSQL e a [Stripe CLI](https://docs.stripe.com/stripe-cli).

```bash
git clone https://github.com/Dot010/ki-sabor-pedidos.git
cd ki-sabor-pedidos
npm install
cp .env.example .env   # preencha as variáveis
npx prisma migrate dev
npx prisma db seed
npm run dev
```

Acesse http://localhost:3000. A página inicial leva ao primeiro restaurante cadastrado. O painel fica em http://localhost:3000/kisabor/admin (login de demonstração: `demo@kisabor.com` / `kisabor123`).

> O seed apaga os restaurantes existentes (e, em cascata, seus pedidos) antes de criar a Ki Sabor.

### Formas de pagamento

O checkout mostra as formas de pagamento ativadas no painel do Stripe, em **Configurações → Pagamentos → Formas de pagamento**. Para aceitar Pix, ative-o ali; o código não precisa mudar. Pix e boleto são confirmados pelo webhook quando o pagamento cai.

### Testando pagamentos

Em outro terminal, encaminhe os eventos do Stripe para o webhook local:

```bash
stripe listen --forward-to localhost:3000/api/webhooks/stripe
```

Copie o `whsec_...` exibido para `STRIPE_WEBHOOK_SECRET_KEY` no `.env`. No checkout, use o cartão de teste `4242 4242 4242 4242`, com qualquer data futura e qualquer CVC.

## Qualidade

```bash
npm run lint        # ESLint
npm run typecheck   # TypeScript
npm test            # testes unitários (Vitest)
npm run test:e2e    # testes ponta a ponta (Playwright)
```

Os testes ponta a ponta usam o banco do `.env`, então rode-os num banco de desenvolvimento com o seed aplicado, nunca no de produção (eles deixam a loja aberta o dia todo; rode o seed de novo para voltar ao horário padrão). Na primeira vez, instale o navegador com `npx playwright install chromium`. O Playwright sobe o app com `npm start` (faça `npm run build` antes) ou reaproveita um servidor que já esteja rodando na porta 3000. O Stripe não é chamado de verdade: o pagamento é confirmado por um webhook assinado com o `STRIPE_WEBHOOK_SECRET_KEY` lido do `.env`, o mesmo que o app usa.

A cada push e pull request, o GitHub Actions roda lint, tipos, formatação, testes unitários e build, e em paralelo os testes ponta a ponta com um PostgreSQL próprio.

## Publicando (checklist)

1. **Gere um `AUTH_SECRET` novo só para produção** com `node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"`. Não reaproveite o do seu `.env` local.
2. Na Vercel, cadastre as variáveis de ambiente: `DATABASE_URL`, `STRIPE_SECRET_KEY` (use a chave de **teste** numa demonstração), `STRIPE_WEBHOOK_SECRET_KEY` e `AUTH_SECRET`. Para a demonstração pública, cadastre também `DEMO_MODE="true"` e um `CRON_SECRET` gerado do mesmo jeito que o `AUTH_SECRET`.
3. No Stripe, crie um webhook para `https://SEU-DOMINIO/api/webhooks/stripe` com os eventos `checkout.session.completed`, `checkout.session.async_payment_succeeded`, `checkout.session.async_payment_failed` e `checkout.session.expired`. O `whsec_...` desse webhook é o `STRIPE_WEBHOOK_SECRET_KEY` de produção (não é o mesmo do `stripe listen`).
4. Ative o Pix em **Configurações → Pagamentos → Formas de pagamento** no Stripe.
5. Aplique as migrations e o seed no banco de produção: `npx prisma migrate deploy` e `npx prisma db seed` com a `DATABASE_URL` de produção (e `DEMO_MODE="true"`, para a loja já nascer aberta 24 horas).
6. Confira o nome da conta do Stripe, que aparece na página de pagamento.
7. Para uma loja de verdade, deixe `DEMO_MODE` desligado, use as chaves de produção do Stripe e troque a senha do login de demonstração.

## Autor

Jonathan Carvalho, [GitHub](https://github.com/Dot010)
