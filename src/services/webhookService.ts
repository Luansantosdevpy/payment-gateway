import { PaymentProviderFactory } from '../providers/PaymentProviderFactory';
import { TransactionService } from './transactionService';
import { WebhookEvent } from '../interfaces/payment/IPaymentProvider';
import Logger from '../utils/logger/logger';

/**
 * Serviço para processar webhooks dos provedores de pagamento
 */
export class WebhookService {
  private transactionService: TransactionService;

  constructor(transactionService: TransactionService) {
    this.transactionService = transactionService;
  }

  /**
   * Processa um webhook recebido
   */
  async processWebhook(
    providerName: string,
    payload: any,
    signature?: string,
  ): Promise<WebhookProcessResult> {
    Logger.info(`WebhookService - Processing webhook from ${providerName}`);

    try {
      // Obtém o provedor
      const provider = PaymentProviderFactory.getProvider(providerName);

      // Processa o webhook usando o provedor específico
      const webhookEvent = await provider.processWebhook(payload, signature);

      // Atualiza transação baseado no evento
      await this.handleWebhookEvent(webhookEvent);

      Logger.info(`Webhook processed successfully: ${webhookEvent.type}`);

      return {
        success: true,
        event: webhookEvent,
      };
    } catch (error) {
      Logger.error(`Error processing webhook from ${providerName}`, error);
      throw error;
    }
  }

  /**
   * Trata o evento do webhook e atualiza dados locais
   */
  private async handleWebhookEvent(event: WebhookEvent): Promise<void> {
    Logger.debug(`Handling webhook event: ${event.type}`);

    // Busca a transação pelo ID do provedor
    const transaction =
      await this.transactionService.getTransactionByProviderId(
        event.providerId,
      );

    if (!transaction) {
      Logger.warn(`Transaction not found for provider ID: ${event.providerId}`);
      return;
    }

    // Mapeia tipos de eventos para ações
    switch (event.type.toLowerCase()) {
      case 'payment.approved':
      case 'payment.paid':
      case 'pix.received':
        await this.transactionService.updateTransactionStatus(
          transaction.id,
          'paid' as any,
          new Date(),
        );
        Logger.info(`Transaction ${transaction.id} marked as paid`);
        break;

      case 'payment.cancelled':
      case 'payment.failed':
        await this.transactionService.updateTransactionStatus(
          transaction.id,
          'cancelled' as any,
        );
        Logger.info(`Transaction ${transaction.id} marked as cancelled`);
        break;

      case 'payment.refunded':
        await this.transactionService.updateTransactionStatus(
          transaction.id,
          'refunded' as any,
        );
        Logger.info(`Transaction ${transaction.id} marked as refunded`);
        break;

      case 'payment.chargeback':
        await this.transactionService.updateTransactionStatus(
          transaction.id,
          'chargeback' as any,
        );
        Logger.info(`Transaction ${transaction.id} marked as chargeback`);
        break;

      default:
        Logger.debug(`Unhandled webhook event type: ${event.type}`);
    }
  }

  /**
   * Valida assinatura de um webhook (método auxiliar)
   */
  validateWebhookSignature(
    _providerName: string,
    _payload: any,
    _signature: string,
  ): boolean {
    try {
      // A validação real seria feita dentro do processWebhook do provider
      // Este método é auxiliar para validações adicionais se necessário
      return true;
    } catch (error) {
      Logger.error(`Error validating webhook signature`, error);
      return false;
    }
  }
}

export interface WebhookProcessResult {
  success: boolean;
  event: WebhookEvent;
  message?: string;
}
