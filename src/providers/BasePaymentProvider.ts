import { IPaymentProvider } from '../interfaces/payment/IPaymentProvider';
import { PaymentMethod } from '../enums/PaymentMethod';
import Logger from '../utils/logger/logger';

/**
 * Classe base abstrata para implementação de provedores de pagamento
 * Fornece estrutura comum e métodos auxiliares para todos os provedores
 */
export abstract class BasePaymentProvider implements IPaymentProvider {
  abstract readonly name: string;
  abstract readonly supportedMethods: PaymentMethod[];

  protected config: Record<string, any>;

  constructor(config: Record<string, any> = {}) {
    this.config = config;
    this.validateConfig();
  }

  /**
   * Valida se as configurações necessárias estão presentes
   */
  protected validateConfig(): void {
    Logger.debug(`${this.name} - Validating configuration`);
  }

  /**
   * Verifica se o método de pagamento é suportado por este provedor
   */
  protected isMethodSupported(method: PaymentMethod): boolean {
    return this.supportedMethods.includes(method);
  }

  /**
   * Loga e lança erro se o método não for suportado
   */
  protected validatePaymentMethod(method: PaymentMethod): void {
    if (!this.isMethodSupported(method)) {
      const error = `Payment method ${method} is not supported by ${this.name}`;
      Logger.error(error);
      throw new Error(error);
    }
  }

  abstract createPayment(data: any): Promise<any>;
  abstract createSubscription(data: any): Promise<any>;
  abstract cancelSubscription(subscriptionId: string): Promise<void>;
  abstract getPaymentStatus(paymentId: string): Promise<any>;
  abstract processWebhook(payload: any, signature?: string): Promise<any>;
  abstract createCustomer(data: any): Promise<any>;
  abstract refundPayment(paymentId: string, amount?: number): Promise<any>;
}
