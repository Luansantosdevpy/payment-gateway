# 🎯 Guia de Início Rápido - Payment Gateway

Este guia te ajuda a começar a usar o Payment Gateway em minutos.

## 📋 Pré-requisitos

- Node.js 16+ instalado
- npm ou yarn
- Credenciais de um provedor de pagamento (PIX, Stripe, etc.)

## 🚀 Passo 1: Instalação

```bash
# Clone o repositório
git clone https://github.com/Luansantosdevpy/payment-gateway.git
cd payment-gateway

# Instale as dependências
npm install
```

## ⚙️ Passo 2: Configuração

```bash
# Copie o arquivo de exemplo
cp .env.example .env

# Edite o .env com suas credenciais
# Para Windows, use: notepad .env
# Para Linux/Mac, use: nano .env
```

Configuração mínima necessária:

```env
PORT=3000
NODE_ENV=development

URL_CLIENT=https://api.seu-provedor.com
PIX_KEY=sua-chave-pix
CLIENT_ID=seu-client-id
CLIENT_SECRET=seu-client-secret
```

## 🏃 Passo 3: Iniciar o Servidor

```bash
# Desenvolvimento (com hot reload)
npm run dev

# Ou compilar e rodar em produção
npm run build
npm start
```

Você verá:

```
Payment Gateway listening on port 3000!
Initializing default payment providers
Registering payment provider: pix
1 payment provider(s) initialized
```

## 🧪 Passo 4: Primeiro Teste

Teste se o servidor está funcionando:

```bash
# Windows PowerShell
Invoke-WebRequest -Uri http://localhost:3000/api/v2/plans -Method GET

# Linux/Mac
curl http://localhost:3000/api/v2/plans
```

## 💳 Passo 5: Primeiro Pagamento

### 5.1 Criar um Cliente

```bash
curl -X POST http://localhost:3000/api/v2/customers \
  -H "Content-Type: application/json" \
  -d '{
    "name": "João Silva",
    "email": "joao@example.com",
    "document": "12345678900",
    "phone": "+5511999999999"
  }'
```

Resposta:

```json
{
  "success": true,
  "data": {
    "id": "cus_1234567890_abc",
    "name": "João Silva",
    "email": "joao@example.com",
    ...
  }
}
```

**💡 Guarde o `id` do cliente!**

### 5.2 Criar um Pagamento PIX

```bash
curl -X POST http://localhost:3000/api/v2/payments/one-time \
  -H "Content-Type: application/json" \
  -d '{
    "customerId": "cus_1234567890_abc",
    "provider": "pix",
    "amount": 5000,
    "currency": "BRL",
    "method": "pix",
    "description": "Teste de pagamento"
  }'
```

Resposta:

```json
{
  "success": true,
  "data": {
    "id": "txn_9876543210_xyz",
    "status": "pending",
    "qrCode": "00020126580014br.gov.bcb.pix...",
    "pixCopyPaste": "00020126580014br.gov.bcb.pix...",
    ...
  }
}
```

**🎉 Sucesso! Seu primeiro pagamento foi criado!**

## 📱 Passo 6: Testar com Postman/Insomnia

### Importar Coleção

Crie uma nova coleção com estes endpoints:

**Base URL:** `http://localhost:3000/api/v2`

| Método | Endpoint                 | Descrição           |
| ------ | ------------------------ | ------------------- |
| POST   | `/customers`             | Criar cliente       |
| POST   | `/payments/one-time`     | Criar pagamento     |
| GET    | `/payments/:id`          | Consultar pagamento |
| GET    | `/customers`             | Listar clientes     |
| POST   | `/plans`                 | Criar plano         |
| POST   | `/payments/subscription` | Criar assinatura    |

### Exemplo Postman

```json
// POST /api/v2/payments/one-time
{
  "customerId": "{{customer_id}}",
  "provider": "pix",
  "amount": 5000,
  "currency": "BRL",
  "method": "pix",
  "description": "Pedido #123",
  "metadata": {
    "orderId": "ORD-123"
  }
}
```

## 🎓 Próximos Passos

### Cenário 1: E-commerce / Vendas Avulsas

Você está pronto! Use:

- `POST /customers` - Criar clientes
- `POST /payments/one-time` - Criar pagamentos
- `GET /payments/:id` - Verificar status

### Cenário 2: SaaS / Mensalidades

1. **Criar Planos**

```bash
curl -X POST http://localhost:3000/api/v2/plans \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Plano Básico",
    "amount": 2990,
    "interval": "month",
    "intervalCount": 1
  }'
```

2. **Inscrever Cliente**

```bash
curl -X POST http://localhost:3000/api/v2/payments/subscription \
  -H "Content-Type: application/json" \
  -d '{
    "customerId": "cus_123",
    "planId": "plan_456",
    "provider": "pix",
    "method": "pix"
  }'
```

### Cenário 3: Configurar Webhooks

1. Exponha seu localhost (desenvolvimento):

```bash
# Usando ngrok
ngrok http 3000
```

2. Configure a URL no seu provedor:

```
https://seu-dominio.ngrok.io/api/v2/webhooks/pix
```

3. O sistema processará automaticamente os webhooks!

## 📚 Documentação Completa

- [ARCHITECTURE.md](./ARCHITECTURE.md) - Arquitetura e todos os endpoints
- [EXAMPLES.md](./EXAMPLES.md) - Exemplos práticos por caso de uso
- [MIGRATION.md](./MIGRATION.md) - Migração da API v1 para v2

## 🔍 Verificar Logs

Os logs aparecem no console:

```
INFO: PaymentOrchestrationService - Processing one-time payment
INFO: PixPaymentProvider - Creating PIX payment
INFO: Transaction created successfully: txn_123
```

## ❓ Problemas Comuns

### Erro: "Cannot find module 'express'"

```bash
npm install
```

### Erro: "Provider 'pix' not found"

Verifique se as variáveis de ambiente estão configuradas no `.env`

### Erro: "Customer not found"

Certifique-se de criar o cliente antes de criar pagamentos

### Erro de conexão com provedor

Verifique:

1. URL_CLIENT está correta
2. Credenciais (CLIENT_ID, CLIENT_SECRET) estão corretas
3. Sua conexão com internet

## 💡 Dicas

1. **Desenvolvimento**: Use `npm run dev` para hot reload
2. **IDs**: Todos os IDs gerados são únicos (timestamp + random)
3. **Valores**: Sempre em centavos (R$ 50,00 = 5000)
4. **Status**: Monitore mudanças via webhooks
5. **Logs**: Winston registra tudo para debug

## 🎯 Checklist de Implementação

- [ ] Servidor rodando
- [ ] Cliente criado
- [ ] Primeiro pagamento criado
- [ ] Status consultado
- [ ] Webhooks configurados (opcional)
- [ ] Planos criados (se usar assinaturas)
- [ ] Testes realizados

## 🚀 Pronto para Produção?

Antes de ir para produção:

1. [ ] Configure `NODE_ENV=production`
2. [ ] Use HTTPS (certificado SSL)
3. [ ] Implemente autenticação JWT
4. [ ] Configure rate limiting
5. [ ] Monitore logs (Winston + serviço externo)
6. [ ] Configure backup de dados
7. [ ] Teste webhooks em produção
8. [ ] Configure alertas de erro

## 📞 Suporte

- 📖 Documentação: [ARCHITECTURE.md](./ARCHITECTURE.md)
- 💡 Exemplos: [EXAMPLES.md](./EXAMPLES.md)
- 🐛 Issues: [GitHub Issues](https://github.com/Luansantosdevpy/payment-gateway/issues)

**Boa sorte com sua integração! 🎉**
