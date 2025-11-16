import { Router } from 'express';
import v1 from './v1/v1';
import v2 from './v2/v2';

export default async (): Promise<Router> => {
  const router = Router();

  // API v1 - Legado (mantida para compatibilidade)
  router.use('/v1', await v1());

  // API v2 - Nova arquitetura
  router.use('/v2', await v2());

  return router;
};
