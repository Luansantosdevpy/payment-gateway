# 💳 Payment Gateway - Sistema Inteligente de Integração de Pagamentos

Gateway de pagamento flexível e escalável para integração com múltiplos provedores e casos de uso. Ideal para e-commerce, SaaS, marketplaces, e qualquer sistema que precise processar pagamentos únicos ou recorrentes.

## ✨ Características

- 🔌 **Múltiplos Provedores**: PIX, Cartões, Boleto (extensível para Stripe, Mercado Pago, etc.)
- 💰 **Pagamentos Únicos**: Vendas avulsas, e-commerce, cardápios virtuais
- 🔄 **Pagamentos Recorrentes**: Mensalidades, assinaturas, SaaS
- 📊 **Gerenciamento Completo**: Clientes, planos, assinaturas, transações
- 🪝 **Webhooks**: Sistema robusto para notificações de status
- 🏗️ **Arquitetura Extensível**: Padrão Strategy, Provider Factory, Services
- 📝 **APIs RESTful**: Documentação completa e fácil integração

## 🚀 Instalação Rápida

```bash
# Clone o repositório
git clone https://github.com/Luansantosdevpy/payment-gateway.git
cd payment-gateway

# Instale as dependências
npm install

# Configure as variáveis de ambiente
cp .env.example .env
# Edite o .env com suas credenciais

# Inicie o servidor
npm run dev
```

O servidor estará rodando em `http://localhost:3000`

## 📖 Documentação

**📚 [INDEX.md](./INDEX.md) - Índice completo de toda a documentação**

### Guias Principais

- [QUICKSTART.md](./QUICKSTART.md) - ⚡ Início rápido (5 minutos)
- [COPILOT_INTEGRATION_GUIDE.md](./COPILOT_INTEGRATION_GUIDE.md) - 🤖 **Integração via Copilot**
- [EXAMPLES.md](./EXAMPLES.md) - 💡 Exemplos práticos por caso de uso
- [ARCHITECTURE.md](./ARCHITECTURE.md) - 🏗️ Arquitetura completa e API reference
- [MIGRATION.md](./MIGRATION.md) - 🔄 Migração da v1 para v2

## 🧪 Testar a API

### Collections Prontas

**Postman**: Importe `postman-collection.json`
**Insomnia**: Importe `insomnia-collection.json`

Ambas incluem:

- ✅ Todos os endpoints documentados
- ✅ Exemplos prontos para usar
- ✅ Fluxos completos (E-commerce + SaaS)
- ✅ Variáveis de ambiente

### Testar Manualmente

```bash
# Criar cliente
curl -X POST http://localhost:3000/api/v2/customers \
  -H "Content-Type: application/json" \
  -d '{"name":"João Silva","email":"joao@email.com","document":"12345678900"}'

# Criar pagamento
curl -X POST http://localhost:3000/api/v2/payments/one-time \
  -H "Content-Type: application/json" \
  -d '{"customerId":"cus_123","provider":"pix","amount":5000,"method":"pix"}'
```

## 🎯 Casos de Uso

### 1️⃣ E-commerce / Cardápio Virtual (Pagamentos Únicos)

```typescript
// Criar pagamento para venda
const payment = await fetch('/api/v2/payments/one-time', {
  method: 'POST',
  body: JSON.stringify({
    customerId: 'cus_123',
    provider: 'pix',
    amount: 5000, // R$ 50,00
    method: 'pix',
    description: 'Pizza + Refrigerante',
  }),
});

// Exibir QR Code PIX
console.log(payment.qrCode);
```

### 2️⃣ SaaS / Mensalidades (Pagamentos Recorrentes)

```typescript
// Criar plano de assinatura
const plan = await fetch('/api/v2/plans', {
  method: 'POST',
  body: JSON.stringify({
    name: 'Plano Premium',
    amount: 9990, // R$ 99,90
    interval: 'month',
    trialPeriodDays: 7,
  }),
});

// Inscrever cliente no plano
const subscription = await fetch('/api/v2/payments/subscription', {
  method: 'POST',
  body: JSON.stringify({
    customerId: 'cus_123',
    planId: plan.id,
    provider: 'pix',
    method: 'pix',
  }),
});
```

## 🛠️ Tecnologias

- **Node.js** + **TypeScript**
- **Express** - Framework web
- **Axios** - Cliente HTTP
- **Winston** - Logging
- **Reflect Metadata** - Decorators

## 📡 Principais Endpoints

```
POST   /api/v2/payments/one-time          # Criar pagamento único
POST   /api/v2/payments/subscription      # Criar assinatura
GET    /api/v2/payments/:id               # Consultar pagamento
POST   /api/v2/customers                  # Criar cliente
POST   /api/v2/plans                      # Criar plano
POST   /api/v2/webhooks/:provider         # Receber webhook
```

Veja a [documentação completa](./ARCHITECTURE.md) para todos os endpoints.

## 🔧 Configuração

Crie um arquivo `.env` na raiz do projeto:

```env
PORT=3000
NODE_ENV=development

# Provedor PIX
URL_CLIENT=https://api.provedor-pix.com
PIX_KEY=sua-chave-pix
CLIENT_ID=seu-client-id
CLIENT_SECRET=seu-client-secret
```

## 🏗️ Arquitetura

```
src/
├── providers/          # Provedores de pagamento (PIX, Stripe, etc.)
├── strategies/         # Estratégias de pagamento (one-time, subscription)
├── services/          # Lógica de negócio
├── controllers/       # Controladores da API
├── routes/           # Rotas (v1 legado, v2 nova)
├── entities/         # Entidades do domínio
├── enums/           # Enumerações
└── interfaces/      # Interfaces e contratos
```

## 🔌 Adicionar Novos Provedores

```typescript
// 1. Criar provedor
export class StripePaymentProvider extends BasePaymentProvider {
  readonly name = 'stripe';
  readonly supportedMethods = [PaymentMethod.CREDIT_CARD];

  async createPayment(data: CreatePaymentRequest) {
    // Implementar integração
  }
}

// 2. Registrar
PaymentProviderFactory.registerProvider(new StripePaymentProvider());
```

## 📊 Monitoramento

O sistema usa Winston para logs estruturados:

- ✅ Transações criadas
- 📥 Webhooks recebidos
- ❌ Erros de integração
- 🔄 Mudanças de status

## 🤝 Contribuindo

Contribuições são bem-vindas!

1. Fork o projeto
2. Crie uma branch (`git checkout -b feature/nova-funcionalidade`)
3. Commit suas mudanças (`git commit -m 'Adiciona nova funcionalidade'`)
4. Push para a branch (`git push origin feature/nova-funcionalidade`)
5. Abra um Pull Request

## 👤 Autor

**Luan Santos**

- GitHub: [@Luansantosdevpy](https://github.com/Luansantosdevpy)

## 📄 Licença

Este projeto está sob a licença MIT. Veja o arquivo LICENSE para mais detalhes.
