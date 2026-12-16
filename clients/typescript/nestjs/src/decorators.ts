import { createParamDecorator, type ExecutionContext } from '@nestjs/common'
import type { InternalClaims } from '@bytepunx/authstar-core'
import type { AuthstarRequest } from './guard.js'

/** The verified claims AuthstarGuard set on the request, or undefined when it set none. */
export const AuthstarClaims = createParamDecorator(
  (_data: unknown, context: ExecutionContext): InternalClaims | undefined =>
    context.switchToHttp().getRequest<AuthstarRequest>().authstar,
)
