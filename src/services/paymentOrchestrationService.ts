import { PaymentProviderFactory } from '../providers/PaymentProviderFactory';
import {
  PaymentStrategyContext,
  OneTimePaymentStrategy,
  SubscriptionPaymentStrategy,
  OneTimePaymentData,
  SubscriptionPaymentData,
} from '../strategies/PaymentStrategies';
import { TransactionService } from './transactionService';
import { CustomerService } from './customerService';
import { SubscriptionService } from './subscriptionService';
import { Transaction } from '../entities';
import Logger from '../utils/logger/logger';

/**
 * Serviço principal de orquestração de pagamentos
 * Coordena provedores, estratégias e serviços
 */
export class PaymentOrchestrationService {
  private transactionService: TransactionService;
  private customerService: CustomerService;
  private subscriptionService: SubscriptionService;

  constructor(
    transactionService: TransactionService,
    customerService: CustomerService,
    subscriptionService: SubscriptionService,
  ) {
    this.transactionService = transactionService;
    this.customerService = customerService;
    this.subscriptionService = subscriptionService;
  }

  /**
   * Processa um pagamento único (venda avulsa)
   */
  async processOneTimePayment(
    data: ProcessOneTimePaymentDTO,
  ): Promise<Transaction> {
    Logger.info(`PaymentOrchestrationService - Processing one-time payment`);

    // Valida se o cliente existe
    const customer = await this.customerService.getCustomerById(
      data.customerId,
    );
    if (!customer) {
      throw new Error(`Customer ${data.customerId} not found`);
    }

    // Obtém o provedor de pagamento
    const provider = PaymentProviderFactory.getProvider(data.provider);

    // Cria a estratégia e contexto
    const strategy = new OneTimePaymentStrategy();
    const context = new PaymentStrategyContext(strategy);

    // Prepara os dados para a estratégia
    const paymentData: OneTimePaymentData = {
      customerId: data.customerId,
      amount: data.amount,
      currency: data.currency,
      method: data.method,
      description: data.description,
      metadata: data.metadata,
      orderId: data.orderId,
      installments: data.installments,
      callbackUrl: data.callbackUrl,
      expiresAt: data.expiresAt,
    };

    // Executa o pagamento
    const transaction = await context.executePayment(provider, paymentData);

    // Salva a transação
    await this.transactionService.createTransaction(transaction);

    Logger.info(`One-time payment processed successfully: ${transaction.id}`);
    return transaction;
  }

  /**
   * Processa criação de assinatura com primeiro pagamento
   */
  async processSubscriptionPayment(
    data: ProcessSubscriptionPaymentDTO,
  ): Promise<{
    transaction: Transaction;
    subscriptionId: string;
  }> {
    Logger.info(
      `PaymentOrchestrationService - Processing subscription payment`,
    );

    // Valida se o cliente existe
    const customer = await this.customerService.getCustomerById(
      data.customerId,
    );
    if (!customer) {
      throw new Error(`Customer ${data.customerId} not found`);
    }

    // Valida se o plano existe
    const plan = await this.subscriptionService.getPlanById(data.planId);
    if (!plan) {
      throw new Error(`Plan ${data.planId} not found`);
    }

    // Obtém o provedor de pagamento
    const provider = PaymentProviderFactory.getProvider(data.provider);

    // Cria a estratégia e contexto
    const strategy = new SubscriptionPaymentStrategy();
    const context = new PaymentStrategyContext(strategy);

    // Prepara os dados para a estratégia
    const subscriptionData: SubscriptionPaymentData = {
      customerId: data.customerId,
      planId: data.planId,
      amount: plan.amount,
      currency: plan.currency,
      method: data.method,
      startDate: data.startDate,
      metadata: data.metadata,
    };

    // Executa o pagamento/assinatura
    const transaction = await context.executePayment(
      provider,
      subscriptionData,
    );

    // Salva a transação
    await this.transactionService.createTransaction(transaction);

    // Cria a assinatura no sistema
    const subscription = await this.subscriptionService.createSubscription({
      customerId: data.customerId,
      planId: data.planId,
      provider: data.provider,
      providerId: transaction.providerId,
      method: data.method,
      startDate: data.startDate,
      metadata: data.metadata,
    });

    Logger.info(
      `Subscription payment processed successfully: ${transaction.id}`,
    );
    return {
      transaction,
      subscriptionId: subscription.id,
    };
  }

  /**
   * Cancela uma assinatura
   */
  async cancelSubscription(
    subscriptionId: string,
    immediately = false,
  ): Promise<void> {
    Logger.info(
      `PaymentOrchestrationService - Cancelling subscription ${subscriptionId}`,
    );

    const subscription = await this.subscriptionService.getSubscriptionById(
      subscriptionId,
    );
    if (!subscription) {
      throw new Error(`Subscription ${subscriptionId} not found`);
    }

    // Cancela no provedor se tiver ID do provedor
    if (subscription.providerId) {
      try {
        const provider = PaymentProviderFactory.getProvider(
          subscription.provider,
        );
        await provider.cancelSubscription(subscription.providerId);
      } catch (error) {
        Logger.error(`Error cancelling subscription in provider`, error);
      }
    }

    // Cancela no sistema local
    await this.subscriptionService.cancelSubscription(
      subscriptionId,
      immediately,
    );

    Logger.info(`Subscription cancelled successfully: ${subscriptionId}`);
  }

  /**
   * Consulta status de um pagamento
   */
  async checkPaymentStatus(transactionId: string): Promise<Transaction> {
    Logger.info(
      `PaymentOrchestrationService - Checking payment status ${transactionId}`,
    );

    const transaction = await this.transactionService.getTransactionById(
      transactionId,
    );
    if (!transaction) {
      throw new Error(`Transaction ${transactionId} not found`);
    }

    // Se já está pago, retorna direto
    if (transaction.status === 'paid') {
      return transaction;
    }

    // Consulta status no provedor
    if (transaction.providerId) {
      try {
        const provider = PaymentProviderFactory.getProvider(
          transaction.provider,
        );
        const statusResponse = await provider.getPaymentStatus(
          transaction.providerId,
        );

        // Atualiza status local se mudou
        if (statusResponse.status !== transaction.status) {
          const updatedTransaction =
            await this.transactionService.updateTransactionStatus(
              transactionId,
              statusResponse.status,
              statusResponse.paidAt,
            );
          return updatedTransaction;
        }
      } catch (error) {
        Logger.error(`Error checking payment status in provider`, error);
      }
    }

    return transaction;
  }

  async refundPayment(transactionId: string, amount?: number): Promise<void> {
    Logger.info(
      `PaymentOrchestrationService - Refunding payment ${transactionId}`,
    );

    const transaction = await this.transactionService.getTransactionById(
      transactionId,
    );
    if (!transaction) {
      throw new Error(`Transaction ${transactionId} not found`);
    }

    if (transaction.status !== 'paid') {
      throw new Error(
        `Transaction ${transactionId} is not paid, cannot refund`,
      );
    }

    if (transaction.providerId) {
      const provider = PaymentProviderFactory.getProvider(transaction.provider);
      await provider.refundPayment(transaction.providerId, amount);
    }

    await this.transactionService.updateTransactionStatus(
      transactionId,
      'refunded' as any,
    );

    Logger.info(`Payment refunded successfully: ${transactionId}`);
  }
}

export interface ProcessOneTimePaymentDTO {
  customerId: string;
  provider: string;
  amount: number;
  currency?: string;
  method: any;
  description?: string;
  metadata?: Record<string, any>;
  orderId?: string;
  installments?: number;
  callbackUrl?: string;
  expiresAt?: Date;
}

export interface ProcessSubscriptionPaymentDTO {
  customerId: string;
  planId: string;
  provider: string;
  method: any;
  startDate?: Date;
  metadata?: Record<string, any>;
}
