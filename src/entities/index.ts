import { PaymentMethod } from '../enums/PaymentMethod';
import { PaymentStatus } from '../enums/PaymentStatus';
import { TransactionType } from '../enums/TransactionType';

export interface Customer {
  id: string;
  name: string;
  email: string;
  document: string;
  phone?: string;
  address?: Address;
  metadata?: Record<string, any>;
  createdAt: Date;
  updatedAt: Date;
}

export interface Address {
  street: string;
  number: string;
  complement?: string;
  neighborhood: string;
  city: string;
  state: string;
  zipCode: string;
}

export interface Transaction {
  id: string;
  customerId: string;
  amount: number;
  currency: string;
  status: PaymentStatus;
  type: TransactionType;
  method: PaymentMethod;
  provider: string;
  providerId?: string;
  description?: string;
  metadata?: Record<string, any>;
  subscriptionId?: string;
  paymentUrl?: string;
  qrCode?: string;
  pixCopyPaste?: string;
  boletoUrl?: string;
  expiresAt?: Date;
  paidAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

/**
 * Entidade que representa um plano de assinatura
 */
export interface Plan {
  id: string;
  name: string;
  description?: string;
  amount: number;
  currency: string;
  interval: 'day' | 'week' | 'month' | 'year';
  intervalCount: number; // Ex: 1 para mensal, 3 para trimestral
  trialPeriodDays?: number;
  metadata?: Record<string, any>;
  active: boolean;
  createdAt: Date;
  updatedAt: Date;
}

/**
 * Entidade que representa uma assinatura de cliente
 */
export interface Subscription {
  id: string;
  customerId: string;
  planId: string;
  status: string;
  provider: string;
  providerId?: string;
  method: PaymentMethod;
  currentPeriodStart: Date;
  currentPeriodEnd: Date;
  cancelAt?: Date;
  canceledAt?: Date;
  trialStart?: Date;
  trialEnd?: Date;
  metadata?: Record<string, any>;
  createdAt: Date;
  updatedAt: Date;
}
