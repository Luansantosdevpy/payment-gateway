/**
 * Tipos de transação no sistema
 */
export enum TransactionType {
  PAYMENT = 'payment', // Pagamento único (venda)
  SUBSCRIPTION = 'subscription', // Pagamento de assinatura
  REFUND = 'refund', // Reembolso
  CHARGEBACK = 'chargeback', // Estorno
}
