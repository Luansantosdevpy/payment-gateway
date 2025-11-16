import express from 'express';
import errorMiddleware from '../middlewares/errorMiddleware';
import routes from '../routes/routes';

export default async function configureRoutes(
  app: express.Application,
): Promise<void> {
  // Monta as rotas com prefixo /api
  app.use('/api', await routes());

  // Middleware de erro
  app.use(errorMiddleware);
}
