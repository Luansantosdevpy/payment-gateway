import { Customer } from '../entities';
import Logger from '../utils/logger/logger';
import { PaymentProviderFactory } from '../providers/PaymentProviderFactory';

/**
 * Serviço para gerenciamento de clientes
 */
export class CustomerService {
  private customers: Map<string, Customer> = new Map();

  /**
   * Cria um novo cliente
   */
  async createCustomer(data: CreateCustomerDTO): Promise<Customer> {
    Logger.info(`CustomerService - Creating customer: ${data.email}`);

    const customerId = `cus_${Date.now()}_${Math.random()
      .toString(36)
      .substr(2, 9)}`;

    const customer: Customer = {
      id: customerId,
      name: data.name,
      email: data.email,
      document: data.document,
      phone: data.phone,
      address: data.address,
      metadata: data.metadata,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    this.customers.set(customerId, customer);

    // Cria o cliente nos provedores de pagamento se necessário
    if (data.providers && data.providers.length > 0) {
      for (const providerName of data.providers) {
        try {
          const provider = PaymentProviderFactory.getProvider(providerName);
          const providerCustomer = await provider.createCustomer({
            name: data.name,
            email: data.email,
            document: data.document,
            phone: data.phone,
            address: data.address,
            metadata: { localCustomerId: customerId, ...data.metadata },
          });

          Logger.info(
            `Customer created in provider ${providerName}: ${providerCustomer.id}`,
          );

          // Armazena o ID do provedor no metadata
          if (!customer.metadata) customer.metadata = {};
          customer.metadata[`${providerName}Id`] = providerCustomer.providerId;
        } catch (error) {
          Logger.error(
            `Error creating customer in provider ${providerName}`,
            error,
          );
        }
      }
    }

    Logger.info(`Customer created successfully: ${customerId}`);
    return customer;
  }

  /**
   * Busca um cliente por ID
   */
  async getCustomerById(customerId: string): Promise<Customer | null> {
    const customer = this.customers.get(customerId);
    return customer || null;
  }

  /**
   * Busca um cliente por email
   */
  async getCustomerByEmail(email: string): Promise<Customer | null> {
    for (const customer of this.customers.values()) {
      if (customer.email === email) {
        return customer;
      }
    }
    return null;
  }

  /**
   * Atualiza dados de um cliente
   */
  async updateCustomer(
    customerId: string,
    data: Partial<CreateCustomerDTO>,
  ): Promise<Customer> {
    const customer = this.customers.get(customerId);
    if (!customer) {
      throw new Error(`Customer ${customerId} not found`);
    }

    const updatedCustomer: Customer = {
      ...customer,
      ...data,
      id: customer.id,
      updatedAt: new Date(),
    };

    this.customers.set(customerId, updatedCustomer);
    Logger.info(`Customer updated successfully: ${customerId}`);

    return updatedCustomer;
  }

  /**
   * Lista todos os clientes
   */
  async listCustomers(): Promise<Customer[]> {
    return Array.from(this.customers.values());
  }
}

export interface CreateCustomerDTO {
  name: string;
  email: string;
  document: string;
  phone?: string;
  address?: {
    street: string;
    number: string;
    complement?: string;
    neighborhood: string;
    city: string;
    state: string;
    zipCode: string;
  };
  metadata?: Record<string, any>;
  providers?: string[]; // Lista de provedores onde criar o cliente
}
