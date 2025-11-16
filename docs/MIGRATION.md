# Guia de Migração - v1 para v2

Este guia ajuda a migrar suas integrações da API v1 (legado) para a v2 (nova arquitetura).

## Por que migrar?

A API v2 oferece:

- ✅ Suporte a múltiplos provedores de pagamento
- ✅ Pagamentos recorrentes (assinaturas)
- ✅ Gerenciamento completo de clientes
- ✅ Sistema de planos e assinaturas
- ✅ Melhor estrutura e escalabilidade
- ✅ Webhooks padronizados

## Compatibilidade

A API v1 ainda está disponível em `/api/v1` e continuará funcionando. Você pode migrar gradualmente.

## Mudanças Principais

### Endpoints

| v1                                | v2                                       | Mudanças                               |
| --------------------------------- | ---------------------------------------- | -------------------------------------- |
| `POST /v1/create`                 | `POST /v2/payments/one-time`             | Agora requer `customerId` e `provider` |
| `POST /v1/create-instant-payment` | `POST /v2/payments/one-time`             | Unificado com pagamentos normais       |
| `GET /v1/get-payments-in-period`  | `GET /v2/payments?startDate=X&endDate=Y` | Filtros mais flexíveis                 |
| -                                 | `POST /v2/payments/subscription`         | **NOVO**: Criar assinaturas            |
| -                                 | `POST /v2/customers`                     | **NOVO**: Gerenciar clientes           |
| -                                 | `POST /v2/plans`                         | **NOVO**: Criar planos                 |

### Estrutura de Request/Response

#### v1 - Criar Pagamento PIX

```json
// Request v1
POST /v1/create-instant-payment
{
  "calendar": {
    "expiration": 3600
  },
  "price": {
    "original": "50.00"
  },
  "key": "chave-pix",
  "solicitation": "Pagamento"
}

// Response v1
{
  "txid": "E12345678...",
  "status": "ATIVA",
  "qrcode": "...",
  "pixCopiaECola": "..."
}
```

#### v2 - Criar Pagamento

```json
// Request v2
POST /v2/payments/one-time
{
  "customerId": "cus_123",
  "provider": "pix",
  "amount": 5000,
  "currency": "BRL",
  "method": "pix",
  "description": "Pagamento",
  "expiresAt": "2024-12-31T23:59:59Z"
}

// Response v2
{
  "success": true,
  "data": {
    "id": "txn_123",
    "status": "pending",
    "amount": 5000,
    "currency": "BRL",
    "method": "pix",
    "provider": "pix",
    "providerId": "E12345678...",
    "qrCode": "...",
    "pixCopyPaste": "...",
    "expiresAt": "2024-12-31T23:59:59.000Z",
    "createdAt": "2024-12-15T10:30:00.000Z"
  }
}
```

## Passo a Passo da Migração

### 1. Criar Cliente (Novo Requisito)

Na v2, você precisa criar clientes antes de processar pagamentos:

```typescript
// Criar cliente uma vez
const customer = await fetch('/api/v2/customers', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    name: 'João Silva',
    email: 'joao@example.com',
    document: '12345678900',
  }),
});

const customerId = customer.data.data.id;
// Armazene este ID no seu banco de dados
```

### 2. Migrar Pagamentos PIX

**Antes (v1):**

```typescript
const payment = await fetch('/api/v1/create-instant-payment', {
  method: 'POST',
  body: JSON.stringify({
    calendar: { expiration: 3600 },
    price: { original: '50.00' },
    key: 'chave-pix',
    solicitation: 'Pagamento do pedido',
  }),
});
```

**Depois (v2):**

```typescript
const payment = await fetch('/api/v2/payments/one-time', {
  method: 'POST',
  body: JSON.stringify({
    customerId: 'cus_123', // ← Novo
    provider: 'pix', // ← Novo
    amount: 5000, // ← Mudou (agora em centavos)
    currency: 'BRL',
    method: 'pix',
    description: 'Pagamento do pedido',
    expiresAt: new Date(Date.now() + 3600000).toISOString(),
  }),
});
```

### 3. Migrar Consulta de Pagamentos

**Antes (v1):**

```typescript
const payments = await fetch(
  `/api/v1/get-payments-in-period?initialDate=${start}&endDate=${end}`,
);
```

**Depois (v2):**

```typescript
const payments = await fetch(
  `/api/v2/payments?startDate=${start}&endDate=${end}&status=paid`,
);
```

### 4. Adicionar Webhooks (Recomendado)

A v2 tem suporte nativo para webhooks:

```typescript
// Configure sua URL no provedor: https://seu-dominio.com/api/v2/webhooks/pix

// O sistema automaticamente:
// 1. Valida a assinatura
// 2. Atualiza status da transação
// 3. Permite você adicionar lógica customizada

// Você pode ouvir eventos de webhook internamente
```

## Exemplo Completo de Migração

### Aplicação v1

```typescript
// app-v1.ts
async function processarPagamento(valor: number, descricao: string) {
  const response = await fetch('/api/v1/create-instant-payment', {
    method: 'POST',
    body: JSON.stringify({
      calendar: { expiration: 3600 },
      price: { original: valor.toFixed(2) },
      key: process.env.PIX_KEY,
      solicitation: descricao,
    }),
  });

  return response.json();
}
```

### Aplicação v2 Migrada

```typescript
// app-v2.ts
async function processarPagamento(
  customerId: string,
  valor: number,
  descricao: string,
) {
  // Se não tem customerId, criar cliente primeiro
  if (!customerId) {
    const customer = await criarCliente(dadosCliente);
    customerId = customer.id;
  }

  const response = await fetch('/api/v2/payments/one-time', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      customerId,
      provider: 'pix',
      amount: Math.round(valor * 100), // Converter para centavos
      currency: 'BRL',
      method: 'pix',
      description: descricao,
      expiresAt: new Date(Date.now() + 3600000).toISOString(),
    }),
  });

  return response.json();
}

async function criarCliente(dados: any) {
  const response = await fetch('/api/v2/customers', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(dados),
  });

  return response.json().then((r) => r.data);
}
```

## Tabela de Conversão Rápida

| Campo v1                        | Campo v2               | Observação              |
| ------------------------------- | ---------------------- | ----------------------- |
| `price.original` (string)       | `amount` (number)      | Converter para centavos |
| `calendar.expiration` (seconds) | `expiresAt` (ISO date) | Calcular data           |
| `key`                           | Configurado no `.env`  | Não enviar no request   |
| `solicitation`                  | `description`          | Mesmo conceito          |
| -                               | `customerId`           | **Obrigatório** na v2   |
| -                               | `provider`             | **Obrigatório** na v2   |

## Benefícios Imediatos

Após migrar, você poderá:

1. **Adicionar Assinaturas**

```typescript
// Criar plano mensal
const plan = await fetch('/api/v2/plans', {
  method: 'POST',
  body: JSON.stringify({
    name: 'Premium',
    amount: 9990,
    interval: 'month',
  }),
});

// Inscrever cliente
const sub = await fetch('/api/v2/payments/subscription', {
  method: 'POST',
  body: JSON.stringify({
    customerId: 'cus_123',
    planId: plan.id,
    provider: 'pix',
    method: 'pix',
  }),
});
```

2. **Gerenciar Histórico de Clientes**

```typescript
// Ver todas as transações de um cliente
const transactions = await fetch(`/api/v2/payments?customerId=cus_123`);

// Ver assinaturas ativas
const subscriptions = await fetch(`/api/v2/customers/cus_123/subscriptions`);
```

3. **Usar Múltiplos Provedores**

```typescript
// Mesmo código, apenas mude o provider
const pagamentoPix = { provider: 'pix', method: 'pix', ... };
const pagamentoStripe = { provider: 'stripe', method: 'credit_card', ... };
```

## Suporte

Se tiver dúvidas durante a migração:

1. Consulte a [documentação completa](./ARCHITECTURE.md)
2. Veja os [exemplos práticos](./EXAMPLES.md)
3. Abra uma issue no repositório

## Timeline Sugerida

- **Semana 1-2**: Testar v2 em ambiente de desenvolvimento
- **Semana 3-4**: Implementar criação de clientes
- **Semana 5-6**: Migrar chamadas de pagamento
- **Semana 7-8**: Adicionar webhooks
- **Semana 9+**: Explorar assinaturas e novos recursos

A v1 continuará disponível por tempo indeterminado para compatibilidade.
