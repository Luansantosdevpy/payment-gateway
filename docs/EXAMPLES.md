# Exemplos de Integração - Payment Gateway

Este documento contém exemplos práticos de como integrar o Payment Gateway em diferentes cenários.

## 📱 Exemplo 1: Cardápio Virtual / Food Delivery

### Fluxo Completo

```typescript
import axios from 'axios';

const API_BASE = 'http://localhost:3000/api/v2';

// 1. Cliente faz pedido no cardápio virtual
async function processarPedido() {
  // Dados do pedido
  const pedido = {
    cliente: {
      nome: 'João Silva',
      email: 'joao@email.com',
      telefone: '+5511999999999',
      cpf: '12345678900',
    },
    items: [
      { nome: 'Pizza Margherita', preco: 45.0, quantidade: 1 },
      { nome: 'Refrigerante 2L', preco: 8.0, quantidade: 1 },
    ],
    entrega: {
      endereco: 'Rua Exemplo, 123',
      taxa: 5.0,
    },
  };

  const total = calcularTotal(pedido);

  try {
    // 2. Criar ou buscar cliente
    let customer = await axios.post(`${API_BASE}/customers`, {
      name: pedido.cliente.nome,
      email: pedido.cliente.email,
      document: pedido.cliente.cpf,
      phone: pedido.cliente.telefone,
    });

    // 3. Criar pagamento PIX
    const payment = await axios.post(`${API_BASE}/payments/one-time`, {
      customerId: customer.data.data.id,
      provider: 'pix',
      amount: Math.round(total * 100), // Converter para centavos
      currency: 'BRL',
      method: 'pix',
      description: `Pedido #${Date.now()}`,
      metadata: {
        orderId: `ORD-${Date.now()}`,
        items: pedido.items,
        deliveryAddress: pedido.entrega.endereco,
        deliveryFee: pedido.entrega.taxa,
      },
      expiresAt: new Date(Date.now() + 30 * 60 * 1000), // 30 minutos
    });

    // 4. Retornar dados do PIX para exibir ao cliente
    return {
      transactionId: payment.data.data.id,
      qrCode: payment.data.data.qrCode,
      pixCopyPaste: payment.data.data.pixCopyPaste,
      expiresAt: payment.data.data.expiresAt,
    };
  } catch (error) {
    console.error('Erro ao processar pedido:', error);
    throw error;
  }
}

function calcularTotal(pedido: any): number {
  const subtotal = pedido.items.reduce(
    (sum: number, item: any) => sum + item.preco * item.quantidade,
    0,
  );
  return subtotal + pedido.entrega.taxa;
}

// 5. Exibir QR Code para o cliente
async function exibirPagamento() {
  const resultado = await processarPedido();

  console.log('=== PAGAMENTO PIX ===');
  console.log('Transaction ID:', resultado.transactionId);
  console.log('QR Code:', resultado.qrCode);
  console.log('Copia e Cola:', resultado.pixCopyPaste);
  console.log('Expira em:', resultado.expiresAt);

  // Iniciar polling para verificar pagamento
  verificarStatusPagamento(resultado.transactionId);
}

// 6. Verificar status do pagamento
async function verificarStatusPagamento(transactionId: string) {
  const maxTentativas = 60; // 30 minutos (30s interval)
  let tentativas = 0;

  const interval = setInterval(async () => {
    try {
      const response = await axios.get(`${API_BASE}/payments/${transactionId}`);

      const status = response.data.data.status;

      console.log(`Status do pagamento: ${status}`);

      if (status === 'paid') {
        console.log('✅ Pagamento confirmado! Preparando pedido...');
        clearInterval(interval);
        // Aqui você processaria o pedido na cozinha
        prepararPedido(transactionId);
      } else if (status === 'expired' || status === 'cancelled') {
        console.log('❌ Pagamento não realizado');
        clearInterval(interval);
      }

      tentativas++;
      if (tentativas >= maxTentativas) {
        console.log('⏰ Timeout na verificação do pagamento');
        clearInterval(interval);
      }
    } catch (error) {
      console.error('Erro ao verificar status:', error);
    }
  }, 30000); // Verifica a cada 30 segundos
}

function prepararPedido(transactionId: string) {
  console.log(`Preparando pedido da transação ${transactionId}`);
  // Integração com sistema da cozinha
}
```

## 💼 Exemplo 2: SaaS com Mensalidades

```typescript
import axios from 'axios';

const API_BASE = 'http://localhost:3000/api/v2';

// 1. Configurar planos no sistema
async function configurarPlanos() {
  const planos = [
    {
      name: 'Plano Básico',
      description: 'Ideal para começar',
      amount: 2990, // R$ 29,90
      interval: 'month',
      intervalCount: 1,
      trialPeriodDays: 7,
      metadata: {
        features: ['5 usuários', '10GB storage', 'Suporte por email'],
      },
    },
    {
      name: 'Plano Profissional',
      description: 'Para equipes em crescimento',
      amount: 9990, // R$ 99,90
      interval: 'month',
      intervalCount: 1,
      trialPeriodDays: 14,
      metadata: {
        features: [
          'Usuários ilimitados',
          '100GB storage',
          'Suporte prioritário',
        ],
      },
    },
    {
      name: 'Plano Enterprise',
      description: 'Solução completa',
      amount: 29990, // R$ 299,90
      interval: 'month',
      intervalCount: 1,
      metadata: {
        features: ['Tudo do Pro', 'Storage ilimitado', 'Gerente dedicado'],
      },
    },
  ];

  for (const plano of planos) {
    try {
      const response = await axios.post(`${API_BASE}/plans`, plano);
      console.log(
        `Plano criado: ${response.data.data.name} - ${response.data.data.id}`,
      );
    } catch (error) {
      console.error(`Erro ao criar plano ${plano.name}:`, error);
    }
  }
}

// 2. Cliente se inscreve em um plano
async function inscreverCliente(email: string, planId: string) {
  try {
    // Criar cliente
    const customer = await axios.post(`${API_BASE}/customers`, {
      name: 'Empresa XYZ LTDA',
      email: email,
      document: '12345678000190', // CNPJ
      phone: '+5511999999999',
      metadata: {
        company: 'Empresa XYZ',
        segment: 'Tecnologia',
      },
    });

    console.log('Cliente criado:', customer.data.data.id);

    // Criar assinatura
    const subscription = await axios.post(`${API_BASE}/payments/subscription`, {
      customerId: customer.data.data.id,
      planId: planId,
      provider: 'pix',
      method: 'pix',
      metadata: {
        source: 'website',
        campaign: 'launch-promo',
      },
    });

    console.log('Assinatura criada:', subscription.data.data);

    return {
      customerId: customer.data.data.id,
      subscriptionId: subscription.data.data.subscriptionId,
      transaction: subscription.data.data.transaction,
    };
  } catch (error) {
    console.error('Erro ao inscrever cliente:', error);
    throw error;
  }
}

// 3. Gerenciar assinatura
async function gerenciarAssinatura() {
  // Listar assinaturas de um cliente
  const customerId = 'cus_123';

  const subscriptions = await axios.get(
    `${API_BASE}/customers/${customerId}/subscriptions`,
  );

  console.log('Assinaturas do cliente:', subscriptions.data.data);

  // Cancelar assinatura
  const subscriptionId = subscriptions.data.data[0].id;

  await axios.delete(`${API_BASE}/payments/subscriptions/${subscriptionId}`, {
    data: {
      immediately: false, // Cancela no fim do período
    },
  });

  console.log('Assinatura cancelada');
}

// 4. Verificar assinaturas expirando
async function verificarAssinaturasExpirando() {
  // Em um sistema real, isso seria um job agendado
  const subscriptions = await axios.get(`${API_BASE}/subscriptions`);

  const hoje = new Date();
  const em7Dias = new Date(hoje.getTime() + 7 * 24 * 60 * 60 * 1000);

  for (const sub of subscriptions.data.data) {
    const fim = new Date(sub.currentPeriodEnd);

    if (fim <= em7Dias && fim > hoje) {
      console.log(`Assinatura ${sub.id} expira em breve`);
      // Enviar email de lembrete
      // Tentar renovação automática
    }
  }
}
```

## 🛒 Exemplo 3: Marketplace

```typescript
import axios from 'axios';

const API_BASE = 'http://localhost:3000/api/v2';

// Sistema de marketplace com split de pagamento
async function processarVendaMarketplace() {
  const venda = {
    vendedor: {
      id: 'seller_789',
      nome: 'Loja do João',
      percentual: 85, // Vendedor fica com 85%
    },
    comprador: {
      nome: 'Maria Silva',
      email: 'maria@email.com',
      cpf: '98765432100',
    },
    produtos: [
      { nome: 'Camiseta', preco: 59.9 },
      { nome: 'Calça Jeans', preco: 129.9 },
    ],
  };

  const total = venda.produtos.reduce((sum, p) => sum + p.preco, 0);
  const valorVendedor = total * (venda.vendedor.percentual / 100);
  const valorPlataforma = total - valorVendedor;

  try {
    // Criar cliente
    const customer = await axios.post(`${API_BASE}/customers`, {
      name: venda.comprador.nome,
      email: venda.comprador.email,
      document: venda.comprador.cpf,
    });

    // Criar pagamento com metadata de split
    const payment = await axios.post(`${API_BASE}/payments/one-time`, {
      customerId: customer.data.data.id,
      provider: 'pix',
      amount: Math.round(total * 100),
      currency: 'BRL',
      method: 'pix',
      description: 'Compra no Marketplace',
      metadata: {
        sellerId: venda.vendedor.id,
        sellerAmount: Math.round(valorVendedor * 100),
        platformAmount: Math.round(valorPlataforma * 100),
        produtos: venda.produtos,
      },
    });

    console.log('Pagamento criado:', payment.data.data);

    return payment.data.data;
  } catch (error) {
    console.error('Erro ao processar venda:', error);
    throw error;
  }
}
```

## 🔔 Exemplo 4: Configurar Webhook Handler

```typescript
import express from 'express';
import axios from 'axios';

const app = express();
app.use(express.json());

// Endpoint para receber webhooks
app.post('/api/v2/webhooks/pix', async (req, res) => {
  const { evento, txid, valor } = req.body;

  console.log('Webhook recebido:', { evento, txid, valor });

  // O sistema já atualizou o status automaticamente
  // Aqui você adiciona suas regras de negócio

  if (evento === 'pix.received') {
    // Buscar transação
    const transactions = await axios.get(
      `http://localhost:3000/api/v2/payments?providerId=${txid}`,
    );

    const transaction = transactions.data.data[0];

    if (transaction) {
      // Processar baseado no tipo
      if (transaction.metadata?.orderId) {
        // É um pedido - liberar para preparação
        await liberarPedido(transaction.metadata.orderId);
      } else if (transaction.subscriptionId) {
        // É uma assinatura - ativar acesso
        await ativarAssinatura(transaction.subscriptionId);
      }

      // Enviar confirmação por email
      await enviarEmailConfirmacao(transaction.customerId, transaction);
    }
  }

  res.status(200).json({ success: true });
});

async function liberarPedido(orderId: string) {
  console.log(`Liberando pedido ${orderId} para preparação`);
  // Integração com sistema de cozinha/estoque
}

async function ativarAssinatura(subscriptionId: string) {
  console.log(`Ativando acesso para assinatura ${subscriptionId}`);
  // Dar acesso ao sistema
}

async function enviarEmailConfirmacao(customerId: string, transaction: any) {
  console.log(`Enviando email de confirmação para cliente ${customerId}`);
  // Integração com serviço de email
}

app.listen(3000, () => {
  console.log('Servidor de webhooks rodando na porta 3000');
});
```

## 📊 Exemplo 5: Dashboard de Relatórios

```typescript
import axios from 'axios';

const API_BASE = 'http://localhost:3000/api/v2';

// Gerar relatório de vendas
async function gerarRelatorioVendas(dataInicio: Date, dataFim: Date) {
  try {
    const response = await axios.get(`${API_BASE}/payments`, {
      params: {
        startDate: dataInicio.toISOString(),
        endDate: dataFim.toISOString(),
        status: 'paid',
      },
    });

    const transactions = response.data.data;

    // Análise
    const total = transactions.reduce(
      (sum: number, t: any) => sum + t.amount,
      0,
    );
    const porMetodo = transactions.reduce((acc: any, t: any) => {
      acc[t.method] = (acc[t.method] || 0) + 1;
      return acc;
    }, {});

    console.log('=== RELATÓRIO DE VENDAS ===');
    console.log(
      `Período: ${dataInicio.toLocaleDateString()} a ${dataFim.toLocaleDateString()}`,
    );
    console.log(`Total de transações: ${transactions.length}`);
    console.log(`Valor total: R$ ${(total / 100).toFixed(2)}`);
    console.log(
      `Ticket médio: R$ ${(total / transactions.length / 100).toFixed(2)}`,
    );
    console.log('\nTransações por método:');
    Object.entries(porMetodo).forEach(([metodo, count]) => {
      console.log(`  ${metodo}: ${count}`);
    });

    return {
      periodo: { inicio: dataInicio, fim: dataFim },
      totalTransacoes: transactions.length,
      valorTotal: total / 100,
      ticketMedio: total / transactions.length / 100,
      porMetodo,
    };
  } catch (error) {
    console.error('Erro ao gerar relatório:', error);
    throw error;
  }
}

// Usar o relatório
const hoje = new Date();
const mesPassado = new Date(hoje.getTime() - 30 * 24 * 60 * 60 * 1000);

gerarRelatorioVendas(mesPassado, hoje);
```

## 🔄 Exemplo 6: Reembolso

```typescript
import axios from 'axios';

const API_BASE = 'http://localhost:3000/api/v2';

async function processarReembolso(transactionId: string, motivo: string) {
  try {
    // Buscar transação
    const transaction = await axios.get(
      `${API_BASE}/payments/${transactionId}`,
    );

    console.log('Transação encontrada:', transaction.data.data);

    if (transaction.data.data.status !== 'paid') {
      throw new Error('Apenas transações pagas podem ser reembolsadas');
    }

    // Processar reembolso
    await axios.post(`${API_BASE}/payments/${transactionId}/refund`, {
      amount: transaction.data.data.amount, // Reembolso total
      reason: motivo,
    });

    console.log('Reembolso processado com sucesso');

    // Notificar cliente
    // Atualizar estoque/sistema
  } catch (error) {
    console.error('Erro ao processar reembolso:', error);
    throw error;
  }
}

// Exemplo de uso
processarReembolso('txn_1234567890', 'Produto com defeito');
```

Esses exemplos cobrem os principais casos de uso do gateway de pagamento!
