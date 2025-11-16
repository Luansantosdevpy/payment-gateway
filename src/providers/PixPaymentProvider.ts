import {
  IPaymentProvider,
  CreatePaymentRequest,
  PaymentResponse,
  CreateSubscriptionRequest,
  SubscriptionResponse,
  PaymentStatusResponse,
  WebhookEvent,
  CreateCustomerRequest,
  CustomerResponse,
  RefundResponse,
} from '../interfaces/payment/IPaymentProvider';
import { BasePaymentProvider } from './BasePaymentProvider';
import { PaymentMethod } from '../enums/PaymentMethod';
import { PaymentStatus } from '../enums/PaymentStatus';
import { createHttpClient } from '../utils/authClient';
import Logger from '../utils/logger/logger';
import { handleAxiosError, isAxiosError } from '../utils/handleAxiosError';
import InstantPayment from '../interfaces/instantPaymentPix';

export class PixPaymentProvider
  extends BasePaymentProvider
  implements IPaymentProvider
{
  readonly name = 'pix';
  readonly supportedMethods = [PaymentMethod.PIX];
  private baseURL: string;

  constructor(config?: Record<string, any>) {
    super(config);
    this.baseURL = process.env.URL_CLIENT || '';
  }

  protected validateConfig(): void {
    super.validateConfig();
    if (!this.baseURL) {
      throw new Error('PIX provider requires URL_CLIENT environment variable');
    }
  }

  async createPayment(data: CreatePaymentRequest): Promise<PaymentResponse> {
    this.validatePaymentMethod(data.method);

    const httpClient = await createHttpClient(this.baseURL);

    try {
      Logger.debug('PixPaymentProvider - Creating PIX payment');

      const pixData: Partial<InstantPayment> = {
        calendar: {
          expiration: data.expiresAt
            ? Math.floor((data.expiresAt.getTime() - Date.now()) / 1000)
            : 3600, // 1 hora padrão
        },
        price: {
          original: (data.amount / 100).toFixed(2), // Converte centavos para reais
        },
        key: process.env.PIX_KEY || '',
        solicitation: data.description || 'Pagamento',
      };

      const response = await httpClient.post('/v2/cob', pixData);
      const pixResponse = response.data;

      return {
        id: pixResponse.txid,
        status: this.mapPixStatusToPaymentStatus(pixResponse.status),
        amount: data.amount,
        currency: data.currency,
        method: PaymentMethod.PIX,
        qrCode: pixResponse.qrcode,
        pixCopyPaste: pixResponse.pixCopiaECola,
        expiresAt: data.expiresAt,
        createdAt: new Date(),
        metadata: data.metadata,
      };
    } catch (error) {
      Logger.error('PixPaymentProvider - Error creating payment', error);
      if (isAxiosError(error)) {
        handleAxiosError(error);
      }
      throw error;
    }
  }

  async createSubscription(
    _data: CreateSubscriptionRequest,
  ): Promise<SubscriptionResponse> {
    throw new Error('PIX provider does not support subscriptions directly');
  }

  async cancelSubscription(_subscriptionId: string): Promise<void> {
    throw new Error('PIX provider does not support subscriptions');
  }

  async getPaymentStatus(paymentId: string): Promise<PaymentStatusResponse> {
    const httpClient = await createHttpClient(this.baseURL);

    try {
      Logger.debug(
        `PixPaymentProvider - Getting payment status for ${paymentId}`,
      );
      const response = await httpClient.get(`/v2/cob/${paymentId}`);
      const pixData = response.data;

      return {
        id: pixData.txid,
        status: this.mapPixStatusToPaymentStatus(pixData.status),
        amount: parseFloat(pixData.valor.original) * 100,
        paidAt: pixData.pix?.[0]?.horario
          ? new Date(pixData.pix[0].horario)
          : undefined,
        updatedAt: new Date(),
      };
    } catch (error) {
      Logger.error('PixPaymentProvider - Error getting payment status', error);
      if (isAxiosError(error)) {
        handleAxiosError(error);
      }
      throw error;
    }
  }

  async processWebhook(
    payload: any,
    _signature?: string,
  ): Promise<WebhookEvent> {
    Logger.debug('PixPaymentProvider - Processing webhook');

    // Aqui você implementaria a validação da assinatura do webhook
    // dependendo do provedor PIX específico (PagSeguro, Mercado Pago, etc.)

    return {
      type: payload.evento || 'pix.received',
      data: payload,
      providerId: payload.txid,
      createdAt: new Date(),
    };
  }

  async createCustomer(data: CreateCustomerRequest): Promise<CustomerResponse> {
    // PIX geralmente não requer criação prévia de cliente
    // Mas mantemos a interface para compatibilidade
    Logger.debug('PixPaymentProvider - Customer data stored locally');

    return {
      id: `local_${Date.now()}`,
      providerId: 'pix',
      name: data.name,
      email: data.email,
      document: data.document,
      createdAt: new Date(),
    };
  }

  async refundPayment(
    _paymentId: string,
    _amount?: number,
  ): Promise<RefundResponse> {
    // PIX não suporta reembolso automático pela API
    // Reembolsos PIX são feitos manualmente via banco
    throw new Error('PIX refunds must be processed manually through your bank');
  }

  /**
   * Mapeia o status do PIX para o status padrão do gateway
   */
  private mapPixStatusToPaymentStatus(pixStatus: string): PaymentStatus {
    const statusMap: Record<string, PaymentStatus> = {
      ATIVA: PaymentStatus.PENDING,
      CONCLUIDA: PaymentStatus.PAID,
      REMOVIDA_PELO_USUARIO_RECEBEDOR: PaymentStatus.CANCELLED,
      REMOVIDA_PELO_PSP: PaymentStatus.CANCELLED,
    };

    return statusMap[pixStatus] || PaymentStatus.PENDING;
  }
}
