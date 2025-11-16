import { IPaymentProvider } from '../interfaces/payment/IPaymentProvider';
import { Transaction } from '../entities';
import { TransactionType } from '../enums/TransactionType';
import Logger from '../utils/logger/logger';

/**
 * Interface para estratégia de pagamento
 */
export interface IPaymentStrategy {
  readonly type: TransactionType;
  execute(provider: IPaymentProvider, data: any): Promise<Transaction>;
}

/**
 * Estratégia para pagamentos únicos (vendas avulsas)
 * Ex: Venda em cardápio virtual, pagamento de produto
 */
export class OneTimePaymentStrategy implements IPaymentStrategy {
  readonly type = TransactionType.PAYMENT;

  async execute(
    provider: IPaymentProvider,
    data: OneTimePaymentData,
  ): Promise<Transaction> {
    Logger.info(
      `OneTimePaymentStrategy - Processing payment for customer ${data.customerId}`,
    );

    const paymentResponse = await provider.createPayment({
      amount: data.amount,
      currency: data.currency || 'BRL',
      method: data.method,
      customerId: data.customerId,
      description: data.description,
      metadata: {
        ...data.metadata,
        transactionType: this.type,
        orderId: data.orderId,
      },
      installments: data.installments,
      callbackUrl: data.callbackUrl,
      expiresAt: data.expiresAt,
    });

    const transaction: Transaction = {
      id: `txn_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      customerId: data.customerId,
      amount: data.amount,
      currency: data.currency || 'BRL',
      status: paymentResponse.status,
      type: this.type,
      method: data.method,
      provider: provider.name,
      providerId: paymentResponse.id,
      description: data.description,
      metadata: data.metadata,
      paymentUrl: paymentResponse.paymentUrl,
      qrCode: paymentResponse.qrCode,
      pixCopyPaste: paymentResponse.pixCopyPaste,
      boletoUrl: paymentResponse.boletoUrl,
      expiresAt: paymentResponse.expiresAt,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    return transaction;
  }
}

/**
 * Estratégia para pagamentos recorrentes (assinaturas/mensalidades)
 * Ex: Mensalidade de plano, assinatura de serviço
 */
export class SubscriptionPaymentStrategy implements IPaymentStrategy {
  readonly type = TransactionType.SUBSCRIPTION;

  async execute(
    provider: IPaymentProvider,
    data: SubscriptionPaymentData,
  ): Promise<Transaction> {
    Logger.info(
      `SubscriptionPaymentStrategy - Processing subscription for customer ${data.customerId}`,
    );

    const subscriptionResponse = await provider.createSubscription({
      customerId: data.customerId,
      planId: data.planId,
      method: data.method,
      startDate: data.startDate,
      metadata: {
        ...data.metadata,
        transactionType: this.type,
      },
    });

    const transaction: Transaction = {
      id: `txn_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      customerId: data.customerId,
      amount: data.amount,
      currency: data.currency || 'BRL',
      status: subscriptionResponse.status as any,
      type: this.type,
      method: data.method,
      provider: provider.name,
      providerId: subscriptionResponse.id,
      subscriptionId: subscriptionResponse.id,
      description: `Subscription payment - Plan ${data.planId}`,
      metadata: data.metadata,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    return transaction;
  }
}

/**
 * Context para execução de estratégias de pagamento
 */
export class PaymentStrategyContext {
  private strategy: IPaymentStrategy;

  constructor(strategy: IPaymentStrategy) {
    this.strategy = strategy;
  }

  setStrategy(strategy: IPaymentStrategy): void {
    this.strategy = strategy;
  }

  async executePayment(
    provider: IPaymentProvider,
    data: any,
  ): Promise<Transaction> {
    Logger.debug(`Executing payment strategy: ${this.strategy.type}`);
    return await this.strategy.execute(provider, data);
  }
}

// Types para dados de entrada
export interface OneTimePaymentData {
  customerId: string;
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

export interface SubscriptionPaymentData {
  customerId: string;
  planId: string;
  amount: number;
  currency?: string;
  method: any;
  startDate?: Date;
  metadata?: Record<string, any>;
}
