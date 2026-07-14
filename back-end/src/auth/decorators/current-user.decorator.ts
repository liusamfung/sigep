import { createParamDecorator, ExecutionContext } from '@nestjs/common';

/** Extrae el usuario autenticado (payload del JWT) de la petición. */
export const CurrentUser = createParamDecorator(
  (data: string | undefined, ctx: ExecutionContext) => {
    const req = ctx.switchToHttp().getRequest();
    return data ? req.user?.[data] : req.user;
  },
);
