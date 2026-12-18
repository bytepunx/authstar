/**
 * NestJS integration for authstar's internal JWT:
 *
 * ```ts
 * @Module({ imports: [AuthstarModule.forRoot({ getKeyForRequest: () => jwksKeyProvider(url) })] })
 * class AppModule {}
 *
 * @Controller()
 * @UseGuards(AuthstarGuard)
 * class MeController {
 *   @Get('me') me(@AuthstarClaims() claims: InternalClaims) { return claims }
 * }
 * ```
 */
export {
  AuthstarGuard,
  AuthstarModule,
  AUTHSTAR_OPTIONS,
  type AuthstarNestOptions,
  type AuthstarRequest,
} from './guard.js'
export { AuthstarClaims } from './decorators.js'
export {
  staticKeyProvider,
  jwksKeyProvider,
  perTenantJwksKeyProvider,
  type PerTenantJwksKeyProviderOptions,
  AuthstarJwtError,
  isAuthstarJwtError,
  type AuthstarJwtErrorReason,
  type InternalClaims,
  type EnrichmentStatus,
  type JWTVerifyGetKey,
} from '@bytepunx/authstar-core'
