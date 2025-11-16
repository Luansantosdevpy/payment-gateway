# Payment Gateway - Sistema Inteligente de Integração de Pagamentos

Sistema de gateway de pagamento flexível e escalável, projetado para integrar múltiplos provedores de pagamento e servir diferentes tipos de aplicações (e-commerce, SaaS, marketplaces, etc.).

## 🎯 Características Principais

- **Múltiplos Provedores**: Suporte para diversos provedores de pagamento (PIX, cartões, boleto)
- **Múltiplos Casos de Uso**:
  - Pagamentos únicos (vendas em e-commerce, cardápios virtuais)
  - Pagamentos recorrentes (mensalidades, assinaturas)
- **Arquitetura Extensível**: Padrão Strategy para diferentes tipos de pagamento
- **Webhooks**: Sistema robusto para receber notificações dos provedores
- **Gerenciamento de Clientes**: CRUD completo de clientes
- **Planos e Assinaturas**: Sistema completo de gerenciamento de planos
- **Histórico de Transações**: Rastreamento completo de todas as transações

## 🏗️ Arquitetura

```
src/
├── controllers/          # Controladores da API
├── services/            # Lógica de negócio
├── providers/           # Implementações de provedores de pagamento
├── strategies/          # Estratégias de pagamento
├── entities/            # Entidades do domínio
├── interfaces/          # Interfaces e contratos
├── enums/              # Enumerações
├── routes/             # Definição de rotas
│   ├── v1/            # API v1 (legado)
│   └── v2/            # API v2 (nova arquitetura)
├── middlewares/        # Middlewares Express
└── utils/             # Utilitários
```

### Componentes Principais

#### Providers (Provedores)

- `BasePaymentProvider`: Classe base para todos os provedores
- `PixPaymentProvider`: Implementação para pagamentos PIX
- `PaymentProviderFactory`: Factory para criação de provedores

#### Strategies (Estratégias)

- `OneTimePaymentStrategy`: Pagamentos únicos (vendas)
- `SubscriptionPaymentStrategy`: Pagamentos recorrentes (assinaturas)

#### Services (Serviços)

- `PaymentOrchestrationService`: Orquestração principal de pagamentos
- `TransactionService`: Gerenciamento de transações
- `CustomerService`: Gerenciamento de clientes
- `SubscriptionService`: Gerenciamento de planos e assinaturas
- `WebhookService`: Processamento de webhooks

## 🚀 Instalação

```bash
# Instalar dependências
npm install

# Configurar variáveis de ambiente
cp .env.example .env

# Editar .env com suas credenciais
```

### Variáveis de Ambiente

```env
PORT=3000
NODE_ENV=development

# Provedor PIX
URL_CLIENT=https://api.provedor-pix.com
PIX_KEY=sua-chave-pix
CLIENT_ID=seu-client-id
CLIENT_SECRET=seu-client-secret
```

## 🎮 Execução

```bash
# Desenvolvimento
npm run dev

# Produção
npm run build
npm start
```

## 🧪 Testar a API

### Importar Collections

**Postman:**

1. Abra o Postman
2. Clique em "Import"
3. Selecione o arquivo `postman-collection.json`
4. Configure as variáveis de ambiente (customer_id, transaction_id, etc.)

**Insomnia:**

1. Abra o Insomnia
2. Application → Preferences → Data → Import Data
3. Selecione o arquivo `insomnia-collection.json`
4. Configure as variáveis de ambiente

Ambas as collections incluem:

- ✅ Todos os endpoints documentados
- ✅ Exemplos de requisição prontos
- ✅ Fluxos completos (E-commerce e SaaS)
- ✅ Variáveis de ambiente configuráveis

## 📡 API Endpoints

### API v2 (Recomendada)

Base URL: `http://localhost:3000/api/v2`

#### Pagamentos

##### Criar Pagamento Único (Venda Avulsa)

```http
POST /api/v2/payments/one-time
Content-Type: application/json

{
  "customerId": "cus_123",
  "provider": "pix",
  "amount": 5000,
  "currency": "BRL",
  "method": "pix",
  "description": "Pagamento de pedido #123",
  "metadata": {
    "orderId": "ORD-123",
    "items": ["Pizza Margherita", "Refrigerante"]
  },
  "callbackUrl": "https://seu-app.com/callback",
  "expiresAt": "2024-12-31T23:59:59Z"
}
```

**Resposta:**

```json
{
  "success": true,
  "data": {
    "id": "txn_1234567890",
    "status": "pending",
    "amount": 5000,
    "currency": "BRL",
    "method": "pix",
    "provider": "pix",
    "providerId": "E12345678202412151234567890",
    "qrCode": "00020126580014br.gov.bcb.pix...",
    "pixCopyPaste": "00020126580014br.gov.bcb.pix...",
    "expiresAt": "2024-12-31T23:59:59.000Z",
    "createdAt": "2024-12-15T10:30:00.000Z"
  }
}
```

##### Criar Assinatura (Pagamento Recorrente)

```http
POST /api/v2/payments/subscription
Content-Type: application/json

{
  "customerId": "cus_123",
  "planId": "plan_basic_monthly",
  "provider": "pix",
  "method": "pix",
  "metadata": {
    "notes": "Cliente preferencial"
  }
}
```

##### Consultar Status de Pagamento

```http
GET /api/v2/payments/:transactionId
```

##### Listar Transações

```http
GET /api/v2/payments?customerId=cus_123&status=paid&startDate=2024-01-01
```

##### Reembolsar Pagamento

```http
POST /api/v2/payments/:transactionId/refund
Content-Type: application/json

{
  "amount": 5000
}
```

##### Cancelar Assinatura

```http
DELETE /api/v2/payments/subscriptions/:subscriptionId
Content-Type: application/json

{
  "immediately": false
}
```

#### Clientes

##### Criar Cliente

```http
POST /api/v2/customers
Content-Type: application/json

{
  "name": "João Silva",
  "email": "joao@example.com",
  "document": "12345678900",
  "phone": "+5511999999999",
  "address": {
    "street": "Rua Exemplo",
    "number": "123",
    "complement": "Apto 45",
    "neighborhood": "Centro",
    "city": "São Paulo",
    "state": "SP",
    "zipCode": "01234-567"
  },
  "providers": ["pix"],
  "metadata": {
    "source": "website"
  }
}
```

##### Buscar Cliente

```http
GET /api/v2/customers/:customerId
```

##### Listar Clientes

```http
GET /api/v2/customers
```

##### Atualizar Cliente

```http
PUT /api/v2/customers/:customerId
Content-Type: application/json

{
  "phone": "+5511988888888"
}
```

#### Planos e Assinaturas

##### Criar Plano

```http
POST /api/v2/plans
Content-Type: application/json

{
  "name": "Plano Básico Mensal",
  "description": "Acesso completo ao sistema",
  "amount": 9990,
  "currency": "BRL",
  "interval": "month",
  "intervalCount": 1,
  "trialPeriodDays": 7,
  "metadata": {
    "features": ["feature1", "feature2"]
  }
}
```

##### Listar Planos Ativos

```http
GET /api/v2/plans
```

##### Buscar Plano

```http
GET /api/v2/plans/:planId
```

##### Desativar Plano

```http
DELETE /api/v2/plans/:planId
```

##### Buscar Assinatura

```http
GET /api/v2/subscriptions/:subscriptionId
```

##### Listar Assinaturas de um Cliente

```http
GET /api/v2/customers/:customerId/subscriptions
```

#### Webhooks

##### Receber Webhook de Provedor

```http
POST /api/v2/webhooks/:provider
X-Signature: assinatura-do-provedor
Content-Type: application/json

{
  "evento": "pix.received",
  "txid": "E12345678202412151234567890",
  "valor": "50.00"
}
```

## 💡 Casos de Uso

### 1. E-commerce / Cardápio Virtual (Pagamentos Únicos)

```javascript
// 1. Criar cliente
const customer = await fetch('/api/v2/customers', {
  method: 'POST',
  body: JSON.stringify({
    name: 'Maria Santos',
    email: 'maria@example.com',
    document: '12345678900',
  }),
});

// 2. Criar pagamento para uma venda
const payment = await fetch('/api/v2/payments/one-time', {
  method: 'POST',
  body: JSON.stringify({
    customerId: customer.id,
    provider: 'pix',
    amount: 3500, // R$ 35,00 em centavos
    method: 'pix',
    description: 'Pizza Margherita + Refrigerante',
    metadata: {
      orderId: 'ORD-456',
      deliveryAddress: 'Rua X, 123',
    },
  }),
});

// 3. Exibir QR Code PIX para o cliente
console.log(payment.qrCode);
console.log(payment.pixCopyPaste);
```

### 2. SaaS / Sistema de Mensalidades (Pagamentos Recorrentes)

```javascript
// 1. Criar plano de assinatura
const plan = await fetch('/api/v2/plans', {
  method: 'POST',
  body: JSON.stringify({
    name: 'Plano Premium',
    amount: 9990, // R$ 99,90
    interval: 'month',
    intervalCount: 1,
    trialPeriodDays: 14,
  }),
});

// 2. Criar cliente
const customer = await fetch('/api/v2/customers', {
  method: 'POST',
  body: JSON.stringify({
    name: 'Empresa LTDA',
    email: 'contato@empresa.com',
    document: '12345678000190',
  }),
});

// 3. Criar assinatura
const subscription = await fetch('/api/v2/payments/subscription', {
  method: 'POST',
  body: JSON.stringify({
    customerId: customer.id,
    planId: plan.id,
    provider: 'pix',
    method: 'pix',
  }),
});
```

### 3. Processar Webhook

```javascript
// Seu servidor recebe o webhook
app.post('/api/v2/webhooks/pix', async (req, res) => {
  // O WebhookService automaticamente:
  // 1. Valida a assinatura
  // 2. Processa o evento
  // 3. Atualiza o status da transação
  // 4. Notifica seu sistema (você pode adicionar hooks aqui)

  res.status(200).json({ success: true });
});
```

## 🔧 Adicionando Novos Provedores

Para adicionar um novo provedor de pagamento (ex: Stripe, Mercado Pago):

1. Criar a classe do provedor:

```typescript
// src/providers/StripePaymentProvider.ts
import { BasePaymentProvider } from './BasePaymentProvider';
import { PaymentMethod } from '../enums/PaymentMethod';

export class StripePaymentProvider extends BasePaymentProvider {
  readonly name = 'stripe';
  readonly supportedMethods = [
    PaymentMethod.CREDIT_CARD,
    PaymentMethod.DEBIT_CARD,
  ];

  async createPayment(data: CreatePaymentRequest): Promise<PaymentResponse> {
    // Implementar integração com Stripe
  }

  // Implementar outros métodos...
}
```

2. Registrar o provedor:

```typescript
// src/providers/PaymentProviderFactory.ts
static initializeDefaultProviders(): void {
  const pixProvider = new PixPaymentProvider();
  this.registerProvider(pixProvider);

  const stripeProvider = new StripePaymentProvider();
  this.registerProvider(stripeProvider);
}
```

## 🔒 Segurança

- Sempre valide assinaturas de webhooks
- Use HTTPS em produção
- Implemente rate limiting
- Valide e sanitize todos os inputs
- Use variáveis de ambiente para credenciais
- Implemente autenticação JWT para a API

## 📊 Monitoramento

O sistema utiliza Winston para logging. Logs importantes:

- Criação de transações
- Processamento de webhooks
- Erros de integração com provedores
- Mudanças de status de pagamento

## 🧪 Testes

```bash
npm test
```

## 📝 Licença

MIT

## 🤝 Contribuindo

Contribuições são bem-vindas! Por favor:

1. Fork o projeto
2. Crie uma branch para sua feature
3. Commit suas mudanças
4. Push para a branch
5. Abra um Pull Request

## 📞 Suporte

Para suporte e dúvidas, abra uma issue no repositório.
