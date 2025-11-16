# 🤖 Guia de Integração para Copilot - Payment Gateway

Este documento foi criado para que o GitHub Copilot consiga integrar automaticamente com o Payment Gateway em qualquer projeto. Basta copiar este arquivo para o contexto do Copilot.

## 📋 Informações do Gateway

**Base URL:** `http://localhost:3000/api/v2` (desenvolvimento) ou `https://seu-dominio.com/api/v2` (produção)

**Autenticação:** Não implementada na versão atual (adicione JWT se necessário)

**Content-Type:** `application/json`

**Respostas:** Todas retornam `{ success: boolean, data: any }` ou `{ success: boolean, message: string }`

## 🎯 Fluxo Padrão de Integração

### Para Pagamentos Únicos (E-commerce, Vendas)

```
1. Criar Cliente (uma vez) → Armazenar customerId
2. Criar Pagamento → Obter QR Code/Link
3. Exibir para usuário → Aguardar confirmação via webhook
```

### Para Assinaturas (SaaS, Mensalidades)

```
1. Criar Plano (configuração inicial)
2. Criar Cliente (no cadastro)
3. Criar Assinatura → Gerar primeiro pagamento
4. Renovação automática via webhook
```

---

## 📦 SDK Simplificado (Copiar e Colar)

### TypeScript/JavaScript

```typescript
// payment-gateway-sdk.ts
import axios, { AxiosInstance } from 'axios';

export class PaymentGatewaySDK {
  private client: AxiosInstance;

  constructor(baseURL: string = 'http://localhost:3000/api/v2') {
    this.client = axios.create({
      baseURL,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  // ==================== CLIENTES ====================

  async createCustomer(data: {
    name: string;
    email: string;
    document: string; // CPF/CNPJ
    phone?: string;
    address?: {
      street: string;
      number: string;
      complement?: string;
      neighborhood: string;
      city: string;
      state: string;
      zipCode: string;
    };
    metadata?: Record<string, any>;
  }) {
    const response = await this.client.post('/customers', data);
    return response.data.data;
  }

  async getCustomer(customerId: string) {
    const response = await this.client.get(`/customers/${customerId}`);
    return response.data.data;
  }

  async listCustomers() {
    const response = await this.client.get('/customers');
    return response.data.data;
  }

  async updateCustomer(customerId: string, data: Partial<any>) {
    const response = await this.client.put(`/customers/${customerId}`, data);
    return response.data.data;
  }

  // ==================== PAGAMENTOS ====================

  async createPayment(data: {
    customerId: string;
    provider: 'pix' | string;
    amount: number; // Em centavos (R$ 50,00 = 5000)
    currency?: string; // Default: 'BRL'
    method: 'pix' | 'credit_card' | 'debit_card' | 'boleto';
    description?: string;
    metadata?: Record<string, any>;
    orderId?: string;
    installments?: number;
    callbackUrl?: string;
    expiresAt?: string; // ISO 8601
  }) {
    const response = await this.client.post('/payments/one-time', {
      ...data,
      currency: data.currency || 'BRL',
    });
    return response.data.data;
  }

  async getPaymentStatus(transactionId: string) {
    const response = await this.client.get(`/payments/${transactionId}`);
    return response.data.data;
  }

  async listPayments(filters?: {
    customerId?: string;
    status?: 'pending' | 'paid' | 'cancelled' | 'expired';
    type?: 'payment' | 'subscription';
    provider?: string;
    startDate?: string;
    endDate?: string;
  }) {
    const params = new URLSearchParams();
    if (filters) {
      Object.entries(filters).forEach(([key, value]) => {
        if (value) params.append(key, value);
      });
    }
    const response = await this.client.get(`/payments?${params}`);
    return response.data.data;
  }

  async refundPayment(transactionId: string, amount?: number) {
    const response = await this.client.post(
      `/payments/${transactionId}/refund`,
      { amount },
    );
    return response.data;
  }

  // ==================== PLANOS ====================

  async createPlan(data: {
    name: string;
    description?: string;
    amount: number;
    currency?: string;
    interval: 'day' | 'week' | 'month' | 'year';
    intervalCount: number;
    trialPeriodDays?: number;
    metadata?: Record<string, any>;
  }) {
    const response = await this.client.post('/plans', {
      ...data,
      currency: data.currency || 'BRL',
    });
    return response.data.data;
  }

  async getPlan(planId: string) {
    const response = await this.client.get(`/plans/${planId}`);
    return response.data.data;
  }

  async listPlans() {
    const response = await this.client.get('/plans');
    return response.data.data;
  }

  async deactivatePlan(planId: string) {
    const response = await this.client.delete(`/plans/${planId}`);
    return response.data;
  }

  // ==================== ASSINATURAS ====================

  async createSubscription(data: {
    customerId: string;
    planId: string;
    provider: 'pix' | string;
    method: 'pix' | 'credit_card' | 'debit_card';
    startDate?: string; // ISO 8601
    metadata?: Record<string, any>;
  }) {
    const response = await this.client.post('/payments/subscription', data);
    return response.data.data;
  }

  async getSubscription(subscriptionId: string) {
    const response = await this.client.get(`/subscriptions/${subscriptionId}`);
    return response.data.data;
  }

  async getCustomerSubscriptions(customerId: string) {
    const response = await this.client.get(
      `/customers/${customerId}/subscriptions`,
    );
    return response.data.data;
  }

  async cancelSubscription(
    subscriptionId: string,
    immediately: boolean = false,
  ) {
    const response = await this.client.delete(
      `/payments/subscriptions/${subscriptionId}`,
      { data: { immediately } },
    );
    return response.data;
  }
}

// Exportar instância singleton
export const paymentGateway = new PaymentGatewaySDK();
```

---

## 🚀 Exemplos de Uso por Caso

### Caso 1: E-commerce / Cardápio Virtual

```typescript
import { paymentGateway } from './payment-gateway-sdk';

// Função para processar pedido
async function processarPedido(
  clienteData: { nome: string; email: string; cpf: string },
  itens: Array<{ nome: string; preco: number; quantidade: number }>,
  enderecoEntrega?: string,
) {
  try {
    // 1. Criar ou buscar cliente
    let customer = await paymentGateway.createCustomer({
      name: clienteData.nome,
      email: clienteData.email,
      document: clienteData.cpf,
    });

    // 2. Calcular total
    const total = itens.reduce(
      (sum, item) => sum + item.preco * item.quantidade * 100,
      0,
    );

    // 3. Criar pagamento PIX
    const payment = await paymentGateway.createPayment({
      customerId: customer.id,
      provider: 'pix',
      amount: total,
      method: 'pix',
      description: `Pedido - ${itens.map((i) => i.nome).join(', ')}`,
      metadata: {
        items: itens,
        deliveryAddress: enderecoEntrega,
        orderId: `ORD-${Date.now()}`,
      },
      expiresAt: new Date(Date.now() + 30 * 60 * 1000).toISOString(),
    });

    // 4. Retornar dados do pagamento
    return {
      transactionId: payment.id,
      qrCode: payment.qrCode,
      pixCopyPaste: payment.pixCopyPaste,
      amount: payment.amount / 100,
      expiresAt: payment.expiresAt,
    };
  } catch (error) {
    console.error('Erro ao processar pedido:', error);
    throw error;
  }
}

// Função para verificar status
async function verificarPagamento(transactionId: string) {
  const payment = await paymentGateway.getPaymentStatus(transactionId);
  return {
    isPago: payment.status === 'paid',
    status: payment.status,
    paidAt: payment.paidAt,
  };
}

// Uso
const resultado = await processarPedido(
  { nome: 'João Silva', email: 'joao@email.com', cpf: '12345678900' },
  [
    { nome: 'Pizza Margherita', preco: 45.0, quantidade: 1 },
    { nome: 'Refrigerante 2L', preco: 8.0, quantidade: 1 },
  ],
  'Rua Exemplo, 123',
);

console.log('QR Code:', resultado.qrCode);
console.log('Pix Copia e Cola:', resultado.pixCopyPaste);
```

### Caso 2: SaaS / Sistema de Mensalidades

```typescript
import { paymentGateway } from './payment-gateway-sdk';

// Configuração inicial - Criar planos (rode uma vez)
async function configurarPlanos() {
  const planos = [
    {
      name: 'Plano Básico',
      description: 'Ideal para começar',
      amount: 2990, // R$ 29,90
      interval: 'month' as const,
      intervalCount: 1,
      trialPeriodDays: 7,
    },
    {
      name: 'Plano Pro',
      description: 'Para profissionais',
      amount: 9990, // R$ 99,90
      interval: 'month' as const,
      intervalCount: 1,
      trialPeriodDays: 14,
    },
  ];

  for (const plano of planos) {
    const created = await paymentGateway.createPlan(plano);
    console.log(`Plano criado: ${created.name} - ID: ${created.id}`);
  }
}

// Função para inscrever cliente em plano
async function inscreverClienteEmPlano(
  clienteData: { nome: string; email: string; documento: string },
  planId: string,
) {
  try {
    // 1. Criar cliente
    const customer = await paymentGateway.createCustomer({
      name: clienteData.nome,
      email: clienteData.email,
      document: clienteData.documento,
      metadata: {
        signupDate: new Date().toISOString(),
        source: 'website',
      },
    });

    // 2. Criar assinatura
    const subscription = await paymentGateway.createSubscription({
      customerId: customer.id,
      planId: planId,
      provider: 'pix',
      method: 'pix',
      metadata: {
        campaign: 'launch-2024',
      },
    });

    // 3. Retornar dados
    return {
      customerId: customer.id,
      subscriptionId: subscription.subscriptionId,
      transaction: subscription.transaction,
      qrCode: subscription.transaction.qrCode,
      pixCopyPaste: subscription.transaction.pixCopyPaste,
    };
  } catch (error) {
    console.error('Erro ao inscrever cliente:', error);
    throw error;
  }
}

// Função para cancelar assinatura
async function cancelarAssinatura(subscriptionId: string, imediato = false) {
  await paymentGateway.cancelSubscription(subscriptionId, imediato);
  console.log(`Assinatura ${subscriptionId} cancelada`);
}

// Uso
const resultado = await inscreverClienteEmPlano(
  {
    nome: 'Maria Santos',
    email: 'maria@empresa.com',
    documento: '12345678000190',
  },
  'plan_abc123',
);

console.log('Assinatura criada:', resultado.subscriptionId);
console.log('Pague o primeiro mês:', resultado.pixCopyPaste);
```

### Caso 3: Webhook Handler (Backend)

```typescript
import express from 'express';
import { paymentGateway } from './payment-gateway-sdk';

const app = express();
app.use(express.json());

// Endpoint para receber webhooks
app.post('/webhooks/payment-gateway/:provider', async (req, res) => {
  const { provider } = req.params;
  const webhookData = req.body;

  console.log(`Webhook recebido de ${provider}:`, webhookData);

  try {
    // O gateway já processou e atualizou o status automaticamente
    // Aqui você adiciona sua lógica de negócio

    if (
      webhookData.evento === 'pix.received' ||
      webhookData.type === 'payment.paid'
    ) {
      // Buscar transação pelo ID do provedor
      const transactions = await paymentGateway.listPayments();
      const transaction = transactions.find(
        (t) => t.providerId === webhookData.txid,
      );

      if (transaction) {
        // Executar ações baseado no tipo
        if (transaction.metadata?.orderId) {
          // É um pedido - processar entrega
          await processarPedido(transaction.metadata.orderId);
          await enviarEmailConfirmacao(transaction.customerId, transaction);
        } else if (transaction.subscriptionId) {
          // É uma assinatura - ativar acesso
          await ativarAcessoPlano(
            transaction.customerId,
            transaction.subscriptionId,
          );
        }
      }
    }

    res.status(200).json({ success: true });
  } catch (error) {
    console.error('Erro ao processar webhook:', error);
    res.status(500).json({ success: false, error: 'Internal error' });
  }
});

async function processarPedido(orderId: string) {
  console.log(`Processando pedido ${orderId}...`);
  // Sua lógica: notificar cozinha, atualizar estoque, etc.
}

async function ativarAcessoPlano(customerId: string, subscriptionId: string) {
  console.log(`Ativando acesso para ${customerId}...`);
  // Sua lógica: dar permissões, enviar boas-vindas, etc.
}

async function enviarEmailConfirmacao(customerId: string, transaction: any) {
  console.log(`Enviando email para ${customerId}...`);
  // Integração com serviço de email
}

app.listen(3001, () => {
  console.log('Webhook handler rodando na porta 3001');
});
```

---

## 🎨 Componentes Frontend (React/Next.js)

### Componente de Pagamento PIX

```tsx
import React, { useState, useEffect } from 'react';
import { paymentGateway } from './payment-gateway-sdk';

interface PaymentComponentProps {
  customerId: string;
  amount: number;
  description: string;
  onSuccess: (transactionId: string) => void;
  onError: (error: Error) => void;
}

export const PixPaymentComponent: React.FC<PaymentComponentProps> = ({
  customerId,
  amount,
  description,
  onSuccess,
  onError,
}) => {
  const [loading, setLoading] = useState(false);
  const [payment, setPayment] = useState<any>(null);
  const [status, setStatus] = useState<string>('pending');

  // Criar pagamento
  const createPayment = async () => {
    setLoading(true);
    try {
      const result = await paymentGateway.createPayment({
        customerId,
        provider: 'pix',
        amount: Math.round(amount * 100), // Converter para centavos
        method: 'pix',
        description,
        expiresAt: new Date(Date.now() + 30 * 60 * 1000).toISOString(),
      });
      setPayment(result);
      startPolling(result.id);
    } catch (error) {
      onError(error as Error);
    } finally {
      setLoading(false);
    }
  };

  // Verificar status periodicamente
  const startPolling = (transactionId: string) => {
    const interval = setInterval(async () => {
      try {
        const result = await paymentGateway.getPaymentStatus(transactionId);
        setStatus(result.status);

        if (result.status === 'paid') {
          clearInterval(interval);
          onSuccess(transactionId);
        } else if (
          result.status === 'expired' ||
          result.status === 'cancelled'
        ) {
          clearInterval(interval);
        }
      } catch (error) {
        console.error('Erro ao verificar status:', error);
      }
    }, 5000); // Verifica a cada 5 segundos

    // Limpar após 30 minutos
    setTimeout(() => clearInterval(interval), 30 * 60 * 1000);
  };

  useEffect(() => {
    createPayment();
  }, []);

  if (loading) return <div>Gerando pagamento...</div>;
  if (!payment) return null;

  return (
    <div className="pix-payment-container">
      <h2>Pagamento PIX</h2>
      <p>Valor: R$ {amount.toFixed(2)}</p>
      <p>Status: {status}</p>

      {payment.qrCode && (
        <div>
          <img
            src={`data:image/png;base64,${payment.qrCode}`}
            alt="QR Code PIX"
          />
          <p>Escaneie o QR Code com seu banco</p>
        </div>
      )}

      {payment.pixCopyPaste && (
        <div>
          <textarea
            value={payment.pixCopyPaste}
            readOnly
            style={{ width: '100%', height: '100px' }}
          />
          <button
            onClick={() => navigator.clipboard.writeText(payment.pixCopyPaste)}
          >
            Copiar código PIX
          </button>
        </div>
      )}

      {status === 'paid' && (
        <div className="success">✅ Pagamento confirmado!</div>
      )}
    </div>
  );
};
```

---

## 💡 Prompts para o Copilot

Use estes prompts para gerar código automaticamente:

### Prompt 1: Criar integração básica

```
Crie uma integração com o Payment Gateway para processar pagamentos PIX.
Use o SDK do arquivo payment-gateway-sdk.ts.
A função deve criar um cliente e um pagamento, retornando o QR Code.
```

### Prompt 2: Sistema de assinaturas

```
Implemente um sistema de assinaturas usando o Payment Gateway.
Crie funções para: criar planos, inscrever clientes, cancelar assinaturas.
Use o SDK do arquivo payment-gateway-sdk.ts.
```

### Prompt 3: Webhook handler

```
Crie um endpoint Express para receber webhooks do Payment Gateway.
Deve processar eventos de pagamento confirmado e atualizar o banco de dados.
Use o SDK do arquivo payment-gateway-sdk.ts.
```

### Prompt 4: Componente React

```
Crie um componente React que exibe um QR Code PIX e verifica o status do pagamento.
Use o SDK do arquivo payment-gateway-sdk.ts.
Deve fazer polling a cada 5 segundos até o pagamento ser confirmado.
```

---

## 📊 Valores de Referência

| Conceito             | Valor                | Exemplo                 |
| -------------------- | -------------------- | ----------------------- |
| Valores monetários   | Sempre em centavos   | R$ 50,00 = `5000`       |
| CPF                  | 11 dígitos           | `"12345678900"`         |
| CNPJ                 | 14 dígitos           | `"12345678000190"`      |
| Intervalo mensal     | `month`, `1`         | Cobrança todo mês       |
| Intervalo trimestral | `month`, `3`         | Cobrança a cada 3 meses |
| Trial de 7 dias      | `trialPeriodDays: 7` | Período de teste        |

---

## 🔧 Configuração no .env

```env
# Payment Gateway
PAYMENT_GATEWAY_URL=http://localhost:3000/api/v2
PAYMENT_GATEWAY_WEBHOOK_SECRET=seu-secret-aqui

# Para produção
# PAYMENT_GATEWAY_URL=https://api.seupagamento.com/api/v2
```

---

## ✅ Checklist de Integração

- [ ] SDK copiado para o projeto
- [ ] Cliente criado ou existente
- [ ] Função de criar pagamento implementada
- [ ] QR Code/link sendo exibido ao usuário
- [ ] Webhook endpoint configurado
- [ ] Lógica de negócio no webhook implementada
- [ ] Testes realizados em desenvolvimento
- [ ] Variáveis de ambiente configuradas

---

## 🐛 Troubleshooting

**Erro: "Customer not found"**
→ Criar o cliente antes de criar pagamentos

**Erro: "Provider 'pix' not found"**
→ Verificar se o gateway está rodando e configurado

**Valores incorretos**
→ Lembrar: sempre em centavos (R$ 50,00 = 5000)

**Webhook não funciona**
→ Em desenvolvimento, usar ngrok: `ngrok http 3000`

**Status não atualiza**
→ Verificar se o webhook está configurado corretamente

---

Este guia foi criado para facilitar a integração automática via Copilot. Copie o SDK, use os prompts e pronto! 🚀
