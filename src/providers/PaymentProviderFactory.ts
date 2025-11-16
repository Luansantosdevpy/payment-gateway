import { IPaymentProvider } from '../interfaces/payment/IPaymentProvider';
import { PixPaymentProvider } from './PixPaymentProvider';
import Logger from '../utils/logger/logger';

/**
 * Factory para criar instâncias de provedores de pagamento
 * Centraliza a criação e gerenciamento de provedores
 */
export class PaymentProviderFactory {
  private static providers: Map<string, IPaymentProvider> = new Map();

  /**
   * Registra um provedor de pagamento
   */
  static registerProvider(provider: IPaymentProvider): void {
    Logger.info(`Registering payment provider: ${provider.name}`);
    this.providers.set(provider.name, provider);
  }

  /**
   * Obtém um provedor de pagamento pelo nome
   */
  static getProvider(name: string): IPaymentProvider {
    const provider = this.providers.get(name);
    if (!provider) {
      throw new Error(`Payment provider '${name}' not found`);
    }
    return provider;
  }

  /**
   * Lista todos os provedores registrados
   */
  static listProviders(): string[] {
    return Array.from(this.providers.keys());
  }

  /**
   * Inicializa os provedores padrão
   */
  static initializeDefaultProviders(): void {
    Logger.info('Initializing default payment providers');

    // Registra o provedor PIX
    const pixProvider = new PixPaymentProvider();
    this.registerProvider(pixProvider);

    // Aqui você pode adicionar outros provedores
    // const stripeProvider = new StripePaymentProvider();
    // this.registerProvider(stripeProvider);

    Logger.info(`${this.providers.size} payment provider(s) initialized`);
  }
}
