import { Transaction } from '../entities';
import { PaymentStatus } from '../enums/PaymentStatus';
import { TransactionType } from '../enums/TransactionType';
import Logger from '../utils/logger/logger';

/**
 * Serviço para gerenciamento de transações
 */
export class TransactionService {
  private transactions: Map<string, Transaction> = new Map();

  /**
   * Cria uma nova transação
   */
  async createTransaction(transaction: Transaction): Promise<Transaction> {
    Logger.info(`TransactionService - Creating transaction: ${transaction.id}`);
    this.transactions.set(transaction.id, transaction);
    return transaction;
  }

  /**
   * Busca uma transação por ID
   */
  async getTransactionById(transactionId: string): Promise<Transaction | null> {
    const transaction = this.transactions.get(transactionId);
    return transaction || null;
  }

  /**
   * Busca transações por cliente
   */
  async getTransactionsByCustomer(customerId: string): Promise<Transaction[]> {
    const transactions: Transaction[] = [];
    for (const transaction of this.transactions.values()) {
      if (transaction.customerId === customerId) {
        transactions.push(transaction);
      }
    }
    return transactions.sort(
      (a, b) => b.createdAt.getTime() - a.createdAt.getTime(),
    );
  }

  /**
   * Busca transações por assinatura
   */
  async getTransactionsBySubscription(
    subscriptionId: string,
  ): Promise<Transaction[]> {
    const transactions: Transaction[] = [];
    for (const transaction of this.transactions.values()) {
      if (transaction.subscriptionId === subscriptionId) {
        transactions.push(transaction);
      }
    }
    return transactions.sort(
      (a, b) => b.createdAt.getTime() - a.createdAt.getTime(),
    );
  }

  /**
   * Atualiza o status de uma transação
   */
  async updateTransactionStatus(
    transactionId: string,
    status: PaymentStatus,
    paidAt?: Date,
  ): Promise<Transaction> {
    const transaction = this.transactions.get(transactionId);
    if (!transaction) {
      throw new Error(`Transaction ${transactionId} not found`);
    }

    const updatedTransaction: Transaction = {
      ...transaction,
      status,
      paidAt: paidAt || transaction.paidAt,
      updatedAt: new Date(),
    };

    this.transactions.set(transactionId, updatedTransaction);
    Logger.info(`Transaction ${transactionId} updated to status: ${status}`);

    return updatedTransaction;
  }

  /**
   * Lista transações com filtros
   */
  async listTransactions(filters?: TransactionFilters): Promise<Transaction[]> {
    let transactions = Array.from(this.transactions.values());

    if (filters) {
      if (filters.customerId) {
        transactions = transactions.filter(
          (t) => t.customerId === filters.customerId,
        );
      }
      if (filters.status) {
        transactions = transactions.filter((t) => t.status === filters.status);
      }
      if (filters.type) {
        transactions = transactions.filter((t) => t.type === filters.type);
      }
      if (filters.provider) {
        transactions = transactions.filter(
          (t) => t.provider === filters.provider,
        );
      }
      if (filters.startDate) {
        transactions = transactions.filter(
          (t) => t.createdAt >= filters.startDate!,
        );
      }
      if (filters.endDate) {
        transactions = transactions.filter(
          (t) => t.createdAt <= filters.endDate!,
        );
      }
    }

    return transactions.sort(
      (a, b) => b.createdAt.getTime() - a.createdAt.getTime(),
    );
  }

  /**
   * Busca transação por ID do provedor
   */
  async getTransactionByProviderId(
    providerId: string,
  ): Promise<Transaction | null> {
    for (const transaction of this.transactions.values()) {
      if (transaction.providerId === providerId) {
        return transaction;
      }
    }
    return null;
  }
}

export interface TransactionFilters {
  customerId?: string;
  status?: PaymentStatus;
  type?: TransactionType;
  provider?: string;
  startDate?: Date;
  endDate?: Date;
}
