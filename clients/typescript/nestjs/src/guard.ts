import {
  HttpException,
  HttpStatus,
  Inject,
  Injectable,
  Module,
  type CanActivate,
  type DynamicModule,
  type ExecutionContext,
} from '@nestjs/common'
import {
  verifyInternalJwt,
  extractBearerToken,
  AuthstarJwtError,
  type AuthstarJwtErrorReason,
  type InternalClaims,
  type JWTVerifyGetKey,
} from '@bytepunx/authstar-core'

/**
 * The request as AuthstarGuard reads it: the headers Express's and Fastify's requests both
 * carry, and the claims the guard sets once a token verifies.
 */
export interface AuthstarRequest {
  headers: Record<string, string | string[] | undefined>
  /**
   * The verified internal JWT's claims, set once auth succeeds. Undefined where
   * `required: false` and no valid token was presented: check for it rather than assume it
   * is set.
   */
  authstar?: InternalClaims
}

/** Options for AuthstarModule.forRoot, the same as the Fastify plugin's. */
export interface AuthstarNestOptions<TRequest = AuthstarRequest> {
  /**
   * Resolves which tenant's verification key(s) to use for a request: Express's request on
   * Nest's Express platform, Fastify's on its Fastify platform. A service at one tenant's
   * host returns the same `jwksKeyProvider`/`staticKeyProvider` result every time; a
   * service shared by every tenant returns the same `perTenantJwksKeyProvider(resolveDomain)`
   * instance, which picks the tenant from the token's own header (ADR 0089).
   */
  getKeyForRequest: (request: TRequest) => JWTVerifyGetKey | Promise<JWTVerifyGetKey>
  /**
   * true (default): a missing or refused token is answered 401 (503 when the keys cannot be
   * read). false: the request goes on with `request.authstar` left undefined.
   */
  required?: boolean
  /** Forwarded to verifyInternalJwt. Default 5s. */
  clockToleranceSeconds?: number
  /**
   * The tenant slug a request must carry, forwarded to verifyInternalJwt as
   * `expectedTenant`: a token for another tenant gets a 401 with reason `wrong-tenant`.
   * Left out, or answering undefined, any tenant's token whose key resolves is accepted.
   */
  expectedTenantForRequest?: (request: TRequest) => string | undefined | Promise<string | undefined>
}

/** The injection token AuthstarModule provides its options under. */
export const AUTHSTAR_OPTIONS = Symbol('AUTHSTAR_OPTIONS')

// What the guard needs of the platform's response to name the scheme on a 401: Express's
// Response and Fastify's FastifyReply both have header(name, value).
interface HeaderSettable {
  header(name: string, value: string): unknown
}

function reasonOf(err: unknown): AuthstarJwtErrorReason {
  return err instanceof AuthstarJwtError ? err.reason : 'malformed'
}

function authorizationOf(request: AuthstarRequest): string | undefined {
  const value = request.headers.authorization
  return Array.isArray(value) ? value[0] : value
}

/**
 * Guard that verifies the internal JWT and sets its claims on `request.authstar`; a refusal
 * is answered 401 with `WWW-Authenticate: Bearer`, or 503 when the keys cannot be read.
 */
@Injectable()
export class AuthstarGuard implements CanActivate {
  // @Inject names the token outright: the published build is bundled by esbuild, which
  // emits no decorator metadata for Nest to read the parameter's type from.
  constructor(@Inject(AUTHSTAR_OPTIONS) private readonly options: AuthstarNestOptions<any>) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const http = context.switchToHttp()
    const request = http.getRequest<AuthstarRequest>()
    const required = this.options.required ?? true
    try {
      const token = extractBearerToken(authorizationOf(request))
      const getKey = await this.options.getKeyForRequest(request)
      const expectedTenant = await this.options.expectedTenantForRequest?.(request)
      request.authstar = await verifyInternalJwt(token, getKey, {
        clockToleranceSeconds: this.options.clockToleranceSeconds,
        expectedTenant,
      })
      return true
    } catch (err) {
      if (!required) return true
      const reason = reasonOf(err)
      const body = { error: 'unauthorized', reason }
      // A 401 names the scheme it wants, as RFC 6750 asks and clients/conformance/README.md's
      // middleware answers say; a 503 (keys unreadable) is not a challenge.
      if (reason === 'key-resolution-failed') throw new HttpException(body, HttpStatus.SERVICE_UNAVAILABLE)
      http.getResponse<HeaderSettable>().header('WWW-Authenticate', 'Bearer')
      throw new HttpException(body, HttpStatus.UNAUTHORIZED)
    }
  }
}

/**
 * Provides AuthstarGuard and its options to the whole application: apply the guard with
 * `@UseGuards(AuthstarGuard)` on a controller or route, or to every route with
 * `{ provide: APP_GUARD, useExisting: AuthstarGuard }`.
 */
@Module({})
export class AuthstarModule {
  /** The module, global, with the options AuthstarGuard verifies by. */
  static forRoot<TRequest = AuthstarRequest>(options: AuthstarNestOptions<TRequest>): DynamicModule {
    return {
      module: AuthstarModule,
      global: true,
      providers: [{ provide: AUTHSTAR_OPTIONS, useValue: options }, AuthstarGuard],
      exports: [AUTHSTAR_OPTIONS, AuthstarGuard],
    }
  }
}
