import { Plan, Subscription } from '../entities';
import { SubscriptionStatus } from '../enums/SubscriptionStatus';
import Logger from '../utils/logger/logger';

/**
 * Serviço para gerenciamento de planos e assinaturas
 */
export class SubscriptionService {
  private plans: Map<string, Plan> = new Map();
  private subscriptions: Map<string, Subscription> = new Map();

  /**
   * Cria um novo plano
   */
  async createPlan(data: CreatePlanDTO): Promise<Plan> {
    Logger.info(`SubscriptionService - Creating plan: ${data.name}`);

    const planId = `plan_${Date.now()}_${Math.random()
      .toString(36)
      .substr(2, 9)}`;

    const plan: Plan = {
      id: planId,
      name: data.name,
      description: data.description,
      amount: data.amount,
      currency: data.currency || 'BRL',
      interval: data.interval,
      intervalCount: data.intervalCount,
      trialPeriodDays: data.trialPeriodDays,
      metadata: data.metadata,
      active: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    this.plans.set(planId, plan);
    Logger.info(`Plan created successfully: ${planId}`);

    return plan;
  }

  /**
   * Busca um plano por ID
   */
  async getPlanById(planId: string): Promise<Plan | null> {
    const plan = this.plans.get(planId);
    return plan || null;
  }

  /**
   * Lista todos os planos ativos
   */
  async listActivePlans(): Promise<Plan[]> {
    return Array.from(this.plans.values()).filter((p) => p.active);
  }

  /**
   * Desativa um plano
   */
  async deactivatePlan(planId: string): Promise<Plan> {
    const plan = this.plans.get(planId);
    if (!plan) {
      throw new Error(`Plan ${planId} not found`);
    }

    plan.active = false;
    plan.updatedAt = new Date();
    this.plans.set(planId, plan);

    Logger.info(`Plan deactivated: ${planId}`);
    return plan;
  }

  /**
   * Cria uma nova assinatura
   */
  async createSubscription(data: CreateSubscriptionDTO): Promise<Subscription> {
    Logger.info(
      `SubscriptionService - Creating subscription for customer ${data.customerId}`,
    );

    const plan = await this.getPlanById(data.planId);
    if (!plan) {
      throw new Error(`Plan ${data.planId} not found`);
    }

    if (!plan.active) {
      throw new Error(`Plan ${data.planId} is not active`);
    }

    const subscriptionId = `sub_${Date.now()}_${Math.random()
      .toString(36)
      .substr(2, 9)}`;
    const now = new Date();

    // Calcula as datas do período
    const currentPeriodStart = data.startDate || now;
    const currentPeriodEnd = this.calculatePeriodEnd(
      currentPeriodStart,
      plan.interval,
      plan.intervalCount,
    );

    // Calcula trial se aplicável
    let trialStart: Date | undefined;
    let trialEnd: Date | undefined;
    if (plan.trialPeriodDays && plan.trialPeriodDays > 0) {
      trialStart = currentPeriodStart;
      trialEnd = new Date(currentPeriodStart);
      trialEnd.setDate(trialEnd.getDate() + plan.trialPeriodDays);
    }

    const subscription: Subscription = {
      id: subscriptionId,
      customerId: data.customerId,
      planId: data.planId,
      status: trialStart
        ? SubscriptionStatus.TRIALING
        : SubscriptionStatus.ACTIVE,
      provider: data.provider,
      providerId: data.providerId,
      method: data.method,
      currentPeriodStart,
      currentPeriodEnd,
      trialStart,
      trialEnd,
      metadata: data.metadata,
      createdAt: now,
      updatedAt: now,
    };

    this.subscriptions.set(subscriptionId, subscription);
    Logger.info(`Subscription created successfully: ${subscriptionId}`);

    return subscription;
  }

  /**
   * Busca uma assinatura por ID
   */
  async getSubscriptionById(
    subscriptionId: string,
  ): Promise<Subscription | null> {
    const subscription = this.subscriptions.get(subscriptionId);
    return subscription || null;
  }

  /**
   * Busca assinaturas de um cliente
   */
  async getSubscriptionsByCustomer(
    customerId: string,
  ): Promise<Subscription[]> {
    const subscriptions: Subscription[] = [];
    for (const subscription of this.subscriptions.values()) {
      if (subscription.customerId === customerId) {
        subscriptions.push(subscription);
      }
    }
    return subscriptions.sort(
      (a, b) => b.createdAt.getTime() - a.createdAt.getTime(),
    );
  }

  /**
   * Cancela uma assinatura
   */
  async cancelSubscription(
    subscriptionId: string,
    immediately = false,
  ): Promise<Subscription> {
    const subscription = this.subscriptions.get(subscriptionId);
    if (!subscription) {
      throw new Error(`Subscription ${subscriptionId} not found`);
    }

    const now = new Date();
    const updatedSubscription: Subscription = {
      ...subscription,
      status: SubscriptionStatus.CANCELLED,
      canceledAt: now,
      cancelAt: immediately ? now : subscription.currentPeriodEnd,
      updatedAt: now,
    };

    this.subscriptions.set(subscriptionId, updatedSubscription);
    Logger.info(`Subscription cancelled: ${subscriptionId}`);

    return updatedSubscription;
  }

  /**
   * Atualiza o período da assinatura
   */
  async renewSubscription(subscriptionId: string): Promise<Subscription> {
    const subscription = this.subscriptions.get(subscriptionId);
    if (!subscription) {
      throw new Error(`Subscription ${subscriptionId} not found`);
    }

    const plan = await this.getPlanById(subscription.planId);
    if (!plan) {
      throw new Error(`Plan ${subscription.planId} not found`);
    }

    const newPeriodStart = subscription.currentPeriodEnd;
    const newPeriodEnd = this.calculatePeriodEnd(
      newPeriodStart,
      plan.interval,
      plan.intervalCount,
    );

    const updatedSubscription: Subscription = {
      ...subscription,
      currentPeriodStart: newPeriodStart,
      currentPeriodEnd: newPeriodEnd,
      status: SubscriptionStatus.ACTIVE,
      updatedAt: new Date(),
    };

    this.subscriptions.set(subscriptionId, updatedSubscription);
    Logger.info(`Subscription renewed: ${subscriptionId}`);

    return updatedSubscription;
  }

  /**
   * Calcula a data final de um período
   */
  private calculatePeriodEnd(
    startDate: Date,
    interval: 'day' | 'week' | 'month' | 'year',
    intervalCount: number,
  ): Date {
    const endDate = new Date(startDate);

    switch (interval) {
      case 'day':
        endDate.setDate(endDate.getDate() + intervalCount);
        break;
      case 'week':
        endDate.setDate(endDate.getDate() + intervalCount * 7);
        break;
      case 'month':
        endDate.setMonth(endDate.getMonth() + intervalCount);
        break;
      case 'year':
        endDate.setFullYear(endDate.getFullYear() + intervalCount);
        break;
    }

    return endDate;
  }
}

export interface CreatePlanDTO {
  name: string;
  description?: string;
  amount: number;
  currency?: string;
  interval: 'day' | 'week' | 'month' | 'year';
  intervalCount: number;
  trialPeriodDays?: number;
  metadata?: Record<string, any>;
}

export interface CreateSubscriptionDTO {
  customerId: string;
  planId: string;
  provider: string;
  providerId?: string;
  method: any;
  startDate?: Date;
  metadata?: Record<string, any>;
}
