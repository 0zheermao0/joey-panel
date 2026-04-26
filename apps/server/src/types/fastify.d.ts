import 'fastify';

declare module 'fastify' {
  interface FastifyRequest {
    auth?: {
      user: { username: string; id: string };
      csrfToken: string;
      sessionId: string;
      tokenHash: string;
    };
  }
}
