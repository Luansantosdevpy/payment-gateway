import { Router } from 'express';
import { PaymentGatewayController } from '../../controllers/paymentGatewayController';
import { CustomerController } from '../../controllers/customerController';
import { SubscriptionController } from '../../controllers/subscriptionController';
import { WebhookController } from '../../controllers/webhookController';
import { PaymentOrchestrationService } from '../../services/paymentOrchestrationService';
import { TransactionService } from '../../services/transactionService';
import { CustomerService } from '../../services/customerService';
import { SubscriptionService } from '../../services/subscriptionService';
import { WebhookService } from '../../services/webhookService';

/**
 * Rotas da API v2 - Nova arquitetura
 */
export default async (): Promise<Router> => {
  const router = Router();

  // Inicializa serviços
  const transactionService = new TransactionService();
  const customerService = new CustomerService();
  const subscriptionService = new SubscriptionService();
  const webhookService = new WebhookService(transactionService);

  const orchestrationService = new PaymentOrchestrationService(
    transactionService,
    customerService,
    subscriptionService,
  );

  // Inicializa controladores
  const paymentController = new PaymentGatewayController(
    orchestrationService,
    transactionService,
  );
  const customerController = new CustomerController(customerService);
  const subscriptionController = new SubscriptionController(
    subscriptionService,
  );
  const webhookController = new WebhookController(webhookService);

  // ==================== ROTAS DE PAGAMENTOS ====================

  // Cria pagamento único (vendas avulsas)
  router.post('/payments/one-time', paymentController.createOneTimePayment);

  // Cria assinatura com pagamento recorrente
  router.post(
    '/payments/subscription',
    paymentController.createSubscriptionPayment,
  );

  // Consulta status de um pagamento
  router.get('/payments/:transactionId', paymentController.getPaymentStatus);

  // Lista transações com filtros
  router.get('/payments', paymentController.listPayments);

  // Reembolsa um pagamento
  router.post(
    '/payments/:transactionId/refund',
    paymentController.refundPayment,
  );

  // Cancela uma assinatura
  router.delete(
    '/payments/subscriptions/:subscriptionId',
    paymentController.cancelSubscription,
  );

  // ==================== ROTAS DE CLIENTES ====================

  // Cria um novo cliente
  router.post('/customers', customerController.createCustomer);

  // Busca um cliente
  router.get('/customers/:customerId', customerController.getCustomer);

  // Lista clientes
  router.get('/customers', customerController.listCustomers);

  // Atualiza um cliente
  router.put('/customers/:customerId', customerController.updateCustomer);

  // ==================== ROTAS DE PLANOS E ASSINATURAS ====================

  // Cria um plano
  router.post('/plans', subscriptionController.createPlan);

  // Busca um plano
  router.get('/plans/:planId', subscriptionController.getPlan);

  // Lista planos ativos
  router.get('/plans', subscriptionController.listPlans);

  // Desativa um plano
  router.delete('/plans/:planId', subscriptionController.deactivatePlan);

  // Busca uma assinatura
  router.get(
    '/subscriptions/:subscriptionId',
    subscriptionController.getSubscription,
  );

  // Lista assinaturas de um cliente
  router.get(
    '/customers/:customerId/subscriptions',
    subscriptionController.getCustomerSubscriptions,
  );

  // ==================== ROTAS DE WEBHOOKS ====================

  // Recebe webhooks dos provedores
  router.post('/webhooks/:provider', webhookController.handleWebhook);

  return router;
};
