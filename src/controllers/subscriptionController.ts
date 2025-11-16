import { Request, Response } from 'express';
import {
  SubscriptionService,
  CreatePlanDTO,
} from '../services/subscriptionService';
import Logger from '../utils/logger/logger';
import { handleServiceError } from '../utils/handleServiceError';

export class SubscriptionController {
  private subscriptionService: SubscriptionService;

  constructor(subscriptionService: SubscriptionService) {
    this.subscriptionService = subscriptionService;
  }

  createPlan = async (req: Request, res: Response) => {
    try {
      Logger.info('SubscriptionController - Creating plan');

      const planData: CreatePlanDTO = req.body;
      const plan = await this.subscriptionService.createPlan(planData);

      res.status(201).json({
        success: true,
        data: plan,
      });
    } catch (error) {
      Logger.error('SubscriptionController - Error creating plan', error);
      handleServiceError(res, error);
    }
  };

  getPlan = async (req: Request, res: Response) => {
    try {
      const { planId } = req.params;
      Logger.info(`SubscriptionController - Getting plan: ${planId}`);

      const plan = await this.subscriptionService.getPlanById(planId);

      if (!plan) {
        return res.status(404).json({
          success: false,
          message: 'Plan not found',
        });
      }

      res.status(200).json({
        success: true,
        data: plan,
      });
    } catch (error) {
      Logger.error('SubscriptionController - Error getting plan', error);
      handleServiceError(res, error);
    }
  };

  listPlans = async (req: Request, res: Response) => {
    try {
      Logger.info('SubscriptionController - Listing plans');

      const plans = await this.subscriptionService.listActivePlans();

      res.status(200).json({
        success: true,
        data: plans,
        count: plans.length,
      });
    } catch (error) {
      Logger.error('SubscriptionController - Error listing plans', error);
      handleServiceError(res, error);
    }
  };

  deactivatePlan = async (req: Request, res: Response) => {
    try {
      const { planId } = req.params;
      Logger.info(`SubscriptionController - Deactivating plan: ${planId}`);

      await this.subscriptionService.deactivatePlan(planId);

      res.status(200).json({
        success: true,
        message: 'Plan deactivated successfully',
      });
    } catch (error) {
      Logger.error('SubscriptionController - Error deactivating plan', error);
      handleServiceError(res, error);
    }
  };

  getSubscription = async (req: Request, res: Response) => {
    try {
      const { subscriptionId } = req.params;
      Logger.info(
        `SubscriptionController - Getting subscription: ${subscriptionId}`,
      );

      const subscription = await this.subscriptionService.getSubscriptionById(
        subscriptionId,
      );

      if (!subscription) {
        return res.status(404).json({
          success: false,
          message: 'Subscription not found',
        });
      }

      res.status(200).json({
        success: true,
        data: subscription,
      });
    } catch (error) {
      Logger.error(
        'SubscriptionController - Error getting subscription',
        error,
      );
      handleServiceError(res, error);
    }
  };

  getCustomerSubscriptions = async (req: Request, res: Response) => {
    try {
      const { customerId } = req.params;
      Logger.info(
        `SubscriptionController - Getting subscriptions for customer: ${customerId}`,
      );

      const subscriptions =
        await this.subscriptionService.getSubscriptionsByCustomer(customerId);

      res.status(200).json({
        success: true,
        data: subscriptions,
        count: subscriptions.length,
      });
    } catch (error) {
      Logger.error(
        'SubscriptionController - Error getting customer subscriptions',
        error,
      );
      handleServiceError(res, error);
    }
  };
}
