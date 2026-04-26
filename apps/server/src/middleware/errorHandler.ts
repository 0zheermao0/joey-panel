import type { FastifyInstance } from 'fastify';
import { ZodError } from 'zod';
import { AppError } from '../utils/errors.js';

export function registerErrorHandler(app: FastifyInstance) {
  app.setErrorHandler((error, _request, reply) => {
    if (error instanceof ZodError) {
      reply.status(400).send({ ok: false, code: 'VALIDATION_ERROR', message: error.issues[0]?.message ?? '参数错误' });
      return;
    }

    if (error instanceof AppError) {
      reply.status(error.statusCode).send({ ok: false, code: error.code, message: error.message });
      return;
    }

    app.log.error(error);
    reply.status(500).send({ ok: false, code: 'INTERNAL_ERROR', message: '服务器内部错误' });
  });
}
