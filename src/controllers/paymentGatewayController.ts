import { Request, Response } from 'express';
import { PaymentOrchestrationService } from '../services/paymentOrchestrationService';
import { TransactionService } from '../services/transactionService';
import Logger from '../utils/logger/logger';
import { handleServiceError } from '../utils/handleServiceError';

export class PaymentGatewayController {
  private orchestrationService: PaymentOrchestrationService;
  private transactionService: TransactionService;

  constructor(
    orchestrationService: PaymentOrchestrationService,
    transactionService: TransactionService,
  ) {
    this.orchestrationService = orchestrationService;
    this.transactionService = transactionService;
  }

  createOneTimePayment = async (req: Request, res: Response) => {
    try {
      Logger.info('PaymentGatewayController - Creating one-time payment');

      const {
        customerId,
        provider,
        amount,
        currency,
        method,
        description,
        metadata,
        orderId,
        installments,
        callbackUrl,
        expiresAt,
      } = req.body;

      const transaction = await this.orchestrationService.processOneTimePayment(
        {
          customerId,
          provider,
          amount,
          currency,
          method,
          description,
          metadata,
          orderId,
          installments,
          callbackUrl,
          expiresAt: expiresAt ? new Date(expiresAt) : undefined,
        },
      );

      res.status(201).json({
        success: true,
        data: transaction,
      });
    } catch (error) {
      Logger.error(
        'PaymentGatewayController - Error creating one-time payment',
        error,
      );
      handleServiceError(res, error);
    }
  };

  createSubscriptionPayment = async (req: Request, res: Response) => {
    try {
      Logger.info('PaymentGatewayController - Creating subscription payment');

      const { customerId, planId, provider, method, startDate, metadata } =
        req.body;

      const result = await this.orchestrationService.processSubscriptionPayment(
        {
          customerId,
          planId,
          provider,
          method,
          startDate: startDate ? new Date(startDate) : undefined,
          metadata,
        },
      );

      res.status(201).json({
        success: true,
        data: result,
      });
    } catch (error) {
      Logger.error(
        'PaymentGatewayController - Error creating subscription payment',
        error,
      );
      handleServiceError(res, error);
    }
  };

  getPaymentStatus = async (req: Request, res: Response) => {
    try {
      const { transactionId } = req.params;
      Logger.info(
        `PaymentGatewayController - Getting payment status: ${transactionId}`,
      );

      const transaction = await this.orchestrationService.checkPaymentStatus(
        transactionId,
      );

      res.status(200).json({
        success: true,
        data: transaction,
      });
    } catch (error) {
      Logger.error(
        'PaymentGatewayController - Error getting payment status',
        error,
      );
      handleServiceError(res, error);
    }
  };

  listPayments = async (req: Request, res: Response) => {
    try {
      Logger.info('PaymentGatewayController - Listing payments');

      const { customerId, status, type, provider, startDate, endDate } =
        req.query;

      const transactions = await this.transactionService.listTransactions({
        customerId: customerId as string,
        status: status as any,
        type: type as any,
        provider: provider as string,
        startDate: startDate ? new Date(startDate as string) : undefined,
        endDate: endDate ? new Date(endDate as string) : undefined,
      });

      res.status(200).json({
        success: true,
        data: transactions,
        count: transactions.length,
      });
    } catch (error) {
      Logger.error('PaymentGatewayController - Error listing payments', error);
      handleServiceError(res, error);
    }
  };

  refundPayment = async (req: Request, res: Response) => {
    try {
      const { transactionId } = req.params;
      const { amount } = req.body;

      Logger.info(
        `PaymentGatewayController - Refunding payment: ${transactionId}`,
      );

      await this.orchestrationService.refundPayment(transactionId, amount);

      res.status(200).json({
        success: true,
        message: 'Payment refunded successfully',
      });
    } catch (error) {
      Logger.error('PaymentGatewayController - Error refunding payment', error);
      handleServiceError(res, error);
    }
  };

  cancelSubscription = async (req: Request, res: Response) => {
    try {
      const { subscriptionId } = req.params;
      const { immediately } = req.body;

      Logger.info(
        `PaymentGatewayController - Cancelling subscription: ${subscriptionId}`,
      );

      await this.orchestrationService.cancelSubscription(
        subscriptionId,
        immediately,
      );

      res.status(200).json({
        success: true,
        message: 'Subscription cancelled successfully',
      });
    } catch (error) {
      Logger.error(
        'PaymentGatewayController - Error cancelling subscription',
        error,
      );
      handleServiceError(res, error);
    }
  };
}
