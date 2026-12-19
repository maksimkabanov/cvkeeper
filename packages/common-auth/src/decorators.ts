import { createParamDecorator, ExecutionContext } from "@nestjs/common";

// The authenticated user that JwtStrategy.validate() put on the request, or one of its fields
export const CurrentUser = createParamDecorator(
  (data: string | undefined, ctx: ExecutionContext) => {
    const request = ctx.switchToHttp().getRequest();
    const user = request.user;
    return data ? user?.[data] : user;
  },
);

// Shortcut for the authenticated user's id
export const CurrentUserId = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): string => {
    const request = ctx.switchToHttp().getRequest();
    return request.user?.userId;
  },
);

/**
 * The signed-in user and the id their limits are counted under: the id of the
 * first account of their email, when that one was deleted before theirs was
 * made, so deleting an account does not start the limits anew.
 */
export type Account = { userId: string; limitsId: string };

export const CurrentAccount = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): Account => {
    const { userId, limitsId } = ctx.switchToHttp().getRequest().user ?? {};
    return { userId, limitsId };
  },
);
