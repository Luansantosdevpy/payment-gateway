import { Request, Response } from 'express';
import {
  CustomerService,
  CreateCustomerDTO,
} from '../services/customerService';
import Logger from '../utils/logger/logger';
import { handleServiceError } from '../utils/handleServiceError';

export class CustomerController {
  private customerService: CustomerService;

  constructor(customerService: CustomerService) {
    this.customerService = customerService;
  }

  createCustomer = async (req: Request, res: Response) => {
    try {
      Logger.info('CustomerController - Creating customer');

      const customerData: CreateCustomerDTO = req.body;
      const customer = await this.customerService.createCustomer(customerData);

      res.status(201).json({
        success: true,
        data: customer,
      });
    } catch (error) {
      Logger.error('CustomerController - Error creating customer', error);
      handleServiceError(res, error);
    }
  };

  getCustomer = async (req: Request, res: Response) => {
    try {
      const { customerId } = req.params;
      Logger.info(`CustomerController - Getting customer: ${customerId}`);

      const customer = await this.customerService.getCustomerById(customerId);

      if (!customer) {
        return res.status(404).json({
          success: false,
          message: 'Customer not found',
        });
      }

      res.status(200).json({
        success: true,
        data: customer,
      });
    } catch (error) {
      Logger.error('CustomerController - Error getting customer', error);
      handleServiceError(res, error);
    }
  };

  listCustomers = async (req: Request, res: Response) => {
    try {
      Logger.info('CustomerController - Listing customers');

      const customers = await this.customerService.listCustomers();

      res.status(200).json({
        success: true,
        data: customers,
        count: customers.length,
      });
    } catch (error) {
      Logger.error('CustomerController - Error listing customers', error);
      handleServiceError(res, error);
    }
  };

  updateCustomer = async (req: Request, res: Response) => {
    try {
      const { customerId } = req.params;
      Logger.info(`CustomerController - Updating customer: ${customerId}`);

      const updateData: Partial<CreateCustomerDTO> = req.body;
      const customer = await this.customerService.updateCustomer(
        customerId,
        updateData,
      );

      res.status(200).json({
        success: true,
        data: customer,
      });
    } catch (error) {
      Logger.error('CustomerController - Error updating customer', error);
      handleServiceError(res, error);
    }
  };
}
