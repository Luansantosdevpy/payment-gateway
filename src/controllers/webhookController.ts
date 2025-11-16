import { Request, Response } from 'express';
import { WebhookService } from '../services/webhookService';
import Logger from '../utils/logger/logger';
import { handleServiceError } from '../utils/handleServiceError';

export class WebhookController {
  private webhookService: WebhookService;

  constructor(webhookService: WebhookService) {
    this.webhookService = webhookService;
  }

  /**
   * POST /api/v2/webhooks/:provider
   * Recebe e processa webhooks de um provedor específico
   */
  handleWebhook = async (req: Request, res: Response) => {
    try {
      const { provider } = req.params;
      const signature = req.headers['x-signature'] as string;

      Logger.info(`WebhookController - Receiving webhook from ${provider}`);

      const result = await this.webhookService.processWebhook(
        provider,
        req.body,
        signature,
      );

      res.status(200).json({
        success: true,
        message: 'Webhook processed successfully',
        event: result.event.type,
      });
    } catch (error) {
      Logger.error('WebhookController - Error processing webhook', error);
      handleServiceError(res, error);
    }
  };
}
