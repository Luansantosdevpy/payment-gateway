import { PaymentMethod } from '../../enums/PaymentMethod';
import { PaymentStatus } from '../../enums/PaymentStatus';

/**
 * Interface para definir um provedor de pagamento
 * Permite integração com múltiplos gateways (Stripe, Mercado Pago, PagSeguro, etc.)
 */
export interface IPaymentProvider {
  /**
   * Nome do provedor (ex: 'stripe', 'mercadopago', 'pagseguro')
   */
  readonly name: string;

  /**
   * Métodos de pagamento suportados por este provedor
   */
  readonly supportedMethods: PaymentMethod[];

  /**
   * Cria um pagamento único (one-time payment)
   */
  createPayment(data: CreatePaymentRequest): Promise<PaymentResponse>;

  /**
   * Cria uma assinatura recorrente
   */
  createSubscription(
    data: CreateSubscriptionRequest,
  ): Promise<SubscriptionResponse>;

  /**
   * Cancela uma assinatura
   */
  cancelSubscription(subscriptionId: string): Promise<void>;

  /**
   * Consulta o status de um pagamento
   */
  getPaymentStatus(paymentId: string): Promise<PaymentStatusResponse>;

  /**
   * Processa webhook do provedor
   */
  processWebhook(payload: any, signature?: string): Promise<WebhookEvent>;

  /**
   * Cria um cliente no provedor
   */
  createCustomer(data: CreateCustomerRequest): Promise<CustomerResponse>;

  /**
   * Realiza reembolso de um pagamento
   */
  refundPayment(paymentId: string, amount?: number): Promise<RefundResponse>;
}

export interface CreatePaymentRequest {
  amount: number;
  currency: string;
  method: PaymentMethod;
  customerId: string;
  description?: string;
  metadata?: Record<string, any>;
  installments?: number;
  callbackUrl?: string;
  expiresAt?: Date;
}

export interface CreateSubscriptionRequest {
  customerId: string;
  planId: string;
  method: PaymentMethod;
  startDate?: Date;
  metadata?: Record<string, any>;
}

export interface PaymentResponse {
  id: string;
  status: PaymentStatus;
  amount: number;
  currency: string;
  method: PaymentMethod;
  paymentUrl?: string;
  qrCode?: string;
  qrCodeBase64?: string;
  boletoUrl?: string;
  pixCopyPaste?: string;
  expiresAt?: Date;
  createdAt: Date;
  metadata?: Record<string, any>;
}

export interface SubscriptionResponse {
  id: string;
  status: string;
  customerId: string;
  planId: string;
  currentPeriodStart: Date;
  currentPeriodEnd: Date;
  createdAt: Date;
  metadata?: Record<string, any>;
}

export interface PaymentStatusResponse {
  id: string;
  status: PaymentStatus;
  amount: number;
  paidAt?: Date;
  updatedAt: Date;
}

export interface WebhookEvent {
  type: string;
  data: any;
  providerId: string;
  createdAt: Date;
}

export interface CreateCustomerRequest {
  name: string;
  email: string;
  document: string;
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
}

export interface CustomerResponse {
  id: string;
  providerId: string;
  name: string;
  email: string;
  document: string;
  createdAt: Date;
}

export interface RefundResponse {
  id: string;
  paymentId: string;
  amount: number;
  status: string;
  createdAt: Date;
}
