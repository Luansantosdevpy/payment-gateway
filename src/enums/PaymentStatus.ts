/**
 * Status possíveis de um pagamento
 */
export enum PaymentStatus {
  PENDING = 'pending',
  PROCESSING = 'processing',
  APPROVED = 'approved',
  AUTHORIZED = 'authorized',
  PAID = 'paid',
  REFUNDED = 'refunded',
  CANCELLED = 'cancelled',
  FAILED = 'failed',
  EXPIRED = 'expired',
  CHARGEBACK = 'chargeback',
}
