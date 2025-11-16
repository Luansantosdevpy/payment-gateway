# 🔧 Troubleshooting e Códigos de Erro - Payment Gateway

Guia completo de solução de problemas e tratamento de erros.

## 📊 Códigos de Status HTTP

### Sucesso (2xx)

| Código | Significado | Quando Ocorre                                          |
| ------ | ----------- | ------------------------------------------------------ |
| 200    | OK          | Consultas e operações bem-sucedidas                    |
| 201    | Created     | Recurso criado com sucesso (cliente, pagamento, plano) |

### Erros do Cliente (4xx)

| Código | Significado          | Causa Comum                       | Solução                                                    |
| ------ | -------------------- | --------------------------------- | ---------------------------------------------------------- |
| 400    | Bad Request          | Dados inválidos no body           | Verificar formato JSON e campos obrigatórios               |
| 404    | Not Found            | Recurso não encontrado            | Verificar se ID existe (customer_id, transaction_id, etc.) |
| 422    | Unprocessable Entity | Dados válidos mas lógica inválida | Ex: tentar pagar assinatura sem plano                      |

### Erros do Servidor (5xx)

| Código | Significado           | Causa Comum                        | Solução                               |
| ------ | --------------------- | ---------------------------------- | ------------------------------------- |
| 500    | Internal Server Error | Erro no servidor ou provedor       | Verificar logs, tentar novamente      |
| 503    | Service Unavailable   | Provedor de pagamento indisponível | Aguardar ou usar provedor alternativo |

---

## ❌ Erros Comuns e Soluções

### 1. "Customer not found"

**Erro:**

```json
{
  "success": false,
  "message": "Customer cus_123 not found"
}
```

**Causa:** Tentou criar pagamento com customerId inexistente

**Solução:**

```javascript
// ❌ Errado
const payment = await createPayment({ customerId: 'cus_123', ... });

// ✅ Correto - Criar ou buscar cliente primeiro
const customer = await createCustomer({ name: 'João', ... });
const payment = await createPayment({ customerId: customer.id, ... });
```

---

### 2. "Plan not found"

**Erro:**

```json
{
  "success": false,
  "message": "Plan plan_456 not found"
}
```

**Causa:** Tentou criar assinatura com planId inexistente

**Solução:**

```javascript
// 1. Criar plano primeiro (ou usar existente)
const plan = await createPlan({ name: 'Básico', amount: 2990, ... });

// 2. Usar o ID do plano
const subscription = await createSubscription({
  planId: plan.id,
  ...
});
```

---

### 3. Valores incorretos (centavos)

**Erro:**

```json
{
  "success": false,
  "message": "Invalid amount"
}
```

**Causa:** Enviou valor em reais ao invés de centavos

**Solução:**

```javascript
// ❌ Errado
amount: 50.0;

// ✅ Correto (sempre em centavos)
amount: 5000; // R$ 50,00
amount: Math.round(50.0 * 100); // R$ 50,00
```

---

### 4. "Provider 'xyz' not found"

**Erro:**

```json
{
  "success": false,
  "message": "Payment provider 'stripe' not found"
}
```

**Causa:** Provedor não está registrado/configurado

**Solução:**

```javascript
// Verificar provedores disponíveis
GET / api / v2 / providers; // (endpoint não implementado, use 'pix' por padrão)

// Por enquanto, use apenas 'pix'
provider: 'pix';
```

---

### 5. "Payment method not supported"

**Erro:**

```json
{
  "success": false,
  "message": "Payment method credit_card is not supported by pix"
}
```

**Causa:** Método de pagamento incompatível com o provedor

**Solução:**

```javascript
// ❌ Errado - PIX não suporta cartão
{ provider: 'pix', method: 'credit_card' }

// ✅ Correto
{ provider: 'pix', method: 'pix' }
```

**Métodos por Provedor:**
| Provedor | Métodos Suportados |
|----------|-------------------|
| pix | `pix` |
| stripe | `credit_card`, `debit_card` |
| mercadopago | `pix`, `credit_card`, `boleto` |

---

### 6. "Transaction not paid, cannot refund"

**Erro:**

```json
{
  "success": false,
  "message": "Transaction txn_123 is not paid, cannot refund"
}
```

**Causa:** Tentou reembolsar pagamento não pago

**Solução:**

```javascript
// Verificar status antes de reembolsar
const payment = await getPaymentStatus(transactionId);

if (payment.status === 'paid') {
  await refundPayment(transactionId);
} else {
  console.log('Pagamento ainda não foi pago');
}
```

---

### 7. Webhook não funciona

**Sintomas:**

- Status não atualiza automaticamente
- Eventos não são processados

**Causas Comuns:**

1. **URL incorreta no provedor**

   ```
   ✅ Correto: https://seu-dominio.com/api/v2/webhooks/pix
   ❌ Errado: https://seu-dominio.com/webhooks
   ```

2. **Localhost em produção**

   ```javascript
   // ❌ Não funciona (provedor não alcança localhost)
   webhook_url: 'http://localhost:3000/api/v2/webhooks/pix';

   // ✅ Use ngrok em desenvolvimento
   webhook_url: 'https://abc123.ngrok.io/api/v2/webhooks/pix';
   ```

3. **Assinatura inválida**
   ```javascript
   // Verifique se está validando a assinatura corretamente
   const signature = req.headers['x-signature'];
   // Implementar validação específica do provedor
   ```

**Solução para desenvolvimento:**

```bash
# 1. Instalar ngrok
npm install -g ngrok

# 2. Expor servidor local
ngrok http 3000

# 3. Usar URL do ngrok como webhook
# Ex: https://abc123.ngrok.io/api/v2/webhooks/pix
```

---

### 8. "Cannot find module 'express'"

**Erro no terminal:**

```
Error: Cannot find module 'express'
```

**Causa:** Dependências não instaladas

**Solução:**

```bash
# Instalar dependências
npm install

# Ou com yarn
yarn install
```

---

### 9. Erro de conexão com provedor

**Erro:**

```json
{
  "success": false,
  "message": "Error connecting to payment provider"
}
```

**Causas:**

1. **Variáveis de ambiente não configuradas**

   ```bash
   # Verificar .env
   URL_CLIENT=https://api.provedor.com
   CLIENT_ID=seu-client-id
   CLIENT_SECRET=seu-client-secret
   PIX_KEY=sua-chave-pix
   ```

2. **Credenciais inválidas**

   - Verificar CLIENT_ID e CLIENT_SECRET
   - Verificar se credenciais são de produção/sandbox correto

3. **URL incorreta**

   ```bash
   # ❌ Errado
   URL_CLIENT=api.provedor.com

   # ✅ Correto
   URL_CLIENT=https://api.provedor.com
   ```

---

### 10. QR Code não aparece

**Sintomas:**

- Response não contém `qrCode` ou `pixCopyPaste`

**Causas:**

1. **Pagamento não é PIX**

   ```javascript
   // qrCode só existe em pagamentos PIX
   if (payment.method === 'pix') {
     console.log(payment.qrCode);
   }
   ```

2. **Provider não retornou QR Code**
   - Verificar logs do servidor
   - Pode ser erro de integração com provedor

**Solução:**

```javascript
// Sempre verificar se campos existem
if (payment.qrCode) {
  displayQRCode(payment.qrCode);
} else if (payment.pixCopyPaste) {
  displayPixCode(payment.pixCopyPaste);
} else if (payment.boletoUrl) {
  redirectTo(payment.boletoUrl);
}
```

---

## 🔍 Debug e Logs

### Ativar Logs Detalhados

```bash
# No .env
NODE_ENV=development
LOG_LEVEL=debug
```

### Logs Importantes

```javascript
// Logs do sistema (Winston)
INFO: PaymentOrchestrationService - Processing one-time payment
DEBUG: PixPaymentProvider - Creating PIX payment
INFO: Transaction created successfully: txn_123
ERROR: PixPaymentProvider - Error creating payment
```

### Verificar Logs de Erro

```bash
# Logs aparecem no console
npm run dev

# Ou salvar em arquivo (futuro)
# tail -f logs/error.log
```

---

## 🧪 Testar Erros

### Simular Erro de Customer não encontrado

```bash
curl -X POST http://localhost:3000/api/v2/payments/one-time \
  -H "Content-Type: application/json" \
  -d '{
    "customerId": "cus_inexistente",
    "provider": "pix",
    "amount": 5000,
    "method": "pix"
  }'
```

### Simular Erro de Valor Inválido

```bash
curl -X POST http://localhost:3000/api/v2/payments/one-time \
  -H "Content-Type: application/json" \
  -d '{
    "customerId": "cus_123",
    "provider": "pix",
    "amount": -100,
    "method": "pix"
  }'
```

---

## 📋 Checklist de Debug

Quando algo não funcionar:

- [ ] Servidor está rodando? (`npm run dev`)
- [ ] Variáveis de ambiente configuradas? (`.env`)
- [ ] Dependências instaladas? (`npm install`)
- [ ] Cliente foi criado antes do pagamento?
- [ ] Valores em centavos? (R$ 50,00 = 5000)
- [ ] IDs corretos nas variáveis?
- [ ] Logs no console mostram algum erro?
- [ ] Request no formato correto? (JSON válido)
- [ ] Endpoint correto? (`/api/v2/...`)

---

## 💡 Dicas de Tratamento de Erros

### Frontend (React/Next.js)

```typescript
async function criarPagamento(dados: any) {
  try {
    const response = await fetch('/api/v2/payments/one-time', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(dados),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.message || 'Erro ao criar pagamento');
    }

    const result = await response.json();
    return result.data;
  } catch (error) {
    console.error('Erro:', error);

    // Mostrar mensagem amigável ao usuário
    if (error.message.includes('Customer not found')) {
      alert('Cliente não encontrado. Por favor, cadastre-se primeiro.');
    } else if (error.message.includes('amount')) {
      alert('Valor inválido.');
    } else {
      alert('Erro ao processar pagamento. Tente novamente.');
    }

    throw error;
  }
}
```

### Backend (Node.js)

```typescript
app.post('/meu-endpoint', async (req, res) => {
  try {
    const payment = await paymentGateway.createPayment(req.body);
    res.json({ success: true, data: payment });
  } catch (error) {
    console.error('Erro ao criar pagamento:', error);

    // Retornar erro apropriado
    if (error.message.includes('Customer not found')) {
      return res.status(404).json({
        success: false,
        message: 'Cliente não encontrado',
        code: 'CUSTOMER_NOT_FOUND',
      });
    }

    res.status(500).json({
      success: false,
      message: 'Erro interno do servidor',
      code: 'INTERNAL_ERROR',
    });
  }
});
```

---

## 🆘 Suporte

Se o problema persistir:

1. **Verificar documentação:**

   - [ARCHITECTURE.md](./ARCHITECTURE.md) - API completa
   - [EXAMPLES.md](./EXAMPLES.md) - Exemplos práticos

2. **Testar com Postman/Insomnia:**

   - Importar collection
   - Testar endpoint isoladamente

3. **Abrir issue no GitHub:**

   - Incluir: código, erro completo, logs
   - Descrever: o que tentou fazer, o que esperava, o que aconteceu

4. **Stack Overflow:**
   - Tag: `payment-gateway`, `nodejs`, `typescript`

---

## 📊 Monitoramento (Produção)

### Métricas Importantes

```javascript
// Taxas de erro
- Pagamentos falhados / Total de pagamentos
- Webhooks não processados
- Timeouts de conexão com provedor

// Performance
- Tempo de resposta médio
- Tempo para gerar QR Code
- Latência de webhooks

// Negócio
- Taxa de conversão (pagamentos pagos / criados)
- Valor médio de transação
- Assinaturas ativas
```

### Ferramentas Recomendadas

- **Logs**: Winston + CloudWatch / DataDog
- **APM**: New Relic / Datadog
- **Uptime**: Pingdom / UptimeRobot
- **Alertas**: PagerDuty / OpsGenie

---

**Lembre-se:** A maioria dos problemas está relacionada a:

1. Valores em centavos ❌ 50.00 ✅ 5000
2. IDs inexistentes (customer, plan, etc.)
3. Variáveis de ambiente não configuradas

Boa sorte! 🚀
