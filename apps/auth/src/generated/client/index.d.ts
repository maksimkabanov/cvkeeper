
/**
 * Client
**/

import * as runtime from './runtime/client.js';
import $Types = runtime.Types // general types
import $Public = runtime.Types.Public
import $Utils = runtime.Types.Utils
import $Extensions = runtime.Types.Extensions
import $Result = runtime.Types.Result

export type PrismaPromise<T> = $Public.PrismaPromise<T>


/**
 * Model User
 * An account. A deleted one keeps only its row, marked with `deletedAt`: name,
 * email and password are cleared, so it can no longer be found or signed in
 * to, but its limits carry over to a new account of the same email (see
 * src/account).
 */
export type User = $Result.DefaultSelection<Prisma.$UserPayload>
/**
 * Model Company
 * A company that has, or had, accounts of employees. `api` keeps everything
 * else about companies; this tells whose accounts go when the owner deletes
 * theirs.
 */
export type Company = $Result.DefaultSelection<Prisma.$CompanyPayload>
/**
 * Model CompanyInvitation
 * A one-time link that makes an account of a company for an employee, or lets
 * a stopped one in again (see src/company/company-invitations.service.ts).
 * Deleted a day after `expiresAt`, whatever became of it: the limits count rows.
 */
export type CompanyInvitation = $Result.DefaultSelection<Prisma.$CompanyInvitationPayload>
/**
 * Model UnconfirmedAccounts
 * Accounts deleted because nobody confirmed their email, by the day they were
 * made: the admin sees how many sign-ups stop there (see src/admin/steps).
 * Only totals.
 */
export type UnconfirmedAccounts = $Result.DefaultSelection<Prisma.$UnconfirmedAccountsPayload>
/**
 * Model RefreshToken
 * 
 */
export type RefreshToken = $Result.DefaultSelection<Prisma.$RefreshTokenPayload>
/**
 * Model EmailCode
 * One-time 6-digit code sent by email. Only the latest unconsumed code of a
 * user and purpose is valid.
 */
export type EmailCode = $Result.DefaultSelection<Prisma.$EmailCodePayload>
/**
 * Model AccountDeletion
 * A deleted account whose data in the other services is still to be deleted.
 * Written in the transaction that deletes the user, removed once the api has
 * confirmed (see src/account).
 */
export type AccountDeletion = $Result.DefaultSelection<Prisma.$AccountDeletionPayload>
/**
 * Model AccountPlan
 * A plan an account has besides Free. Of several the best counts, so one that
 * ends sooner leaves the other in place (see src/plans/account-plans.service.ts).
 * Plans of a company stand under the `limitsId` of its owner, beside those the
 * owner had alone, which count for nothing there.
 */
export type AccountPlan = $Result.DefaultSelection<Prisma.$AccountPlanPayload>
/**
 * Model AccountPlansOrder
 * What the api has to be told of the plans of an account. Written with every
 * change of them, repeated until the api confirms.
 */
export type AccountPlansOrder = $Result.DefaultSelection<Prisma.$AccountPlansOrderPayload>
/**
 * Model PlanInvitation
 * A link that gives a plan for a time to whoever accepts it, made by an admin
 * (see src/plans/plan-invitations.service.ts).
 */
export type PlanInvitation = $Result.DefaultSelection<Prisma.$PlanInvitationPayload>
/**
 * Model PlanInvitationUse
 * Who accepted an invitation, by `limitsIdOf` the user: a new account of the
 * same email cannot accept it again. Kept when the account is deleted.
 */
export type PlanInvitationUse = $Result.DefaultSelection<Prisma.$PlanInvitationUsePayload>
/**
 * Model PlanRequest
 * Someone wants a paid plan and waits for an email about it (see src/plans).
 */
export type PlanRequest = $Result.DefaultSelection<Prisma.$PlanRequestPayload>
/**
 * Model BusinessRequest
 * A company asks for a plan on the site, without an account
 * (see src/business-requests).
 */
export type BusinessRequest = $Result.DefaultSelection<Prisma.$BusinessRequestPayload>
/**
 * Model Feedback
 * What a user wrote to us from the workplace (see src/feedback).
 */
export type Feedback = $Result.DefaultSelection<Prisma.$FeedbackPayload>

/**
 * Enums
 */
export namespace $Enums {
  export const Role: {
  USER: 'USER',
  ADMIN: 'ADMIN'
};

export type Role = (typeof Role)[keyof typeof Role]


export const Feature: {
  PROFILE_JSON: 'PROFILE_JSON'
};

export type Feature = (typeof Feature)[keyof typeof Feature]


export const PlanCode: {
  PLUS: 'PLUS',
  AI: 'AI',
  COMPANY_25: 'COMPANY_25',
  COMPANY_100: 'COMPANY_100',
  COMPANY_300: 'COMPANY_300'
};

export type PlanCode = (typeof PlanCode)[keyof typeof PlanCode]


export const DurationUnit: {
  DAY: 'DAY',
  MONTH: 'MONTH'
};

export type DurationUnit = (typeof DurationUnit)[keyof typeof DurationUnit]


export const PlanRequestSource: {
  PROFILES: 'PROFILES',
  PARSES: 'PARSES',
  PRINTS: 'PRINTS',
  ACCOUNT: 'ACCOUNT',
  EMPLOYEES: 'EMPLOYEES',
  MANAGERS: 'MANAGERS'
};

export type PlanRequestSource = (typeof PlanRequestSource)[keyof typeof PlanRequestSource]


export const BusinessTask: {
  ONE_STYLE: 'ONE_STYLE',
  CLIENT_OFFERS: 'CLIENT_OFFERS',
  TAILORING: 'TAILORING',
  RECRUITING: 'RECRUITING',
  OTHER: 'OTHER'
};

export type BusinessTask = (typeof BusinessTask)[keyof typeof BusinessTask]


export const FeedbackType: {
  SUGGESTION: 'SUGGESTION',
  BUG: 'BUG',
  OTHER: 'OTHER'
};

export type FeedbackType = (typeof FeedbackType)[keyof typeof FeedbackType]

}

export type Role = $Enums.Role

export const Role: typeof $Enums.Role

export type Feature = $Enums.Feature

export const Feature: typeof $Enums.Feature

export type PlanCode = $Enums.PlanCode

export const PlanCode: typeof $Enums.PlanCode

export type DurationUnit = $Enums.DurationUnit

export const DurationUnit: typeof $Enums.DurationUnit

export type PlanRequestSource = $Enums.PlanRequestSource

export const PlanRequestSource: typeof $Enums.PlanRequestSource

export type BusinessTask = $Enums.BusinessTask

export const BusinessTask: typeof $Enums.BusinessTask

export type FeedbackType = $Enums.FeedbackType

export const FeedbackType: typeof $Enums.FeedbackType

/**
 * ##  Prisma Client ʲˢ
 *
 * Type-safe database client for TypeScript & Node.js
 * @example
 * ```
 * const prisma = new PrismaClient({
 *   adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL })
 * })
 * // Fetch zero or more Users
 * const users = await prisma.user.findMany()
 * ```
 *
 *
 * Read more in our [docs](https://pris.ly/d/client).
 */
export class PrismaClient<
  ClientOptions extends Prisma.PrismaClientOptions = Prisma.PrismaClientOptions,
  const U = 'log' extends keyof ClientOptions ? ClientOptions['log'] extends Array<Prisma.LogLevel | Prisma.LogDefinition> ? Prisma.GetEvents<ClientOptions['log']> : never : never,
  ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs
> {
  [K: symbol]: { types: Prisma.TypeMap<ExtArgs>['other'] }

    /**
   * ##  Prisma Client ʲˢ
   *
   * Type-safe database client for TypeScript & Node.js
   * @example
   * ```
   * const prisma = new PrismaClient({
   *   adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL })
   * })
   * // Fetch zero or more Users
   * const users = await prisma.user.findMany()
   * ```
   *
   *
   * Read more in our [docs](https://pris.ly/d/client).
   */

  constructor(optionsArg ?: Prisma.PrismaClientConstructorArgs<ClientOptions>);
  $on<V extends U>(eventType: V, callback: (event: V extends 'query' ? Prisma.QueryEvent : Prisma.LogEvent) => void): PrismaClient;

  /**
   * Connect with the database
   */
  $connect(): $Utils.JsPromise<void>;

  /**
   * Disconnect from the database
   */
  $disconnect(): $Utils.JsPromise<void>;

/**
   * Executes a prepared raw query and returns the number of affected rows.
   * @example
   * ```
   * const result = await prisma.$executeRaw`UPDATE User SET cool = ${true} WHERE email = ${'user@email.com'};`
   * ```
   *
   * Read more in our [docs](https://pris.ly/d/raw-queries).
   */
  $executeRaw<T = unknown>(query: TemplateStringsArray | Prisma.Sql, ...values: any[]): Prisma.PrismaPromise<number>;

  /**
   * Executes a raw query and returns the number of affected rows.
   * Susceptible to SQL injections, see documentation.
   * @example
   * ```
   * const result = await prisma.$executeRawUnsafe('UPDATE User SET cool = $1 WHERE email = $2 ;', true, 'user@email.com')
   * ```
   *
   * Read more in our [docs](https://pris.ly/d/raw-queries).
   */
  $executeRawUnsafe<T = unknown>(query: string, ...values: any[]): Prisma.PrismaPromise<number>;

  /**
   * Performs a prepared raw query and returns the `SELECT` data.
   * @example
   * ```
   * const result = await prisma.$queryRaw`SELECT * FROM User WHERE id = ${1} OR email = ${'user@email.com'};`
   * ```
   *
   * Read more in our [docs](https://pris.ly/d/raw-queries).
   */
  $queryRaw<T = unknown>(query: TemplateStringsArray | Prisma.Sql, ...values: any[]): Prisma.PrismaPromise<T>;

  /**
   * Performs a raw query and returns the `SELECT` data.
   * Susceptible to SQL injections, see documentation.
   * @example
   * ```
   * const result = await prisma.$queryRawUnsafe('SELECT * FROM User WHERE id = $1 OR email = $2;', 1, 'user@email.com')
   * ```
   *
   * Read more in our [docs](https://pris.ly/d/raw-queries).
   */
  $queryRawUnsafe<T = unknown>(query: string, ...values: any[]): Prisma.PrismaPromise<T>;


  /**
   * Allows the running of a sequence of read/write operations that are guaranteed to either succeed or fail as a whole.
   * @example
   * ```
   * const [george, bob, alice] = await prisma.$transaction([
   *   prisma.user.create({ data: { name: 'George' } }),
   *   prisma.user.create({ data: { name: 'Bob' } }),
   *   prisma.user.create({ data: { name: 'Alice' } }),
   * ])
   * ```
   * 
   * Read more in our [docs](https://www.prisma.io/docs/orm/prisma-client/queries/transactions).
   */
  $transaction<P extends Prisma.PrismaPromise<any>[]>(arg: [...P], options?: { maxWait?: number, timeout?: number, isolationLevel?: Prisma.TransactionIsolationLevel }): $Utils.JsPromise<runtime.Types.Utils.UnwrapTuple<P>>

  $transaction<R>(fn: (prisma: Omit<PrismaClient, runtime.ITXClientDenyList>) => $Utils.JsPromise<R>, options?: { maxWait?: number, timeout?: number, isolationLevel?: Prisma.TransactionIsolationLevel }): $Utils.JsPromise<R>

  $extends: $Extensions.ExtendsHook<"extends", Prisma.TypeMapCb<ClientOptions>, ExtArgs, $Utils.Call<Prisma.TypeMapCb<ClientOptions>, {
    extArgs: ExtArgs
  }>>

      /**
   * `prisma.user`: Exposes CRUD operations for the **User** model.
    * Example usage:
    * ```ts
    * // Fetch zero or more Users
    * const users = await prisma.user.findMany()
    * ```
    */
  get user(): Prisma.UserDelegate<ExtArgs, ClientOptions>;

  /**
   * `prisma.company`: Exposes CRUD operations for the **Company** model.
    * Example usage:
    * ```ts
    * // Fetch zero or more Companies
    * const companies = await prisma.company.findMany()
    * ```
    */
  get company(): Prisma.CompanyDelegate<ExtArgs, ClientOptions>;

  /**
   * `prisma.companyInvitation`: Exposes CRUD operations for the **CompanyInvitation** model.
    * Example usage:
    * ```ts
    * // Fetch zero or more CompanyInvitations
    * const companyInvitations = await prisma.companyInvitation.findMany()
    * ```
    */
  get companyInvitation(): Prisma.CompanyInvitationDelegate<ExtArgs, ClientOptions>;

  /**
   * `prisma.unconfirmedAccounts`: Exposes CRUD operations for the **UnconfirmedAccounts** model.
    * Example usage:
    * ```ts
    * // Fetch zero or more UnconfirmedAccounts
    * const unconfirmedAccounts = await prisma.unconfirmedAccounts.findMany()
    * ```
    */
  get unconfirmedAccounts(): Prisma.UnconfirmedAccountsDelegate<ExtArgs, ClientOptions>;

  /**
   * `prisma.refreshToken`: Exposes CRUD operations for the **RefreshToken** model.
    * Example usage:
    * ```ts
    * // Fetch zero or more RefreshTokens
    * const refreshTokens = await prisma.refreshToken.findMany()
    * ```
    */
  get refreshToken(): Prisma.RefreshTokenDelegate<ExtArgs, ClientOptions>;

  /**
   * `prisma.emailCode`: Exposes CRUD operations for the **EmailCode** model.
    * Example usage:
    * ```ts
    * // Fetch zero or more EmailCodes
    * const emailCodes = await prisma.emailCode.findMany()
    * ```
    */
  get emailCode(): Prisma.EmailCodeDelegate<ExtArgs, ClientOptions>;

  /**
   * `prisma.accountDeletion`: Exposes CRUD operations for the **AccountDeletion** model.
    * Example usage:
    * ```ts
    * // Fetch zero or more AccountDeletions
    * const accountDeletions = await prisma.accountDeletion.findMany()
    * ```
    */
  get accountDeletion(): Prisma.AccountDeletionDelegate<ExtArgs, ClientOptions>;

  /**
   * `prisma.accountPlan`: Exposes CRUD operations for the **AccountPlan** model.
    * Example usage:
    * ```ts
    * // Fetch zero or more AccountPlans
    * const accountPlans = await prisma.accountPlan.findMany()
    * ```
    */
  get accountPlan(): Prisma.AccountPlanDelegate<ExtArgs, ClientOptions>;

  /**
   * `prisma.accountPlansOrder`: Exposes CRUD operations for the **AccountPlansOrder** model.
    * Example usage:
    * ```ts
    * // Fetch zero or more AccountPlansOrders
    * const accountPlansOrders = await prisma.accountPlansOrder.findMany()
    * ```
    */
  get accountPlansOrder(): Prisma.AccountPlansOrderDelegate<ExtArgs, ClientOptions>;

  /**
   * `prisma.planInvitation`: Exposes CRUD operations for the **PlanInvitation** model.
    * Example usage:
    * ```ts
    * // Fetch zero or more PlanInvitations
    * const planInvitations = await prisma.planInvitation.findMany()
    * ```
    */
  get planInvitation(): Prisma.PlanInvitationDelegate<ExtArgs, ClientOptions>;

  /**
   * `prisma.planInvitationUse`: Exposes CRUD operations for the **PlanInvitationUse** model.
    * Example usage:
    * ```ts
    * // Fetch zero or more PlanInvitationUses
    * const planInvitationUses = await prisma.planInvitationUse.findMany()
    * ```
    */
  get planInvitationUse(): Prisma.PlanInvitationUseDelegate<ExtArgs, ClientOptions>;

  /**
   * `prisma.planRequest`: Exposes CRUD operations for the **PlanRequest** model.
    * Example usage:
    * ```ts
    * // Fetch zero or more PlanRequests
    * const planRequests = await prisma.planRequest.findMany()
    * ```
    */
  get planRequest(): Prisma.PlanRequestDelegate<ExtArgs, ClientOptions>;

  /**
   * `prisma.businessRequest`: Exposes CRUD operations for the **BusinessRequest** model.
    * Example usage:
    * ```ts
    * // Fetch zero or more BusinessRequests
    * const businessRequests = await prisma.businessRequest.findMany()
    * ```
    */
  get businessRequest(): Prisma.BusinessRequestDelegate<ExtArgs, ClientOptions>;

  /**
   * `prisma.feedback`: Exposes CRUD operations for the **Feedback** model.
    * Example usage:
    * ```ts
    * // Fetch zero or more Feedbacks
    * const feedbacks = await prisma.feedback.findMany()
    * ```
    */
  get feedback(): Prisma.FeedbackDelegate<ExtArgs, ClientOptions>;
}

export namespace Prisma {
  export import DMMF = runtime.DMMF

  export type PrismaPromise<T> = $Public.PrismaPromise<T>

  /**
   * Validator
   */
  export import validator = runtime.Public.validator

  /**
   * Prisma Errors
   */
  export import PrismaClientKnownRequestError = runtime.PrismaClientKnownRequestError
  export import PrismaClientUnknownRequestError = runtime.PrismaClientUnknownRequestError
  export import PrismaClientRustPanicError = runtime.PrismaClientRustPanicError
  export import PrismaClientInitializationError = runtime.PrismaClientInitializationError
  export import PrismaClientValidationError = runtime.PrismaClientValidationError

  /**
   * Re-export of sql-template-tag
   */
  export import sql = runtime.sqltag
  export import empty = runtime.empty
  export import join = runtime.join
  export import raw = runtime.raw
  export import Sql = runtime.Sql



  /**
   * Decimal.js
   */
  export import Decimal = runtime.Decimal

  export type DecimalJsLike = runtime.DecimalJsLike

  /**
  * Extensions
  */
  export import Extension = $Extensions.UserArgs
  export import getExtensionContext = runtime.Extensions.getExtensionContext
  export import Args = $Public.Args
  export import Payload = $Public.Payload
  export import Result = $Public.Result
  export import Exact = $Public.Exact

  /**
   * Prisma Client JS version: 7.10.1
   * Query Engine version: d1b3f377ca835d73fd50954a5e22128b9ebdd6b8
   */
  export type PrismaVersion = {
    client: string
    engine: string
  }

  export const prismaVersion: PrismaVersion

  /**
   * Utility Types
   */


  export import Bytes = runtime.Bytes
  export import JsonObject = runtime.JsonObject
  export import JsonArray = runtime.JsonArray
  export import JsonValue = runtime.JsonValue
  export import InputJsonObject = runtime.InputJsonObject
  export import InputJsonArray = runtime.InputJsonArray
  export import InputJsonValue = runtime.InputJsonValue

  /**
   * Types of the values used to represent different kinds of `null` values when working with JSON fields.
   *
   * @see https://www.prisma.io/docs/concepts/components/prisma-client/working-with-fields/working-with-json-fields#filtering-on-a-json-field
   */
  namespace NullTypes {
    /**
    * Type of `Prisma.DbNull`.
    *
    * You cannot use other instances of this class. Please use the `Prisma.DbNull` value.
    *
    * @see https://www.prisma.io/docs/concepts/components/prisma-client/working-with-fields/working-with-json-fields#filtering-on-a-json-field
    */
    class DbNull {
      private DbNull: never
      private constructor()
    }

    /**
    * Type of `Prisma.JsonNull`.
    *
    * You cannot use other instances of this class. Please use the `Prisma.JsonNull` value.
    *
    * @see https://www.prisma.io/docs/concepts/components/prisma-client/working-with-fields/working-with-json-fields#filtering-on-a-json-field
    */
    class JsonNull {
      private JsonNull: never
      private constructor()
    }

    /**
    * Type of `Prisma.AnyNull`.
    *
    * You cannot use other instances of this class. Please use the `Prisma.AnyNull` value.
    *
    * @see https://www.prisma.io/docs/concepts/components/prisma-client/working-with-fields/working-with-json-fields#filtering-on-a-json-field
    */
    class AnyNull {
      private AnyNull: never
      private constructor()
    }
  }

  /**
   * Helper for filtering JSON entries that have `null` on the database (empty on the db)
   *
   * @see https://www.prisma.io/docs/concepts/components/prisma-client/working-with-fields/working-with-json-fields#filtering-on-a-json-field
   */
  export const DbNull: NullTypes.DbNull

  /**
   * Helper for filtering JSON entries that have JSON `null` values (not empty on the db)
   *
   * @see https://www.prisma.io/docs/concepts/components/prisma-client/working-with-fields/working-with-json-fields#filtering-on-a-json-field
   */
  export const JsonNull: NullTypes.JsonNull

  /**
   * Helper for filtering JSON entries that are `Prisma.DbNull` or `Prisma.JsonNull`
   *
   * @see https://www.prisma.io/docs/concepts/components/prisma-client/working-with-fields/working-with-json-fields#filtering-on-a-json-field
   */
  export const AnyNull: NullTypes.AnyNull

  type SelectAndInclude = {
    select: any
    include: any
  }

  type SelectAndOmit = {
    select: any
    omit: any
  }

  /**
   * Get the type of the value, that the Promise holds.
   */
  export type PromiseType<T extends PromiseLike<any>> = T extends PromiseLike<infer U> ? U : T;

  /**
   * Get the return type of a function which returns a Promise.
   */
  export type PromiseReturnType<T extends (...args: any) => $Utils.JsPromise<any>> = PromiseType<ReturnType<T>>

  /**
   * From T, pick a set of properties whose keys are in the union K
   */
  type Prisma__Pick<T, K extends keyof T> = {
      [P in K]: T[P];
  };


  export type Enumerable<T> = T | Array<T>;

  export type RequiredKeys<T> = {
    [K in keyof T]-?: {} extends Prisma__Pick<T, K> ? never : K
  }[keyof T]

  export type TruthyKeys<T> = keyof {
    [K in keyof T as T[K] extends false | undefined | null ? never : K]: K
  }

  export type TrueKeys<T> = TruthyKeys<Prisma__Pick<T, RequiredKeys<T>>>

  /**
   * Subset
   * @desc From `T` pick properties that exist in `U`. Simple version of Intersection
   */
  export type Subset<T, U> = {
    [key in keyof T]: key extends keyof U ? T[key] : never;
  };

  /**
   * Resolved type of the argument passed to the `PrismaClient` constructor.
   *
   * When called without a narrower options type (the common case), this resolves
   * to `PrismaClientOptions` directly, which produces a clear TypeScript error
   * message (`not assignable to parameter of type 'PrismaClientOptions'`) when
   * the argument is missing or incomplete. When the user supplies a narrower
   * options type (e.g. via a literal), it falls back to `Subset` to keep
   * filtering out unknown properties.
   */
  export type PrismaClientConstructorArgs<Options extends PrismaClientOptions> =
    [PrismaClientOptions] extends [Options] ? PrismaClientOptions : Subset<Options, PrismaClientOptions>;

  /**
   * SelectSubset
   * @desc From `T` pick properties that exist in `U`. Simple version of Intersection.
   * Additionally, it validates, if both select and include are present. If the case, it errors.
   */
  export type SelectSubset<T, U> = {
    [key in keyof T]: key extends keyof U ? T[key] : never
  } &
    (T extends SelectAndInclude
      ? 'Please either choose `select` or `include`.'
      : T extends SelectAndOmit
        ? 'Please either choose `select` or `omit`.'
        : {})

  /**
   * Subset + Intersection
   * @desc From `T` pick properties that exist in `U` and intersect `K`
   */
  export type SubsetIntersection<T, U, K> = {
    [key in keyof T]: key extends keyof U ? T[key] : never
  } &
    K

  type Without<T, U> = { [P in Exclude<keyof T, keyof U>]?: never };

  /**
   * XOR is needed to have a real mutually exclusive union type
   * https://stackoverflow.com/questions/42123407/does-typescript-support-mutually-exclusive-types
   */
  type XOR<T, U> =
    T extends object ?
    U extends object ?
      ((Without<T, U> & U) | (Without<U, T> & T)) & object
    : U : T


  /**
   * Is T a Record?
   */
  type IsObject<T extends any> = T extends Array<any>
  ? False
  : T extends Date
  ? False
  : T extends Uint8Array
  ? False
  : T extends BigInt
  ? False
  : T extends object
  ? True
  : False


  /**
   * If it's T[], return T
   */
  export type UnEnumerate<T extends unknown> = T extends Array<infer U> ? U : T

  /**
   * From ts-toolbelt
   */

  type __Either<O extends object, K extends Key> = Omit<O, K> &
    {
      // Merge all but K
      [P in K]: Prisma__Pick<O, P & keyof O> // With K possibilities
    }[K]

  type EitherStrict<O extends object, K extends Key> = Strict<__Either<O, K>>

  type EitherLoose<O extends object, K extends Key> = ComputeRaw<__Either<O, K>>

  type _Either<
    O extends object,
    K extends Key,
    strict extends Boolean
  > = {
    1: EitherStrict<O, K>
    0: EitherLoose<O, K>
  }[strict]

  type Either<
    O extends object,
    K extends Key,
    strict extends Boolean = 1
  > = O extends unknown ? _Either<O, K, strict> : never

  export type Union = any

  type PatchUndefined<O extends object, O1 extends object> = {
    [K in keyof O]: O[K] extends undefined ? At<O1, K> : O[K]
  } & {}

  /** Helper Types for "Merge" **/
  export type IntersectOf<U extends Union> = (
    U extends unknown ? (k: U) => void : never
  ) extends (k: infer I) => void
    ? I
    : never

  export type Overwrite<O extends object, O1 extends object> = {
      [K in keyof O]: K extends keyof O1 ? O1[K] : O[K];
  } & {};

  type _Merge<U extends object> = IntersectOf<Overwrite<U, {
      [K in keyof U]-?: At<U, K>;
  }>>;

  type Key = string | number | symbol;
  type AtBasic<O extends object, K extends Key> = K extends keyof O ? O[K] : never;
  type AtStrict<O extends object, K extends Key> = O[K & keyof O];
  type AtLoose<O extends object, K extends Key> = O extends unknown ? AtStrict<O, K> : never;
  export type At<O extends object, K extends Key, strict extends Boolean = 1> = {
      1: AtStrict<O, K>;
      0: AtLoose<O, K>;
  }[strict];

  export type ComputeRaw<A extends any> = A extends Function ? A : {
    [K in keyof A]: A[K];
  } & {};

  export type OptionalFlat<O> = {
    [K in keyof O]?: O[K];
  } & {};

  type _Record<K extends keyof any, T> = {
    [P in K]: T;
  };

  // cause typescript not to expand types and preserve names
  type NoExpand<T> = T extends unknown ? T : never;

  // this type assumes the passed object is entirely optional
  type AtLeast<O extends object, K extends string> = NoExpand<
    O extends unknown
    ? | (K extends keyof O ? { [P in K]: O[P] } & O : O)
      | {[P in keyof O as P extends K ? P : never]-?: O[P]} & O
    : never>;

  type _Strict<U, _U = U> = U extends unknown ? U & OptionalFlat<_Record<Exclude<Keys<_U>, keyof U>, never>> : never;

  export type Strict<U extends object> = ComputeRaw<_Strict<U>>;
  /** End Helper Types for "Merge" **/

  export type Merge<U extends object> = ComputeRaw<_Merge<Strict<U>>>;

  /**
  A [[Boolean]]
  */
  export type Boolean = True | False

  // /**
  // 1
  // */
  export type True = 1

  /**
  0
  */
  export type False = 0

  export type Not<B extends Boolean> = {
    0: 1
    1: 0
  }[B]

  export type Extends<A1 extends any, A2 extends any> = [A1] extends [never]
    ? 0 // anything `never` is false
    : A1 extends A2
    ? 1
    : 0

  export type Has<U extends Union, U1 extends Union> = Not<
    Extends<Exclude<U1, U>, U1>
  >

  export type Or<B1 extends Boolean, B2 extends Boolean> = {
    0: {
      0: 0
      1: 1
    }
    1: {
      0: 1
      1: 1
    }
  }[B1][B2]

  export type Keys<U extends Union> = U extends unknown ? keyof U : never

  type Cast<A, B> = A extends B ? A : B;

  export const type: unique symbol;



  /**
   * Used by group by
   */

  export type GetScalarType<T, O> = O extends object ? {
    [P in keyof T]: P extends keyof O
      ? O[P]
      : never
  } : never

  type FieldPaths<
    T,
    U = Omit<T, '_avg' | '_sum' | '_count' | '_min' | '_max'>
  > = IsObject<T> extends True ? U : T

  type GetHavingFields<T> = {
    [K in keyof T]: Or<
      Or<Extends<'OR', K>, Extends<'AND', K>>,
      Extends<'NOT', K>
    > extends True
      ? // infer is only needed to not hit TS limit
        // based on the brilliant idea of Pierre-Antoine Mills
        // https://github.com/microsoft/TypeScript/issues/30188#issuecomment-478938437
        T[K] extends infer TK
        ? GetHavingFields<UnEnumerate<TK> extends object ? Merge<UnEnumerate<TK>> : never>
        : never
      : {} extends FieldPaths<T[K]>
      ? never
      : K
  }[keyof T]

  /**
   * Convert tuple to union
   */
  type _TupleToUnion<T> = T extends (infer E)[] ? E : never
  type TupleToUnion<K extends readonly any[]> = _TupleToUnion<K>
  type MaybeTupleToUnion<T> = T extends any[] ? TupleToUnion<T> : T

  /**
   * Like `Pick`, but additionally can also accept an array of keys
   */
  type PickEnumerable<T, K extends Enumerable<keyof T> | keyof T> = Prisma__Pick<T, MaybeTupleToUnion<K>>

  /**
   * Exclude all keys with underscores
   */
  type ExcludeUnderscoreKeys<T extends string> = T extends `_${string}` ? never : T


  export type FieldRef<Model, FieldType> = runtime.FieldRef<Model, FieldType>

  type FieldRefInputType<Model, FieldType> = Model extends never ? never : FieldRef<Model, FieldType>


  export const ModelName: {
    User: 'User',
    Company: 'Company',
    CompanyInvitation: 'CompanyInvitation',
    UnconfirmedAccounts: 'UnconfirmedAccounts',
    RefreshToken: 'RefreshToken',
    EmailCode: 'EmailCode',
    AccountDeletion: 'AccountDeletion',
    AccountPlan: 'AccountPlan',
    AccountPlansOrder: 'AccountPlansOrder',
    PlanInvitation: 'PlanInvitation',
    PlanInvitationUse: 'PlanInvitationUse',
    PlanRequest: 'PlanRequest',
    BusinessRequest: 'BusinessRequest',
    Feedback: 'Feedback'
  };

  export type ModelName = (typeof ModelName)[keyof typeof ModelName]



  interface TypeMapCb<ClientOptions = {}> extends $Utils.Fn<{extArgs: $Extensions.InternalArgs }, $Utils.Record<string, any>> {
    returns: Prisma.TypeMap<this['params']['extArgs'], ClientOptions extends { omit: infer OmitOptions } ? OmitOptions : {}>
  }

  export type TypeMap<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs, GlobalOmitOptions = {}> = {
    globalOmitOptions: {
      omit: GlobalOmitOptions
    }
    meta: {
      modelProps: "user" | "company" | "companyInvitation" | "unconfirmedAccounts" | "refreshToken" | "emailCode" | "accountDeletion" | "accountPlan" | "accountPlansOrder" | "planInvitation" | "planInvitationUse" | "planRequest" | "businessRequest" | "feedback"
      txIsolationLevel: Prisma.TransactionIsolationLevel
    }
    model: {
      User: {
        payload: Prisma.$UserPayload<ExtArgs>
        fields: Prisma.UserFieldRefs
        operations: {
          findUnique: {
            args: Prisma.UserFindUniqueArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$UserPayload> | null
          }
          findUniqueOrThrow: {
            args: Prisma.UserFindUniqueOrThrowArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$UserPayload>
          }
          findFirst: {
            args: Prisma.UserFindFirstArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$UserPayload> | null
          }
          findFirstOrThrow: {
            args: Prisma.UserFindFirstOrThrowArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$UserPayload>
          }
          findMany: {
            args: Prisma.UserFindManyArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$UserPayload>[]
          }
          create: {
            args: Prisma.UserCreateArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$UserPayload>
          }
          createMany: {
            args: Prisma.UserCreateManyArgs<ExtArgs>
            result: BatchPayload
          }
          createManyAndReturn: {
            args: Prisma.UserCreateManyAndReturnArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$UserPayload>[]
          }
          delete: {
            args: Prisma.UserDeleteArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$UserPayload>
          }
          update: {
            args: Prisma.UserUpdateArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$UserPayload>
          }
          deleteMany: {
            args: Prisma.UserDeleteManyArgs<ExtArgs>
            result: BatchPayload
          }
          updateMany: {
            args: Prisma.UserUpdateManyArgs<ExtArgs>
            result: BatchPayload
          }
          updateManyAndReturn: {
            args: Prisma.UserUpdateManyAndReturnArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$UserPayload>[]
          }
          upsert: {
            args: Prisma.UserUpsertArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$UserPayload>
          }
          aggregate: {
            args: Prisma.UserAggregateArgs<ExtArgs>
            result: $Utils.Optional<AggregateUser>
          }
          groupBy: {
            args: Prisma.UserGroupByArgs<ExtArgs>
            result: $Utils.Optional<UserGroupByOutputType>[]
          }
          count: {
            args: Prisma.UserCountArgs<ExtArgs>
            result: $Utils.Optional<UserCountAggregateOutputType> | number
          }
        }
      }
      Company: {
        payload: Prisma.$CompanyPayload<ExtArgs>
        fields: Prisma.CompanyFieldRefs
        operations: {
          findUnique: {
            args: Prisma.CompanyFindUniqueArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$CompanyPayload> | null
          }
          findUniqueOrThrow: {
            args: Prisma.CompanyFindUniqueOrThrowArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$CompanyPayload>
          }
          findFirst: {
            args: Prisma.CompanyFindFirstArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$CompanyPayload> | null
          }
          findFirstOrThrow: {
            args: Prisma.CompanyFindFirstOrThrowArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$CompanyPayload>
          }
          findMany: {
            args: Prisma.CompanyFindManyArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$CompanyPayload>[]
          }
          create: {
            args: Prisma.CompanyCreateArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$CompanyPayload>
          }
          createMany: {
            args: Prisma.CompanyCreateManyArgs<ExtArgs>
            result: BatchPayload
          }
          createManyAndReturn: {
            args: Prisma.CompanyCreateManyAndReturnArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$CompanyPayload>[]
          }
          delete: {
            args: Prisma.CompanyDeleteArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$CompanyPayload>
          }
          update: {
            args: Prisma.CompanyUpdateArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$CompanyPayload>
          }
          deleteMany: {
            args: Prisma.CompanyDeleteManyArgs<ExtArgs>
            result: BatchPayload
          }
          updateMany: {
            args: Prisma.CompanyUpdateManyArgs<ExtArgs>
            result: BatchPayload
          }
          updateManyAndReturn: {
            args: Prisma.CompanyUpdateManyAndReturnArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$CompanyPayload>[]
          }
          upsert: {
            args: Prisma.CompanyUpsertArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$CompanyPayload>
          }
          aggregate: {
            args: Prisma.CompanyAggregateArgs<ExtArgs>
            result: $Utils.Optional<AggregateCompany>
          }
          groupBy: {
            args: Prisma.CompanyGroupByArgs<ExtArgs>
            result: $Utils.Optional<CompanyGroupByOutputType>[]
          }
          count: {
            args: Prisma.CompanyCountArgs<ExtArgs>
            result: $Utils.Optional<CompanyCountAggregateOutputType> | number
          }
        }
      }
      CompanyInvitation: {
        payload: Prisma.$CompanyInvitationPayload<ExtArgs>
        fields: Prisma.CompanyInvitationFieldRefs
        operations: {
          findUnique: {
            args: Prisma.CompanyInvitationFindUniqueArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$CompanyInvitationPayload> | null
          }
          findUniqueOrThrow: {
            args: Prisma.CompanyInvitationFindUniqueOrThrowArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$CompanyInvitationPayload>
          }
          findFirst: {
            args: Prisma.CompanyInvitationFindFirstArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$CompanyInvitationPayload> | null
          }
          findFirstOrThrow: {
            args: Prisma.CompanyInvitationFindFirstOrThrowArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$CompanyInvitationPayload>
          }
          findMany: {
            args: Prisma.CompanyInvitationFindManyArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$CompanyInvitationPayload>[]
          }
          create: {
            args: Prisma.CompanyInvitationCreateArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$CompanyInvitationPayload>
          }
          createMany: {
            args: Prisma.CompanyInvitationCreateManyArgs<ExtArgs>
            result: BatchPayload
          }
          createManyAndReturn: {
            args: Prisma.CompanyInvitationCreateManyAndReturnArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$CompanyInvitationPayload>[]
          }
          delete: {
            args: Prisma.CompanyInvitationDeleteArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$CompanyInvitationPayload>
          }
          update: {
            args: Prisma.CompanyInvitationUpdateArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$CompanyInvitationPayload>
          }
          deleteMany: {
            args: Prisma.CompanyInvitationDeleteManyArgs<ExtArgs>
            result: BatchPayload
          }
          updateMany: {
            args: Prisma.CompanyInvitationUpdateManyArgs<ExtArgs>
            result: BatchPayload
          }
          updateManyAndReturn: {
            args: Prisma.CompanyInvitationUpdateManyAndReturnArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$CompanyInvitationPayload>[]
          }
          upsert: {
            args: Prisma.CompanyInvitationUpsertArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$CompanyInvitationPayload>
          }
          aggregate: {
            args: Prisma.CompanyInvitationAggregateArgs<ExtArgs>
            result: $Utils.Optional<AggregateCompanyInvitation>
          }
          groupBy: {
            args: Prisma.CompanyInvitationGroupByArgs<ExtArgs>
            result: $Utils.Optional<CompanyInvitationGroupByOutputType>[]
          }
          count: {
            args: Prisma.CompanyInvitationCountArgs<ExtArgs>
            result: $Utils.Optional<CompanyInvitationCountAggregateOutputType> | number
          }
        }
      }
      UnconfirmedAccounts: {
        payload: Prisma.$UnconfirmedAccountsPayload<ExtArgs>
        fields: Prisma.UnconfirmedAccountsFieldRefs
        operations: {
          findUnique: {
            args: Prisma.UnconfirmedAccountsFindUniqueArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$UnconfirmedAccountsPayload> | null
          }
          findUniqueOrThrow: {
            args: Prisma.UnconfirmedAccountsFindUniqueOrThrowArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$UnconfirmedAccountsPayload>
          }
          findFirst: {
            args: Prisma.UnconfirmedAccountsFindFirstArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$UnconfirmedAccountsPayload> | null
          }
          findFirstOrThrow: {
            args: Prisma.UnconfirmedAccountsFindFirstOrThrowArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$UnconfirmedAccountsPayload>
          }
          findMany: {
            args: Prisma.UnconfirmedAccountsFindManyArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$UnconfirmedAccountsPayload>[]
          }
          create: {
            args: Prisma.UnconfirmedAccountsCreateArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$UnconfirmedAccountsPayload>
          }
          createMany: {
            args: Prisma.UnconfirmedAccountsCreateManyArgs<ExtArgs>
            result: BatchPayload
          }
          createManyAndReturn: {
            args: Prisma.UnconfirmedAccountsCreateManyAndReturnArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$UnconfirmedAccountsPayload>[]
          }
          delete: {
            args: Prisma.UnconfirmedAccountsDeleteArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$UnconfirmedAccountsPayload>
          }
          update: {
            args: Prisma.UnconfirmedAccountsUpdateArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$UnconfirmedAccountsPayload>
          }
          deleteMany: {
            args: Prisma.UnconfirmedAccountsDeleteManyArgs<ExtArgs>
            result: BatchPayload
          }
          updateMany: {
            args: Prisma.UnconfirmedAccountsUpdateManyArgs<ExtArgs>
            result: BatchPayload
          }
          updateManyAndReturn: {
            args: Prisma.UnconfirmedAccountsUpdateManyAndReturnArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$UnconfirmedAccountsPayload>[]
          }
          upsert: {
            args: Prisma.UnconfirmedAccountsUpsertArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$UnconfirmedAccountsPayload>
          }
          aggregate: {
            args: Prisma.UnconfirmedAccountsAggregateArgs<ExtArgs>
            result: $Utils.Optional<AggregateUnconfirmedAccounts>
          }
          groupBy: {
            args: Prisma.UnconfirmedAccountsGroupByArgs<ExtArgs>
            result: $Utils.Optional<UnconfirmedAccountsGroupByOutputType>[]
          }
          count: {
            args: Prisma.UnconfirmedAccountsCountArgs<ExtArgs>
            result: $Utils.Optional<UnconfirmedAccountsCountAggregateOutputType> | number
          }
        }
      }
      RefreshToken: {
        payload: Prisma.$RefreshTokenPayload<ExtArgs>
        fields: Prisma.RefreshTokenFieldRefs
        operations: {
          findUnique: {
            args: Prisma.RefreshTokenFindUniqueArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$RefreshTokenPayload> | null
          }
          findUniqueOrThrow: {
            args: Prisma.RefreshTokenFindUniqueOrThrowArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$RefreshTokenPayload>
          }
          findFirst: {
            args: Prisma.RefreshTokenFindFirstArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$RefreshTokenPayload> | null
          }
          findFirstOrThrow: {
            args: Prisma.RefreshTokenFindFirstOrThrowArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$RefreshTokenPayload>
          }
          findMany: {
            args: Prisma.RefreshTokenFindManyArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$RefreshTokenPayload>[]
          }
          create: {
            args: Prisma.RefreshTokenCreateArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$RefreshTokenPayload>
          }
          createMany: {
            args: Prisma.RefreshTokenCreateManyArgs<ExtArgs>
            result: BatchPayload
          }
          createManyAndReturn: {
            args: Prisma.RefreshTokenCreateManyAndReturnArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$RefreshTokenPayload>[]
          }
          delete: {
            args: Prisma.RefreshTokenDeleteArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$RefreshTokenPayload>
          }
          update: {
            args: Prisma.RefreshTokenUpdateArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$RefreshTokenPayload>
          }
          deleteMany: {
            args: Prisma.RefreshTokenDeleteManyArgs<ExtArgs>
            result: BatchPayload
          }
          updateMany: {
            args: Prisma.RefreshTokenUpdateManyArgs<ExtArgs>
            result: BatchPayload
          }
          updateManyAndReturn: {
            args: Prisma.RefreshTokenUpdateManyAndReturnArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$RefreshTokenPayload>[]
          }
          upsert: {
            args: Prisma.RefreshTokenUpsertArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$RefreshTokenPayload>
          }
          aggregate: {
            args: Prisma.RefreshTokenAggregateArgs<ExtArgs>
            result: $Utils.Optional<AggregateRefreshToken>
          }
          groupBy: {
            args: Prisma.RefreshTokenGroupByArgs<ExtArgs>
            result: $Utils.Optional<RefreshTokenGroupByOutputType>[]
          }
          count: {
            args: Prisma.RefreshTokenCountArgs<ExtArgs>
            result: $Utils.Optional<RefreshTokenCountAggregateOutputType> | number
          }
        }
      }
      EmailCode: {
        payload: Prisma.$EmailCodePayload<ExtArgs>
        fields: Prisma.EmailCodeFieldRefs
        operations: {
          findUnique: {
            args: Prisma.EmailCodeFindUniqueArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$EmailCodePayload> | null
          }
          findUniqueOrThrow: {
            args: Prisma.EmailCodeFindUniqueOrThrowArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$EmailCodePayload>
          }
          findFirst: {
            args: Prisma.EmailCodeFindFirstArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$EmailCodePayload> | null
          }
          findFirstOrThrow: {
            args: Prisma.EmailCodeFindFirstOrThrowArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$EmailCodePayload>
          }
          findMany: {
            args: Prisma.EmailCodeFindManyArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$EmailCodePayload>[]
          }
          create: {
            args: Prisma.EmailCodeCreateArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$EmailCodePayload>
          }
          createMany: {
            args: Prisma.EmailCodeCreateManyArgs<ExtArgs>
            result: BatchPayload
          }
          createManyAndReturn: {
            args: Prisma.EmailCodeCreateManyAndReturnArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$EmailCodePayload>[]
          }
          delete: {
            args: Prisma.EmailCodeDeleteArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$EmailCodePayload>
          }
          update: {
            args: Prisma.EmailCodeUpdateArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$EmailCodePayload>
          }
          deleteMany: {
            args: Prisma.EmailCodeDeleteManyArgs<ExtArgs>
            result: BatchPayload
          }
          updateMany: {
            args: Prisma.EmailCodeUpdateManyArgs<ExtArgs>
            result: BatchPayload
          }
          updateManyAndReturn: {
            args: Prisma.EmailCodeUpdateManyAndReturnArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$EmailCodePayload>[]
          }
          upsert: {
            args: Prisma.EmailCodeUpsertArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$EmailCodePayload>
          }
          aggregate: {
            args: Prisma.EmailCodeAggregateArgs<ExtArgs>
            result: $Utils.Optional<AggregateEmailCode>
          }
          groupBy: {
            args: Prisma.EmailCodeGroupByArgs<ExtArgs>
            result: $Utils.Optional<EmailCodeGroupByOutputType>[]
          }
          count: {
            args: Prisma.EmailCodeCountArgs<ExtArgs>
            result: $Utils.Optional<EmailCodeCountAggregateOutputType> | number
          }
        }
      }
      AccountDeletion: {
        payload: Prisma.$AccountDeletionPayload<ExtArgs>
        fields: Prisma.AccountDeletionFieldRefs
        operations: {
          findUnique: {
            args: Prisma.AccountDeletionFindUniqueArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$AccountDeletionPayload> | null
          }
          findUniqueOrThrow: {
            args: Prisma.AccountDeletionFindUniqueOrThrowArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$AccountDeletionPayload>
          }
          findFirst: {
            args: Prisma.AccountDeletionFindFirstArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$AccountDeletionPayload> | null
          }
          findFirstOrThrow: {
            args: Prisma.AccountDeletionFindFirstOrThrowArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$AccountDeletionPayload>
          }
          findMany: {
            args: Prisma.AccountDeletionFindManyArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$AccountDeletionPayload>[]
          }
          create: {
            args: Prisma.AccountDeletionCreateArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$AccountDeletionPayload>
          }
          createMany: {
            args: Prisma.AccountDeletionCreateManyArgs<ExtArgs>
            result: BatchPayload
          }
          createManyAndReturn: {
            args: Prisma.AccountDeletionCreateManyAndReturnArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$AccountDeletionPayload>[]
          }
          delete: {
            args: Prisma.AccountDeletionDeleteArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$AccountDeletionPayload>
          }
          update: {
            args: Prisma.AccountDeletionUpdateArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$AccountDeletionPayload>
          }
          deleteMany: {
            args: Prisma.AccountDeletionDeleteManyArgs<ExtArgs>
            result: BatchPayload
          }
          updateMany: {
            args: Prisma.AccountDeletionUpdateManyArgs<ExtArgs>
            result: BatchPayload
          }
          updateManyAndReturn: {
            args: Prisma.AccountDeletionUpdateManyAndReturnArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$AccountDeletionPayload>[]
          }
          upsert: {
            args: Prisma.AccountDeletionUpsertArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$AccountDeletionPayload>
          }
          aggregate: {
            args: Prisma.AccountDeletionAggregateArgs<ExtArgs>
            result: $Utils.Optional<AggregateAccountDeletion>
          }
          groupBy: {
            args: Prisma.AccountDeletionGroupByArgs<ExtArgs>
            result: $Utils.Optional<AccountDeletionGroupByOutputType>[]
          }
          count: {
            args: Prisma.AccountDeletionCountArgs<ExtArgs>
            result: $Utils.Optional<AccountDeletionCountAggregateOutputType> | number
          }
        }
      }
      AccountPlan: {
        payload: Prisma.$AccountPlanPayload<ExtArgs>
        fields: Prisma.AccountPlanFieldRefs
        operations: {
          findUnique: {
            args: Prisma.AccountPlanFindUniqueArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$AccountPlanPayload> | null
          }
          findUniqueOrThrow: {
            args: Prisma.AccountPlanFindUniqueOrThrowArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$AccountPlanPayload>
          }
          findFirst: {
            args: Prisma.AccountPlanFindFirstArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$AccountPlanPayload> | null
          }
          findFirstOrThrow: {
            args: Prisma.AccountPlanFindFirstOrThrowArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$AccountPlanPayload>
          }
          findMany: {
            args: Prisma.AccountPlanFindManyArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$AccountPlanPayload>[]
          }
          create: {
            args: Prisma.AccountPlanCreateArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$AccountPlanPayload>
          }
          createMany: {
            args: Prisma.AccountPlanCreateManyArgs<ExtArgs>
            result: BatchPayload
          }
          createManyAndReturn: {
            args: Prisma.AccountPlanCreateManyAndReturnArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$AccountPlanPayload>[]
          }
          delete: {
            args: Prisma.AccountPlanDeleteArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$AccountPlanPayload>
          }
          update: {
            args: Prisma.AccountPlanUpdateArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$AccountPlanPayload>
          }
          deleteMany: {
            args: Prisma.AccountPlanDeleteManyArgs<ExtArgs>
            result: BatchPayload
          }
          updateMany: {
            args: Prisma.AccountPlanUpdateManyArgs<ExtArgs>
            result: BatchPayload
          }
          updateManyAndReturn: {
            args: Prisma.AccountPlanUpdateManyAndReturnArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$AccountPlanPayload>[]
          }
          upsert: {
            args: Prisma.AccountPlanUpsertArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$AccountPlanPayload>
          }
          aggregate: {
            args: Prisma.AccountPlanAggregateArgs<ExtArgs>
            result: $Utils.Optional<AggregateAccountPlan>
          }
          groupBy: {
            args: Prisma.AccountPlanGroupByArgs<ExtArgs>
            result: $Utils.Optional<AccountPlanGroupByOutputType>[]
          }
          count: {
            args: Prisma.AccountPlanCountArgs<ExtArgs>
            result: $Utils.Optional<AccountPlanCountAggregateOutputType> | number
          }
        }
      }
      AccountPlansOrder: {
        payload: Prisma.$AccountPlansOrderPayload<ExtArgs>
        fields: Prisma.AccountPlansOrderFieldRefs
        operations: {
          findUnique: {
            args: Prisma.AccountPlansOrderFindUniqueArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$AccountPlansOrderPayload> | null
          }
          findUniqueOrThrow: {
            args: Prisma.AccountPlansOrderFindUniqueOrThrowArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$AccountPlansOrderPayload>
          }
          findFirst: {
            args: Prisma.AccountPlansOrderFindFirstArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$AccountPlansOrderPayload> | null
          }
          findFirstOrThrow: {
            args: Prisma.AccountPlansOrderFindFirstOrThrowArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$AccountPlansOrderPayload>
          }
          findMany: {
            args: Prisma.AccountPlansOrderFindManyArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$AccountPlansOrderPayload>[]
          }
          create: {
            args: Prisma.AccountPlansOrderCreateArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$AccountPlansOrderPayload>
          }
          createMany: {
            args: Prisma.AccountPlansOrderCreateManyArgs<ExtArgs>
            result: BatchPayload
          }
          createManyAndReturn: {
            args: Prisma.AccountPlansOrderCreateManyAndReturnArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$AccountPlansOrderPayload>[]
          }
          delete: {
            args: Prisma.AccountPlansOrderDeleteArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$AccountPlansOrderPayload>
          }
          update: {
            args: Prisma.AccountPlansOrderUpdateArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$AccountPlansOrderPayload>
          }
          deleteMany: {
            args: Prisma.AccountPlansOrderDeleteManyArgs<ExtArgs>
            result: BatchPayload
          }
          updateMany: {
            args: Prisma.AccountPlansOrderUpdateManyArgs<ExtArgs>
            result: BatchPayload
          }
          updateManyAndReturn: {
            args: Prisma.AccountPlansOrderUpdateManyAndReturnArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$AccountPlansOrderPayload>[]
          }
          upsert: {
            args: Prisma.AccountPlansOrderUpsertArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$AccountPlansOrderPayload>
          }
          aggregate: {
            args: Prisma.AccountPlansOrderAggregateArgs<ExtArgs>
            result: $Utils.Optional<AggregateAccountPlansOrder>
          }
          groupBy: {
            args: Prisma.AccountPlansOrderGroupByArgs<ExtArgs>
            result: $Utils.Optional<AccountPlansOrderGroupByOutputType>[]
          }
          count: {
            args: Prisma.AccountPlansOrderCountArgs<ExtArgs>
            result: $Utils.Optional<AccountPlansOrderCountAggregateOutputType> | number
          }
        }
      }
      PlanInvitation: {
        payload: Prisma.$PlanInvitationPayload<ExtArgs>
        fields: Prisma.PlanInvitationFieldRefs
        operations: {
          findUnique: {
            args: Prisma.PlanInvitationFindUniqueArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$PlanInvitationPayload> | null
          }
          findUniqueOrThrow: {
            args: Prisma.PlanInvitationFindUniqueOrThrowArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$PlanInvitationPayload>
          }
          findFirst: {
            args: Prisma.PlanInvitationFindFirstArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$PlanInvitationPayload> | null
          }
          findFirstOrThrow: {
            args: Prisma.PlanInvitationFindFirstOrThrowArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$PlanInvitationPayload>
          }
          findMany: {
            args: Prisma.PlanInvitationFindManyArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$PlanInvitationPayload>[]
          }
          create: {
            args: Prisma.PlanInvitationCreateArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$PlanInvitationPayload>
          }
          createMany: {
            args: Prisma.PlanInvitationCreateManyArgs<ExtArgs>
            result: BatchPayload
          }
          createManyAndReturn: {
            args: Prisma.PlanInvitationCreateManyAndReturnArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$PlanInvitationPayload>[]
          }
          delete: {
            args: Prisma.PlanInvitationDeleteArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$PlanInvitationPayload>
          }
          update: {
            args: Prisma.PlanInvitationUpdateArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$PlanInvitationPayload>
          }
          deleteMany: {
            args: Prisma.PlanInvitationDeleteManyArgs<ExtArgs>
            result: BatchPayload
          }
          updateMany: {
            args: Prisma.PlanInvitationUpdateManyArgs<ExtArgs>
            result: BatchPayload
          }
          updateManyAndReturn: {
            args: Prisma.PlanInvitationUpdateManyAndReturnArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$PlanInvitationPayload>[]
          }
          upsert: {
            args: Prisma.PlanInvitationUpsertArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$PlanInvitationPayload>
          }
          aggregate: {
            args: Prisma.PlanInvitationAggregateArgs<ExtArgs>
            result: $Utils.Optional<AggregatePlanInvitation>
          }
          groupBy: {
            args: Prisma.PlanInvitationGroupByArgs<ExtArgs>
            result: $Utils.Optional<PlanInvitationGroupByOutputType>[]
          }
          count: {
            args: Prisma.PlanInvitationCountArgs<ExtArgs>
            result: $Utils.Optional<PlanInvitationCountAggregateOutputType> | number
          }
        }
      }
      PlanInvitationUse: {
        payload: Prisma.$PlanInvitationUsePayload<ExtArgs>
        fields: Prisma.PlanInvitationUseFieldRefs
        operations: {
          findUnique: {
            args: Prisma.PlanInvitationUseFindUniqueArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$PlanInvitationUsePayload> | null
          }
          findUniqueOrThrow: {
            args: Prisma.PlanInvitationUseFindUniqueOrThrowArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$PlanInvitationUsePayload>
          }
          findFirst: {
            args: Prisma.PlanInvitationUseFindFirstArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$PlanInvitationUsePayload> | null
          }
          findFirstOrThrow: {
            args: Prisma.PlanInvitationUseFindFirstOrThrowArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$PlanInvitationUsePayload>
          }
          findMany: {
            args: Prisma.PlanInvitationUseFindManyArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$PlanInvitationUsePayload>[]
          }
          create: {
            args: Prisma.PlanInvitationUseCreateArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$PlanInvitationUsePayload>
          }
          createMany: {
            args: Prisma.PlanInvitationUseCreateManyArgs<ExtArgs>
            result: BatchPayload
          }
          createManyAndReturn: {
            args: Prisma.PlanInvitationUseCreateManyAndReturnArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$PlanInvitationUsePayload>[]
          }
          delete: {
            args: Prisma.PlanInvitationUseDeleteArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$PlanInvitationUsePayload>
          }
          update: {
            args: Prisma.PlanInvitationUseUpdateArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$PlanInvitationUsePayload>
          }
          deleteMany: {
            args: Prisma.PlanInvitationUseDeleteManyArgs<ExtArgs>
            result: BatchPayload
          }
          updateMany: {
            args: Prisma.PlanInvitationUseUpdateManyArgs<ExtArgs>
            result: BatchPayload
          }
          updateManyAndReturn: {
            args: Prisma.PlanInvitationUseUpdateManyAndReturnArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$PlanInvitationUsePayload>[]
          }
          upsert: {
            args: Prisma.PlanInvitationUseUpsertArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$PlanInvitationUsePayload>
          }
          aggregate: {
            args: Prisma.PlanInvitationUseAggregateArgs<ExtArgs>
            result: $Utils.Optional<AggregatePlanInvitationUse>
          }
          groupBy: {
            args: Prisma.PlanInvitationUseGroupByArgs<ExtArgs>
            result: $Utils.Optional<PlanInvitationUseGroupByOutputType>[]
          }
          count: {
            args: Prisma.PlanInvitationUseCountArgs<ExtArgs>
            result: $Utils.Optional<PlanInvitationUseCountAggregateOutputType> | number
          }
        }
      }
      PlanRequest: {
        payload: Prisma.$PlanRequestPayload<ExtArgs>
        fields: Prisma.PlanRequestFieldRefs
        operations: {
          findUnique: {
            args: Prisma.PlanRequestFindUniqueArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$PlanRequestPayload> | null
          }
          findUniqueOrThrow: {
            args: Prisma.PlanRequestFindUniqueOrThrowArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$PlanRequestPayload>
          }
          findFirst: {
            args: Prisma.PlanRequestFindFirstArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$PlanRequestPayload> | null
          }
          findFirstOrThrow: {
            args: Prisma.PlanRequestFindFirstOrThrowArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$PlanRequestPayload>
          }
          findMany: {
            args: Prisma.PlanRequestFindManyArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$PlanRequestPayload>[]
          }
          create: {
            args: Prisma.PlanRequestCreateArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$PlanRequestPayload>
          }
          createMany: {
            args: Prisma.PlanRequestCreateManyArgs<ExtArgs>
            result: BatchPayload
          }
          createManyAndReturn: {
            args: Prisma.PlanRequestCreateManyAndReturnArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$PlanRequestPayload>[]
          }
          delete: {
            args: Prisma.PlanRequestDeleteArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$PlanRequestPayload>
          }
          update: {
            args: Prisma.PlanRequestUpdateArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$PlanRequestPayload>
          }
          deleteMany: {
            args: Prisma.PlanRequestDeleteManyArgs<ExtArgs>
            result: BatchPayload
          }
          updateMany: {
            args: Prisma.PlanRequestUpdateManyArgs<ExtArgs>
            result: BatchPayload
          }
          updateManyAndReturn: {
            args: Prisma.PlanRequestUpdateManyAndReturnArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$PlanRequestPayload>[]
          }
          upsert: {
            args: Prisma.PlanRequestUpsertArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$PlanRequestPayload>
          }
          aggregate: {
            args: Prisma.PlanRequestAggregateArgs<ExtArgs>
            result: $Utils.Optional<AggregatePlanRequest>
          }
          groupBy: {
            args: Prisma.PlanRequestGroupByArgs<ExtArgs>
            result: $Utils.Optional<PlanRequestGroupByOutputType>[]
          }
          count: {
            args: Prisma.PlanRequestCountArgs<ExtArgs>
            result: $Utils.Optional<PlanRequestCountAggregateOutputType> | number
          }
        }
      }
      BusinessRequest: {
        payload: Prisma.$BusinessRequestPayload<ExtArgs>
        fields: Prisma.BusinessRequestFieldRefs
        operations: {
          findUnique: {
            args: Prisma.BusinessRequestFindUniqueArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$BusinessRequestPayload> | null
          }
          findUniqueOrThrow: {
            args: Prisma.BusinessRequestFindUniqueOrThrowArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$BusinessRequestPayload>
          }
          findFirst: {
            args: Prisma.BusinessRequestFindFirstArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$BusinessRequestPayload> | null
          }
          findFirstOrThrow: {
            args: Prisma.BusinessRequestFindFirstOrThrowArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$BusinessRequestPayload>
          }
          findMany: {
            args: Prisma.BusinessRequestFindManyArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$BusinessRequestPayload>[]
          }
          create: {
            args: Prisma.BusinessRequestCreateArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$BusinessRequestPayload>
          }
          createMany: {
            args: Prisma.BusinessRequestCreateManyArgs<ExtArgs>
            result: BatchPayload
          }
          createManyAndReturn: {
            args: Prisma.BusinessRequestCreateManyAndReturnArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$BusinessRequestPayload>[]
          }
          delete: {
            args: Prisma.BusinessRequestDeleteArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$BusinessRequestPayload>
          }
          update: {
            args: Prisma.BusinessRequestUpdateArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$BusinessRequestPayload>
          }
          deleteMany: {
            args: Prisma.BusinessRequestDeleteManyArgs<ExtArgs>
            result: BatchPayload
          }
          updateMany: {
            args: Prisma.BusinessRequestUpdateManyArgs<ExtArgs>
            result: BatchPayload
          }
          updateManyAndReturn: {
            args: Prisma.BusinessRequestUpdateManyAndReturnArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$BusinessRequestPayload>[]
          }
          upsert: {
            args: Prisma.BusinessRequestUpsertArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$BusinessRequestPayload>
          }
          aggregate: {
            args: Prisma.BusinessRequestAggregateArgs<ExtArgs>
            result: $Utils.Optional<AggregateBusinessRequest>
          }
          groupBy: {
            args: Prisma.BusinessRequestGroupByArgs<ExtArgs>
            result: $Utils.Optional<BusinessRequestGroupByOutputType>[]
          }
          count: {
            args: Prisma.BusinessRequestCountArgs<ExtArgs>
            result: $Utils.Optional<BusinessRequestCountAggregateOutputType> | number
          }
        }
      }
      Feedback: {
        payload: Prisma.$FeedbackPayload<ExtArgs>
        fields: Prisma.FeedbackFieldRefs
        operations: {
          findUnique: {
            args: Prisma.FeedbackFindUniqueArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$FeedbackPayload> | null
          }
          findUniqueOrThrow: {
            args: Prisma.FeedbackFindUniqueOrThrowArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$FeedbackPayload>
          }
          findFirst: {
            args: Prisma.FeedbackFindFirstArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$FeedbackPayload> | null
          }
          findFirstOrThrow: {
            args: Prisma.FeedbackFindFirstOrThrowArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$FeedbackPayload>
          }
          findMany: {
            args: Prisma.FeedbackFindManyArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$FeedbackPayload>[]
          }
          create: {
            args: Prisma.FeedbackCreateArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$FeedbackPayload>
          }
          createMany: {
            args: Prisma.FeedbackCreateManyArgs<ExtArgs>
            result: BatchPayload
          }
          createManyAndReturn: {
            args: Prisma.FeedbackCreateManyAndReturnArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$FeedbackPayload>[]
          }
          delete: {
            args: Prisma.FeedbackDeleteArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$FeedbackPayload>
          }
          update: {
            args: Prisma.FeedbackUpdateArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$FeedbackPayload>
          }
          deleteMany: {
            args: Prisma.FeedbackDeleteManyArgs<ExtArgs>
            result: BatchPayload
          }
          updateMany: {
            args: Prisma.FeedbackUpdateManyArgs<ExtArgs>
            result: BatchPayload
          }
          updateManyAndReturn: {
            args: Prisma.FeedbackUpdateManyAndReturnArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$FeedbackPayload>[]
          }
          upsert: {
            args: Prisma.FeedbackUpsertArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$FeedbackPayload>
          }
          aggregate: {
            args: Prisma.FeedbackAggregateArgs<ExtArgs>
            result: $Utils.Optional<AggregateFeedback>
          }
          groupBy: {
            args: Prisma.FeedbackGroupByArgs<ExtArgs>
            result: $Utils.Optional<FeedbackGroupByOutputType>[]
          }
          count: {
            args: Prisma.FeedbackCountArgs<ExtArgs>
            result: $Utils.Optional<FeedbackCountAggregateOutputType> | number
          }
        }
      }
    }
  } & {
    other: {
      payload: any
      operations: {
        $executeRaw: {
          args: [query: TemplateStringsArray | Prisma.Sql, ...values: any[]],
          result: any
        }
        $executeRawUnsafe: {
          args: [query: string, ...values: any[]],
          result: any
        }
        $queryRaw: {
          args: [query: TemplateStringsArray | Prisma.Sql, ...values: any[]],
          result: any
        }
        $queryRawUnsafe: {
          args: [query: string, ...values: any[]],
          result: any
        }
      }
    }
  }
  export const defineExtension: $Extensions.ExtendsHook<"define", Prisma.TypeMapCb, $Extensions.DefaultArgs>
  export type DefaultPrismaClient = PrismaClient
  export type ErrorFormat = 'pretty' | 'colorless' | 'minimal'
  export interface PrismaClientOptions {
    /**
     * @default "colorless"
     */
    errorFormat?: ErrorFormat
    /**
     * @example
     * ```
     * // Shorthand for `emit: 'stdout'`
     * log: ['query', 'info', 'warn', 'error']
     * 
     * // Emit as events only
     * log: [
     *   { emit: 'event', level: 'query' },
     *   { emit: 'event', level: 'info' },
     *   { emit: 'event', level: 'warn' }
     *   { emit: 'event', level: 'error' }
     * ]
     * 
     * / Emit as events and log to stdout
     * og: [
     *  { emit: 'stdout', level: 'query' },
     *  { emit: 'stdout', level: 'info' },
     *  { emit: 'stdout', level: 'warn' }
     *  { emit: 'stdout', level: 'error' }
     * 
     * ```
     * Read more in our [docs](https://pris.ly/d/logging).
     */
    log?: (LogLevel | LogDefinition)[]
    /**
     * The default values for transactionOptions
     * maxWait ?= 2000
     * timeout ?= 5000
     */
    transactionOptions?: {
      maxWait?: number
      timeout?: number
      isolationLevel?: Prisma.TransactionIsolationLevel
    }
    /**
     * A driver adapter that PrismaClient uses to connect to your database, such as the ones provided by `@prisma/adapter-pg`, `@prisma/adapter-libsql`, `@prisma/adapter-planetscale`, etc.
     * 
     * A driver adapter is **required** unless you connect to your database through Prisma Accelerate (in which case use `accelerateUrl` instead).
     * 
     * Learn more: https://pris.ly/d/driver-adapters
     * 
     * @example
     * ```ts
     * import { PrismaPg } from '@prisma/adapter-pg'
     * import { PrismaClient } from './generated/prisma/client'
     * 
     * const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL })
     * const prisma = new PrismaClient({ adapter })
     * ```
     */
    adapter?: runtime.SqlDriverAdapterFactory
    /**
     * The Prisma Accelerate connection URL. Use this option to connect to your database through Prisma Accelerate instead of using a driver adapter to connect directly.
     * 
     * Learn more: https://pris.ly/d/accelerate
     */
    accelerateUrl?: string
    /**
     * Global configuration for omitting model fields by default.
     * 
     * @example
     * ```
     * const prisma = new PrismaClient({
     *   omit: {
     *     user: {
     *       password: true
     *     }
     *   }
     * })
     * ```
     */
    omit?: Prisma.GlobalOmitConfig
    /**
     * SQL commenter plugins that add metadata to SQL queries as comments.
     * Comments follow the sqlcommenter format: https://google.github.io/sqlcommenter/
     * 
     * @example
     * ```
     * const prisma = new PrismaClient({
     *   adapter,
     *   comments: [
     *     traceContext(),
     *     queryInsights(),
     *   ],
     * })
     * ```
     */
    comments?: runtime.SqlCommenterPlugin[]
  }
  export type GlobalOmitConfig = {
    user?: UserOmit
    company?: CompanyOmit
    companyInvitation?: CompanyInvitationOmit
    unconfirmedAccounts?: UnconfirmedAccountsOmit
    refreshToken?: RefreshTokenOmit
    emailCode?: EmailCodeOmit
    accountDeletion?: AccountDeletionOmit
    accountPlan?: AccountPlanOmit
    accountPlansOrder?: AccountPlansOrderOmit
    planInvitation?: PlanInvitationOmit
    planInvitationUse?: PlanInvitationUseOmit
    planRequest?: PlanRequestOmit
    businessRequest?: BusinessRequestOmit
    feedback?: FeedbackOmit
  }

  /* Types for Logging */
  export type LogLevel = 'info' | 'query' | 'warn' | 'error'
  export type LogDefinition = {
    level: LogLevel
    emit: 'stdout' | 'event'
  }

  export type CheckIsLogLevel<T> = T extends LogLevel ? T : never;

  export type GetLogType<T> = CheckIsLogLevel<
    T extends LogDefinition ? T['level'] : T
  >;

  export type GetEvents<T extends any[]> = T extends Array<LogLevel | LogDefinition>
    ? GetLogType<T[number]>
    : never;

  export type QueryEvent = {
    timestamp: Date
    query: string
    params: string
    duration: number
    target: string
  }

  export type LogEvent = {
    timestamp: Date
    message: string
    target: string
  }
  /* End Types for Logging */


  export type PrismaAction =
    | 'findUnique'
    | 'findUniqueOrThrow'
    | 'findMany'
    | 'findFirst'
    | 'findFirstOrThrow'
    | 'create'
    | 'createMany'
    | 'createManyAndReturn'
    | 'update'
    | 'updateMany'
    | 'updateManyAndReturn'
    | 'upsert'
    | 'delete'
    | 'deleteMany'
    | 'executeRaw'
    | 'queryRaw'
    | 'aggregate'
    | 'count'
    | 'runCommandRaw'
    | 'findRaw'
    | 'groupBy'

  // tested in getLogLevel.test.ts
  export function getLogLevel(log: Array<LogLevel | LogDefinition>): LogLevel | undefined;

  /**
   * `PrismaClient` proxy available in interactive transactions.
   */
  export type TransactionClient = Omit<Prisma.DefaultPrismaClient, runtime.ITXClientDenyList>

  export type Datasource = {
    url?: string
  }

  /**
   * Count Types
   */



  /**
   * Models
   */

  /**
   * Model User
   */

  export type AggregateUser = {
    _count: UserCountAggregateOutputType | null
    _min: UserMinAggregateOutputType | null
    _max: UserMaxAggregateOutputType | null
  }

  export type UserMinAggregateOutputType = {
    id: string | null
    name: string | null
    email: string | null
    emailVerified: Date | null
    emailChangedAt: Date | null
    passwordHash: string | null
    deletedAt: Date | null
    emailHash: string | null
    limitsId: string | null
    role: $Enums.Role | null
    sharingBlockedAt: Date | null
    companyId: string | null
    employeeId: string | null
    deactivatedAt: Date | null
    createdAt: Date | null
    updatedAt: Date | null
  }

  export type UserMaxAggregateOutputType = {
    id: string | null
    name: string | null
    email: string | null
    emailVerified: Date | null
    emailChangedAt: Date | null
    passwordHash: string | null
    deletedAt: Date | null
    emailHash: string | null
    limitsId: string | null
    role: $Enums.Role | null
    sharingBlockedAt: Date | null
    companyId: string | null
    employeeId: string | null
    deactivatedAt: Date | null
    createdAt: Date | null
    updatedAt: Date | null
  }

  export type UserCountAggregateOutputType = {
    id: number
    name: number
    email: number
    emailVerified: number
    emailChangedAt: number
    passwordHash: number
    deletedAt: number
    emailHash: number
    limitsId: number
    role: number
    features: number
    sharingBlockedAt: number
    companyId: number
    employeeId: number
    deactivatedAt: number
    createdAt: number
    updatedAt: number
    _all: number
  }


  export type UserMinAggregateInputType = {
    id?: true
    name?: true
    email?: true
    emailVerified?: true
    emailChangedAt?: true
    passwordHash?: true
    deletedAt?: true
    emailHash?: true
    limitsId?: true
    role?: true
    sharingBlockedAt?: true
    companyId?: true
    employeeId?: true
    deactivatedAt?: true
    createdAt?: true
    updatedAt?: true
  }

  export type UserMaxAggregateInputType = {
    id?: true
    name?: true
    email?: true
    emailVerified?: true
    emailChangedAt?: true
    passwordHash?: true
    deletedAt?: true
    emailHash?: true
    limitsId?: true
    role?: true
    sharingBlockedAt?: true
    companyId?: true
    employeeId?: true
    deactivatedAt?: true
    createdAt?: true
    updatedAt?: true
  }

  export type UserCountAggregateInputType = {
    id?: true
    name?: true
    email?: true
    emailVerified?: true
    emailChangedAt?: true
    passwordHash?: true
    deletedAt?: true
    emailHash?: true
    limitsId?: true
    role?: true
    features?: true
    sharingBlockedAt?: true
    companyId?: true
    employeeId?: true
    deactivatedAt?: true
    createdAt?: true
    updatedAt?: true
    _all?: true
  }

  export type UserAggregateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Filter which User to aggregate.
     */
    where?: UserWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of Users to fetch.
     */
    orderBy?: UserOrderByWithRelationInput | UserOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the start position
     */
    cursor?: UserWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` Users from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` Users.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Count returned Users
    **/
    _count?: true | UserCountAggregateInputType
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Select which fields to find the minimum value
    **/
    _min?: UserMinAggregateInputType
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Select which fields to find the maximum value
    **/
    _max?: UserMaxAggregateInputType
  }

  export type GetUserAggregateType<T extends UserAggregateArgs> = {
        [P in keyof T & keyof AggregateUser]: P extends '_count' | 'count'
      ? T[P] extends true
        ? number
        : GetScalarType<T[P], AggregateUser[P]>
      : GetScalarType<T[P], AggregateUser[P]>
  }




  export type UserGroupByArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    where?: UserWhereInput
    orderBy?: UserOrderByWithAggregationInput | UserOrderByWithAggregationInput[]
    by: UserScalarFieldEnum[] | UserScalarFieldEnum
    having?: UserScalarWhereWithAggregatesInput
    take?: number
    skip?: number
    _count?: UserCountAggregateInputType | true
    _min?: UserMinAggregateInputType
    _max?: UserMaxAggregateInputType
  }

  export type UserGroupByOutputType = {
    id: string
    name: string
    email: string | null
    emailVerified: Date | null
    emailChangedAt: Date | null
    passwordHash: string | null
    deletedAt: Date | null
    emailHash: string | null
    limitsId: string | null
    role: $Enums.Role
    features: $Enums.Feature[]
    sharingBlockedAt: Date | null
    companyId: string | null
    employeeId: string | null
    deactivatedAt: Date | null
    createdAt: Date
    updatedAt: Date
    _count: UserCountAggregateOutputType | null
    _min: UserMinAggregateOutputType | null
    _max: UserMaxAggregateOutputType | null
  }

  type GetUserGroupByPayload<T extends UserGroupByArgs> = Prisma.PrismaPromise<
    Array<
      PickEnumerable<UserGroupByOutputType, T['by']> &
        {
          [P in ((keyof T) & (keyof UserGroupByOutputType))]: P extends '_count'
            ? T[P] extends boolean
              ? number
              : GetScalarType<T[P], UserGroupByOutputType[P]>
            : GetScalarType<T[P], UserGroupByOutputType[P]>
        }
      >
    >


  export type UserSelect<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetSelect<{
    id?: boolean
    name?: boolean
    email?: boolean
    emailVerified?: boolean
    emailChangedAt?: boolean
    passwordHash?: boolean
    deletedAt?: boolean
    emailHash?: boolean
    limitsId?: boolean
    role?: boolean
    features?: boolean
    sharingBlockedAt?: boolean
    companyId?: boolean
    employeeId?: boolean
    deactivatedAt?: boolean
    createdAt?: boolean
    updatedAt?: boolean
  }, ExtArgs["result"]["user"]>

  export type UserSelectCreateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetSelect<{
    id?: boolean
    name?: boolean
    email?: boolean
    emailVerified?: boolean
    emailChangedAt?: boolean
    passwordHash?: boolean
    deletedAt?: boolean
    emailHash?: boolean
    limitsId?: boolean
    role?: boolean
    features?: boolean
    sharingBlockedAt?: boolean
    companyId?: boolean
    employeeId?: boolean
    deactivatedAt?: boolean
    createdAt?: boolean
    updatedAt?: boolean
  }, ExtArgs["result"]["user"]>

  export type UserSelectUpdateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetSelect<{
    id?: boolean
    name?: boolean
    email?: boolean
    emailVerified?: boolean
    emailChangedAt?: boolean
    passwordHash?: boolean
    deletedAt?: boolean
    emailHash?: boolean
    limitsId?: boolean
    role?: boolean
    features?: boolean
    sharingBlockedAt?: boolean
    companyId?: boolean
    employeeId?: boolean
    deactivatedAt?: boolean
    createdAt?: boolean
    updatedAt?: boolean
  }, ExtArgs["result"]["user"]>

  export type UserSelectScalar = {
    id?: boolean
    name?: boolean
    email?: boolean
    emailVerified?: boolean
    emailChangedAt?: boolean
    passwordHash?: boolean
    deletedAt?: boolean
    emailHash?: boolean
    limitsId?: boolean
    role?: boolean
    features?: boolean
    sharingBlockedAt?: boolean
    companyId?: boolean
    employeeId?: boolean
    deactivatedAt?: boolean
    createdAt?: boolean
    updatedAt?: boolean
  }

  export type UserOmit<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetOmit<"id" | "name" | "email" | "emailVerified" | "emailChangedAt" | "passwordHash" | "deletedAt" | "emailHash" | "limitsId" | "role" | "features" | "sharingBlockedAt" | "companyId" | "employeeId" | "deactivatedAt" | "createdAt" | "updatedAt", ExtArgs["result"]["user"]>

  export type $UserPayload<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    name: "User"
    objects: {}
    scalars: $Extensions.GetPayloadResult<{
      id: string
      name: string
      /**
       * Empty once the account is deleted.
       */
      email: string | null
      emailVerified: Date | null
      /**
       * When the email was last changed: it can change once in 30 days.
       */
      emailChangedAt: Date | null
      /**
       * @DtoHide
       */
      passwordHash: string | null
      /**
       * When the account was deleted.
       */
      deletedAt: Date | null
      /**
       * Deleted accounts only: HMAC of the email the account had, to recognize it
       * when it signs up again. Cleared 30 days after the deletion.
       * @DtoHide
       */
      emailHash: string | null
      /**
       * Whose limits the account uses: the id of the first account of the same
       * email, when it was deleted before this one was made. Empty: its own.
       */
      limitsId: string | null
      /**
       * What the account may do besides using the app. Given only by hand, in the
       * database (see deploy/README.md).
       */
      role: $Enums.Role
      /**
       * Rare tools an admin gave the account. They only decide what the workplace
       * shows: nothing behind them is refused to the others.
       */
      features: $Enums.Feature[]
      /**
       * When an admin stopped the account from sharing resumes. `api` enforces it
       * and has its own copy; this one is what the admin sees.
       */
      sharingBlockedAt: Date | null
      /**
       * Of an account a company made for an employee: the company, which chose its
       * email and alone may delete it. Empty for an individual and for the owner of
       * a company, who is in `Company`.
       */
      companyId: string | null
      /**
       * The employee the account is for (`Employee` of `api`).
       */
      employeeId: string | null
      /**
       * When the company stopped the account: nobody can sign in to it.
       */
      deactivatedAt: Date | null
      createdAt: Date
      updatedAt: Date
    }, ExtArgs["result"]["user"]>
    composites: {}
  }

  type UserGetPayload<S extends boolean | null | undefined | UserDefaultArgs> = $Result.GetResult<Prisma.$UserPayload, S>

  type UserCountArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> =
    Omit<UserFindManyArgs, 'select' | 'include' | 'distinct' | 'omit'> & {
      select?: UserCountAggregateInputType | true
    }

  export interface UserDelegate<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs, GlobalOmitOptions = {}> {
    [K: symbol]: { types: Prisma.TypeMap<ExtArgs>['model']['User'], meta: { name: 'User' } }
    /**
     * Find zero or one User that matches the filter.
     * @param {UserFindUniqueArgs} args - Arguments to find a User
     * @example
     * // Get one User
     * const user = await prisma.user.findUnique({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findUnique<T extends UserFindUniqueArgs>(args: SelectSubset<T, UserFindUniqueArgs<ExtArgs>>): Prisma__UserClient<$Result.GetResult<Prisma.$UserPayload<ExtArgs>, T, "findUnique", GlobalOmitOptions> | null, null, ExtArgs, GlobalOmitOptions>

    /**
     * Find one User that matches the filter or throw an error with `error.code='P2025'`
     * if no matches were found.
     * @param {UserFindUniqueOrThrowArgs} args - Arguments to find a User
     * @example
     * // Get one User
     * const user = await prisma.user.findUniqueOrThrow({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findUniqueOrThrow<T extends UserFindUniqueOrThrowArgs>(args: SelectSubset<T, UserFindUniqueOrThrowArgs<ExtArgs>>): Prisma__UserClient<$Result.GetResult<Prisma.$UserPayload<ExtArgs>, T, "findUniqueOrThrow", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Find the first User that matches the filter.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {UserFindFirstArgs} args - Arguments to find a User
     * @example
     * // Get one User
     * const user = await prisma.user.findFirst({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findFirst<T extends UserFindFirstArgs>(args?: SelectSubset<T, UserFindFirstArgs<ExtArgs>>): Prisma__UserClient<$Result.GetResult<Prisma.$UserPayload<ExtArgs>, T, "findFirst", GlobalOmitOptions> | null, null, ExtArgs, GlobalOmitOptions>

    /**
     * Find the first User that matches the filter or
     * throw `PrismaKnownClientError` with `P2025` code if no matches were found.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {UserFindFirstOrThrowArgs} args - Arguments to find a User
     * @example
     * // Get one User
     * const user = await prisma.user.findFirstOrThrow({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findFirstOrThrow<T extends UserFindFirstOrThrowArgs>(args?: SelectSubset<T, UserFindFirstOrThrowArgs<ExtArgs>>): Prisma__UserClient<$Result.GetResult<Prisma.$UserPayload<ExtArgs>, T, "findFirstOrThrow", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Find zero or more Users that matches the filter.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {UserFindManyArgs} args - Arguments to filter and select certain fields only.
     * @example
     * // Get all Users
     * const users = await prisma.user.findMany()
     * 
     * // Get first 10 Users
     * const users = await prisma.user.findMany({ take: 10 })
     * 
     * // Only select the `id`
     * const userWithIdOnly = await prisma.user.findMany({ select: { id: true } })
     * 
     */
    findMany<T extends UserFindManyArgs>(args?: SelectSubset<T, UserFindManyArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$UserPayload<ExtArgs>, T, "findMany", GlobalOmitOptions>>

    /**
     * Create a User.
     * @param {UserCreateArgs} args - Arguments to create a User.
     * @example
     * // Create one User
     * const User = await prisma.user.create({
     *   data: {
     *     // ... data to create a User
     *   }
     * })
     * 
     */
    create<T extends UserCreateArgs>(args: SelectSubset<T, UserCreateArgs<ExtArgs>>): Prisma__UserClient<$Result.GetResult<Prisma.$UserPayload<ExtArgs>, T, "create", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Create many Users.
     * @param {UserCreateManyArgs} args - Arguments to create many Users.
     * @example
     * // Create many Users
     * const user = await prisma.user.createMany({
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     *     
     */
    createMany<T extends UserCreateManyArgs>(args?: SelectSubset<T, UserCreateManyArgs<ExtArgs>>): Prisma.PrismaPromise<BatchPayload>

    /**
     * Create many Users and returns the data saved in the database.
     * @param {UserCreateManyAndReturnArgs} args - Arguments to create many Users.
     * @example
     * // Create many Users
     * const user = await prisma.user.createManyAndReturn({
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * 
     * // Create many Users and only return the `id`
     * const userWithIdOnly = await prisma.user.createManyAndReturn({
     *   select: { id: true },
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * 
     */
    createManyAndReturn<T extends UserCreateManyAndReturnArgs>(args?: SelectSubset<T, UserCreateManyAndReturnArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$UserPayload<ExtArgs>, T, "createManyAndReturn", GlobalOmitOptions>>

    /**
     * Delete a User.
     * @param {UserDeleteArgs} args - Arguments to delete one User.
     * @example
     * // Delete one User
     * const User = await prisma.user.delete({
     *   where: {
     *     // ... filter to delete one User
     *   }
     * })
     * 
     */
    delete<T extends UserDeleteArgs>(args: SelectSubset<T, UserDeleteArgs<ExtArgs>>): Prisma__UserClient<$Result.GetResult<Prisma.$UserPayload<ExtArgs>, T, "delete", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Update one User.
     * @param {UserUpdateArgs} args - Arguments to update one User.
     * @example
     * // Update one User
     * const user = await prisma.user.update({
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: {
     *     // ... provide data here
     *   }
     * })
     * 
     */
    update<T extends UserUpdateArgs>(args: SelectSubset<T, UserUpdateArgs<ExtArgs>>): Prisma__UserClient<$Result.GetResult<Prisma.$UserPayload<ExtArgs>, T, "update", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Delete zero or more Users.
     * @param {UserDeleteManyArgs} args - Arguments to filter Users to delete.
     * @example
     * // Delete a few Users
     * const { count } = await prisma.user.deleteMany({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     * 
     */
    deleteMany<T extends UserDeleteManyArgs>(args?: SelectSubset<T, UserDeleteManyArgs<ExtArgs>>): Prisma.PrismaPromise<BatchPayload>

    /**
     * Update zero or more Users.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {UserUpdateManyArgs} args - Arguments to update one or more rows.
     * @example
     * // Update many Users
     * const user = await prisma.user.updateMany({
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: {
     *     // ... provide data here
     *   }
     * })
     * 
     */
    updateMany<T extends UserUpdateManyArgs>(args: SelectSubset<T, UserUpdateManyArgs<ExtArgs>>): Prisma.PrismaPromise<BatchPayload>

    /**
     * Update zero or more Users and returns the data updated in the database.
     * @param {UserUpdateManyAndReturnArgs} args - Arguments to update many Users.
     * @example
     * // Update many Users
     * const user = await prisma.user.updateManyAndReturn({
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * 
     * // Update zero or more Users and only return the `id`
     * const userWithIdOnly = await prisma.user.updateManyAndReturn({
     *   select: { id: true },
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * 
     */
    updateManyAndReturn<T extends UserUpdateManyAndReturnArgs>(args: SelectSubset<T, UserUpdateManyAndReturnArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$UserPayload<ExtArgs>, T, "updateManyAndReturn", GlobalOmitOptions>>

    /**
     * Create or update one User.
     * @param {UserUpsertArgs} args - Arguments to update or create a User.
     * @example
     * // Update or create a User
     * const user = await prisma.user.upsert({
     *   create: {
     *     // ... data to create a User
     *   },
     *   update: {
     *     // ... in case it already exists, update
     *   },
     *   where: {
     *     // ... the filter for the User we want to update
     *   }
     * })
     */
    upsert<T extends UserUpsertArgs>(args: SelectSubset<T, UserUpsertArgs<ExtArgs>>): Prisma__UserClient<$Result.GetResult<Prisma.$UserPayload<ExtArgs>, T, "upsert", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>


    /**
     * Count the number of Users.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {UserCountArgs} args - Arguments to filter Users to count.
     * @example
     * // Count the number of Users
     * const count = await prisma.user.count({
     *   where: {
     *     // ... the filter for the Users we want to count
     *   }
     * })
    **/
    count<T extends UserCountArgs>(
      args?: Subset<T, UserCountArgs>,
    ): Prisma.PrismaPromise<
      T extends $Utils.Record<'select', any>
        ? T['select'] extends true
          ? number
          : GetScalarType<T['select'], UserCountAggregateOutputType>
        : number
    >

    /**
     * Allows you to perform aggregations operations on a User.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {UserAggregateArgs} args - Select which aggregations you would like to apply and on what fields.
     * @example
     * // Ordered by age ascending
     * // Where email contains prisma.io
     * // Limited to the 10 users
     * const aggregations = await prisma.user.aggregate({
     *   _avg: {
     *     age: true,
     *   },
     *   where: {
     *     email: {
     *       contains: "prisma.io",
     *     },
     *   },
     *   orderBy: {
     *     age: "asc",
     *   },
     *   take: 10,
     * })
    **/
    aggregate<T extends UserAggregateArgs>(args: Subset<T, UserAggregateArgs>): Prisma.PrismaPromise<GetUserAggregateType<T>>

    /**
     * Group by User.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {UserGroupByArgs} args - Group by arguments.
     * @example
     * // Group by city, order by createdAt, get count
     * const result = await prisma.user.groupBy({
     *   by: ['city', 'createdAt'],
     *   orderBy: {
     *     createdAt: true
     *   },
     *   _count: {
     *     _all: true
     *   },
     * })
     * 
    **/
    groupBy<
      T extends UserGroupByArgs,
      HasSelectOrTake extends Or<
        Extends<'skip', Keys<T>>,
        Extends<'take', Keys<T>>
      >,
      OrderByArg extends True extends HasSelectOrTake
        ? { orderBy: UserGroupByArgs['orderBy'] }
        : { orderBy?: UserGroupByArgs['orderBy'] },
      OrderFields extends ExcludeUnderscoreKeys<Keys<MaybeTupleToUnion<T['orderBy']>>>,
      ByFields extends MaybeTupleToUnion<T['by']>,
      ByValid extends Has<ByFields, OrderFields>,
      HavingFields extends GetHavingFields<T['having']>,
      HavingValid extends Has<ByFields, HavingFields>,
      ByEmpty extends T['by'] extends never[] ? True : False,
      InputErrors extends ByEmpty extends True
      ? `Error: "by" must not be empty.`
      : HavingValid extends False
      ? {
          [P in HavingFields]: P extends ByFields
            ? never
            : P extends string
            ? `Error: Field "${P}" used in "having" needs to be provided in "by".`
            : [
                Error,
                'Field ',
                P,
                ` in "having" needs to be provided in "by"`,
              ]
        }[HavingFields]
      : 'take' extends Keys<T>
      ? 'orderBy' extends Keys<T>
        ? ByValid extends True
          ? {}
          : {
              [P in OrderFields]: P extends ByFields
                ? never
                : `Error: Field "${P}" in "orderBy" needs to be provided in "by"`
            }[OrderFields]
        : 'Error: If you provide "take", you also need to provide "orderBy"'
      : 'skip' extends Keys<T>
      ? 'orderBy' extends Keys<T>
        ? ByValid extends True
          ? {}
          : {
              [P in OrderFields]: P extends ByFields
                ? never
                : `Error: Field "${P}" in "orderBy" needs to be provided in "by"`
            }[OrderFields]
        : 'Error: If you provide "skip", you also need to provide "orderBy"'
      : ByValid extends True
      ? {}
      : {
          [P in OrderFields]: P extends ByFields
            ? never
            : `Error: Field "${P}" in "orderBy" needs to be provided in "by"`
        }[OrderFields]
    >(args: SubsetIntersection<T, UserGroupByArgs, OrderByArg> & InputErrors): {} extends InputErrors ? GetUserGroupByPayload<T> : Prisma.PrismaPromise<InputErrors>
  /**
   * Fields of the User model
   */
  readonly fields: UserFieldRefs;
  }

  /**
   * The delegate class that acts as a "Promise-like" for User.
   * Why is this prefixed with `Prisma__`?
   * Because we want to prevent naming conflicts as mentioned in
   * https://github.com/prisma/prisma-client-js/issues/707
   */
  export interface Prisma__UserClient<T, Null = never, ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs, GlobalOmitOptions = {}> extends Prisma.PrismaPromise<T> {
    readonly [Symbol.toStringTag]: "PrismaPromise"
    /**
     * Attaches callbacks for the resolution and/or rejection of the Promise.
     * @param onfulfilled The callback to execute when the Promise is resolved.
     * @param onrejected The callback to execute when the Promise is rejected.
     * @returns A Promise for the completion of which ever callback is executed.
     */
    then<TResult1 = T, TResult2 = never>(onfulfilled?: ((value: T) => TResult1 | PromiseLike<TResult1>) | undefined | null, onrejected?: ((reason: any) => TResult2 | PromiseLike<TResult2>) | undefined | null): $Utils.JsPromise<TResult1 | TResult2>
    /**
     * Attaches a callback for only the rejection of the Promise.
     * @param onrejected The callback to execute when the Promise is rejected.
     * @returns A Promise for the completion of the callback.
     */
    catch<TResult = never>(onrejected?: ((reason: any) => TResult | PromiseLike<TResult>) | undefined | null): $Utils.JsPromise<T | TResult>
    /**
     * Attaches a callback that is invoked when the Promise is settled (fulfilled or rejected). The
     * resolved value cannot be modified from the callback.
     * @param onfinally The callback to execute when the Promise is settled (fulfilled or rejected).
     * @returns A Promise for the completion of the callback.
     */
    finally(onfinally?: (() => void) | undefined | null): $Utils.JsPromise<T>
  }




  /**
   * Fields of the User model
   */
  interface UserFieldRefs {
    readonly id: FieldRef<"User", 'String'>
    readonly name: FieldRef<"User", 'String'>
    readonly email: FieldRef<"User", 'String'>
    readonly emailVerified: FieldRef<"User", 'DateTime'>
    readonly emailChangedAt: FieldRef<"User", 'DateTime'>
    readonly passwordHash: FieldRef<"User", 'String'>
    readonly deletedAt: FieldRef<"User", 'DateTime'>
    readonly emailHash: FieldRef<"User", 'String'>
    readonly limitsId: FieldRef<"User", 'String'>
    readonly role: FieldRef<"User", 'Role'>
    readonly features: FieldRef<"User", 'Feature[]'>
    readonly sharingBlockedAt: FieldRef<"User", 'DateTime'>
    readonly companyId: FieldRef<"User", 'String'>
    readonly employeeId: FieldRef<"User", 'String'>
    readonly deactivatedAt: FieldRef<"User", 'DateTime'>
    readonly createdAt: FieldRef<"User", 'DateTime'>
    readonly updatedAt: FieldRef<"User", 'DateTime'>
  }
    

  // Custom InputTypes
  /**
   * User findUnique
   */
  export type UserFindUniqueArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the User
     */
    select?: UserSelect<ExtArgs> | null
    /**
     * Omit specific fields from the User
     */
    omit?: UserOmit<ExtArgs> | null
    /**
     * Filter, which User to fetch.
     */
    where: UserWhereUniqueInput
  }

  /**
   * User findUniqueOrThrow
   */
  export type UserFindUniqueOrThrowArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the User
     */
    select?: UserSelect<ExtArgs> | null
    /**
     * Omit specific fields from the User
     */
    omit?: UserOmit<ExtArgs> | null
    /**
     * Filter, which User to fetch.
     */
    where: UserWhereUniqueInput
  }

  /**
   * User findFirst
   */
  export type UserFindFirstArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the User
     */
    select?: UserSelect<ExtArgs> | null
    /**
     * Omit specific fields from the User
     */
    omit?: UserOmit<ExtArgs> | null
    /**
     * Filter, which User to fetch.
     */
    where?: UserWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of Users to fetch.
     */
    orderBy?: UserOrderByWithRelationInput | UserOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for searching for Users.
     */
    cursor?: UserWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` Users from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` Users.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/distinct Distinct Docs}
     * 
     * Filter by unique combinations of Users.
     */
    distinct?: UserScalarFieldEnum | UserScalarFieldEnum[]
  }

  /**
   * User findFirstOrThrow
   */
  export type UserFindFirstOrThrowArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the User
     */
    select?: UserSelect<ExtArgs> | null
    /**
     * Omit specific fields from the User
     */
    omit?: UserOmit<ExtArgs> | null
    /**
     * Filter, which User to fetch.
     */
    where?: UserWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of Users to fetch.
     */
    orderBy?: UserOrderByWithRelationInput | UserOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for searching for Users.
     */
    cursor?: UserWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` Users from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` Users.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/distinct Distinct Docs}
     * 
     * Filter by unique combinations of Users.
     */
    distinct?: UserScalarFieldEnum | UserScalarFieldEnum[]
  }

  /**
   * User findMany
   */
  export type UserFindManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the User
     */
    select?: UserSelect<ExtArgs> | null
    /**
     * Omit specific fields from the User
     */
    omit?: UserOmit<ExtArgs> | null
    /**
     * Filter, which Users to fetch.
     */
    where?: UserWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of Users to fetch.
     */
    orderBy?: UserOrderByWithRelationInput | UserOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for listing Users.
     */
    cursor?: UserWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` Users from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` Users.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/distinct Distinct Docs}
     * 
     * Filter by unique combinations of Users.
     */
    distinct?: UserScalarFieldEnum | UserScalarFieldEnum[]
  }

  /**
   * User create
   */
  export type UserCreateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the User
     */
    select?: UserSelect<ExtArgs> | null
    /**
     * Omit specific fields from the User
     */
    omit?: UserOmit<ExtArgs> | null
    /**
     * The data needed to create a User.
     */
    data: XOR<UserCreateInput, UserUncheckedCreateInput>
  }

  /**
   * User createMany
   */
  export type UserCreateManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * The data used to create many Users.
     */
    data: UserCreateManyInput | UserCreateManyInput[]
    skipDuplicates?: boolean
  }

  /**
   * User createManyAndReturn
   */
  export type UserCreateManyAndReturnArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the User
     */
    select?: UserSelectCreateManyAndReturn<ExtArgs> | null
    /**
     * Omit specific fields from the User
     */
    omit?: UserOmit<ExtArgs> | null
    /**
     * The data used to create many Users.
     */
    data: UserCreateManyInput | UserCreateManyInput[]
    skipDuplicates?: boolean
  }

  /**
   * User update
   */
  export type UserUpdateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the User
     */
    select?: UserSelect<ExtArgs> | null
    /**
     * Omit specific fields from the User
     */
    omit?: UserOmit<ExtArgs> | null
    /**
     * The data needed to update a User.
     */
    data: XOR<UserUpdateInput, UserUncheckedUpdateInput>
    /**
     * Choose, which User to update.
     */
    where: UserWhereUniqueInput
  }

  /**
   * User updateMany
   */
  export type UserUpdateManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * The data used to update Users.
     */
    data: XOR<UserUpdateManyMutationInput, UserUncheckedUpdateManyInput>
    /**
     * Filter which Users to update
     */
    where?: UserWhereInput
    /**
     * Limit how many Users to update.
     */
    limit?: number
  }

  /**
   * User updateManyAndReturn
   */
  export type UserUpdateManyAndReturnArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the User
     */
    select?: UserSelectUpdateManyAndReturn<ExtArgs> | null
    /**
     * Omit specific fields from the User
     */
    omit?: UserOmit<ExtArgs> | null
    /**
     * The data used to update Users.
     */
    data: XOR<UserUpdateManyMutationInput, UserUncheckedUpdateManyInput>
    /**
     * Filter which Users to update
     */
    where?: UserWhereInput
    /**
     * Limit how many Users to update.
     */
    limit?: number
  }

  /**
   * User upsert
   */
  export type UserUpsertArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the User
     */
    select?: UserSelect<ExtArgs> | null
    /**
     * Omit specific fields from the User
     */
    omit?: UserOmit<ExtArgs> | null
    /**
     * The filter to search for the User to update in case it exists.
     */
    where: UserWhereUniqueInput
    /**
     * In case the User found by the `where` argument doesn't exist, create a new User with this data.
     */
    create: XOR<UserCreateInput, UserUncheckedCreateInput>
    /**
     * In case the User was found with the provided `where` argument, update it with this data.
     */
    update: XOR<UserUpdateInput, UserUncheckedUpdateInput>
  }

  /**
   * User delete
   */
  export type UserDeleteArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the User
     */
    select?: UserSelect<ExtArgs> | null
    /**
     * Omit specific fields from the User
     */
    omit?: UserOmit<ExtArgs> | null
    /**
     * Filter which User to delete.
     */
    where: UserWhereUniqueInput
  }

  /**
   * User deleteMany
   */
  export type UserDeleteManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Filter which Users to delete
     */
    where?: UserWhereInput
    /**
     * Limit how many Users to delete.
     */
    limit?: number
  }

  /**
   * User without action
   */
  export type UserDefaultArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the User
     */
    select?: UserSelect<ExtArgs> | null
    /**
     * Omit specific fields from the User
     */
    omit?: UserOmit<ExtArgs> | null
  }


  /**
   * Model Company
   */

  export type AggregateCompany = {
    _count: CompanyCountAggregateOutputType | null
    _min: CompanyMinAggregateOutputType | null
    _max: CompanyMaxAggregateOutputType | null
  }

  export type CompanyMinAggregateOutputType = {
    id: string | null
    ownerId: string | null
  }

  export type CompanyMaxAggregateOutputType = {
    id: string | null
    ownerId: string | null
  }

  export type CompanyCountAggregateOutputType = {
    id: number
    ownerId: number
    _all: number
  }


  export type CompanyMinAggregateInputType = {
    id?: true
    ownerId?: true
  }

  export type CompanyMaxAggregateInputType = {
    id?: true
    ownerId?: true
  }

  export type CompanyCountAggregateInputType = {
    id?: true
    ownerId?: true
    _all?: true
  }

  export type CompanyAggregateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Filter which Company to aggregate.
     */
    where?: CompanyWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of Companies to fetch.
     */
    orderBy?: CompanyOrderByWithRelationInput | CompanyOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the start position
     */
    cursor?: CompanyWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` Companies from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` Companies.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Count returned Companies
    **/
    _count?: true | CompanyCountAggregateInputType
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Select which fields to find the minimum value
    **/
    _min?: CompanyMinAggregateInputType
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Select which fields to find the maximum value
    **/
    _max?: CompanyMaxAggregateInputType
  }

  export type GetCompanyAggregateType<T extends CompanyAggregateArgs> = {
        [P in keyof T & keyof AggregateCompany]: P extends '_count' | 'count'
      ? T[P] extends true
        ? number
        : GetScalarType<T[P], AggregateCompany[P]>
      : GetScalarType<T[P], AggregateCompany[P]>
  }




  export type CompanyGroupByArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    where?: CompanyWhereInput
    orderBy?: CompanyOrderByWithAggregationInput | CompanyOrderByWithAggregationInput[]
    by: CompanyScalarFieldEnum[] | CompanyScalarFieldEnum
    having?: CompanyScalarWhereWithAggregatesInput
    take?: number
    skip?: number
    _count?: CompanyCountAggregateInputType | true
    _min?: CompanyMinAggregateInputType
    _max?: CompanyMaxAggregateInputType
  }

  export type CompanyGroupByOutputType = {
    id: string
    ownerId: string
    _count: CompanyCountAggregateOutputType | null
    _min: CompanyMinAggregateOutputType | null
    _max: CompanyMaxAggregateOutputType | null
  }

  type GetCompanyGroupByPayload<T extends CompanyGroupByArgs> = Prisma.PrismaPromise<
    Array<
      PickEnumerable<CompanyGroupByOutputType, T['by']> &
        {
          [P in ((keyof T) & (keyof CompanyGroupByOutputType))]: P extends '_count'
            ? T[P] extends boolean
              ? number
              : GetScalarType<T[P], CompanyGroupByOutputType[P]>
            : GetScalarType<T[P], CompanyGroupByOutputType[P]>
        }
      >
    >


  export type CompanySelect<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetSelect<{
    id?: boolean
    ownerId?: boolean
  }, ExtArgs["result"]["company"]>

  export type CompanySelectCreateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetSelect<{
    id?: boolean
    ownerId?: boolean
  }, ExtArgs["result"]["company"]>

  export type CompanySelectUpdateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetSelect<{
    id?: boolean
    ownerId?: boolean
  }, ExtArgs["result"]["company"]>

  export type CompanySelectScalar = {
    id?: boolean
    ownerId?: boolean
  }

  export type CompanyOmit<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetOmit<"id" | "ownerId", ExtArgs["result"]["company"]>

  export type $CompanyPayload<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    name: "Company"
    objects: {}
    scalars: $Extensions.GetPayloadResult<{
      /**
       * `Organization.id` of `api`.
       */
      id: string
      /**
       * The account that made the company. It never changes.
       */
      ownerId: string
    }, ExtArgs["result"]["company"]>
    composites: {}
  }

  type CompanyGetPayload<S extends boolean | null | undefined | CompanyDefaultArgs> = $Result.GetResult<Prisma.$CompanyPayload, S>

  type CompanyCountArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> =
    Omit<CompanyFindManyArgs, 'select' | 'include' | 'distinct' | 'omit'> & {
      select?: CompanyCountAggregateInputType | true
    }

  export interface CompanyDelegate<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs, GlobalOmitOptions = {}> {
    [K: symbol]: { types: Prisma.TypeMap<ExtArgs>['model']['Company'], meta: { name: 'Company' } }
    /**
     * Find zero or one Company that matches the filter.
     * @param {CompanyFindUniqueArgs} args - Arguments to find a Company
     * @example
     * // Get one Company
     * const company = await prisma.company.findUnique({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findUnique<T extends CompanyFindUniqueArgs>(args: SelectSubset<T, CompanyFindUniqueArgs<ExtArgs>>): Prisma__CompanyClient<$Result.GetResult<Prisma.$CompanyPayload<ExtArgs>, T, "findUnique", GlobalOmitOptions> | null, null, ExtArgs, GlobalOmitOptions>

    /**
     * Find one Company that matches the filter or throw an error with `error.code='P2025'`
     * if no matches were found.
     * @param {CompanyFindUniqueOrThrowArgs} args - Arguments to find a Company
     * @example
     * // Get one Company
     * const company = await prisma.company.findUniqueOrThrow({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findUniqueOrThrow<T extends CompanyFindUniqueOrThrowArgs>(args: SelectSubset<T, CompanyFindUniqueOrThrowArgs<ExtArgs>>): Prisma__CompanyClient<$Result.GetResult<Prisma.$CompanyPayload<ExtArgs>, T, "findUniqueOrThrow", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Find the first Company that matches the filter.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {CompanyFindFirstArgs} args - Arguments to find a Company
     * @example
     * // Get one Company
     * const company = await prisma.company.findFirst({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findFirst<T extends CompanyFindFirstArgs>(args?: SelectSubset<T, CompanyFindFirstArgs<ExtArgs>>): Prisma__CompanyClient<$Result.GetResult<Prisma.$CompanyPayload<ExtArgs>, T, "findFirst", GlobalOmitOptions> | null, null, ExtArgs, GlobalOmitOptions>

    /**
     * Find the first Company that matches the filter or
     * throw `PrismaKnownClientError` with `P2025` code if no matches were found.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {CompanyFindFirstOrThrowArgs} args - Arguments to find a Company
     * @example
     * // Get one Company
     * const company = await prisma.company.findFirstOrThrow({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findFirstOrThrow<T extends CompanyFindFirstOrThrowArgs>(args?: SelectSubset<T, CompanyFindFirstOrThrowArgs<ExtArgs>>): Prisma__CompanyClient<$Result.GetResult<Prisma.$CompanyPayload<ExtArgs>, T, "findFirstOrThrow", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Find zero or more Companies that matches the filter.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {CompanyFindManyArgs} args - Arguments to filter and select certain fields only.
     * @example
     * // Get all Companies
     * const companies = await prisma.company.findMany()
     * 
     * // Get first 10 Companies
     * const companies = await prisma.company.findMany({ take: 10 })
     * 
     * // Only select the `id`
     * const companyWithIdOnly = await prisma.company.findMany({ select: { id: true } })
     * 
     */
    findMany<T extends CompanyFindManyArgs>(args?: SelectSubset<T, CompanyFindManyArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$CompanyPayload<ExtArgs>, T, "findMany", GlobalOmitOptions>>

    /**
     * Create a Company.
     * @param {CompanyCreateArgs} args - Arguments to create a Company.
     * @example
     * // Create one Company
     * const Company = await prisma.company.create({
     *   data: {
     *     // ... data to create a Company
     *   }
     * })
     * 
     */
    create<T extends CompanyCreateArgs>(args: SelectSubset<T, CompanyCreateArgs<ExtArgs>>): Prisma__CompanyClient<$Result.GetResult<Prisma.$CompanyPayload<ExtArgs>, T, "create", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Create many Companies.
     * @param {CompanyCreateManyArgs} args - Arguments to create many Companies.
     * @example
     * // Create many Companies
     * const company = await prisma.company.createMany({
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     *     
     */
    createMany<T extends CompanyCreateManyArgs>(args?: SelectSubset<T, CompanyCreateManyArgs<ExtArgs>>): Prisma.PrismaPromise<BatchPayload>

    /**
     * Create many Companies and returns the data saved in the database.
     * @param {CompanyCreateManyAndReturnArgs} args - Arguments to create many Companies.
     * @example
     * // Create many Companies
     * const company = await prisma.company.createManyAndReturn({
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * 
     * // Create many Companies and only return the `id`
     * const companyWithIdOnly = await prisma.company.createManyAndReturn({
     *   select: { id: true },
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * 
     */
    createManyAndReturn<T extends CompanyCreateManyAndReturnArgs>(args?: SelectSubset<T, CompanyCreateManyAndReturnArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$CompanyPayload<ExtArgs>, T, "createManyAndReturn", GlobalOmitOptions>>

    /**
     * Delete a Company.
     * @param {CompanyDeleteArgs} args - Arguments to delete one Company.
     * @example
     * // Delete one Company
     * const Company = await prisma.company.delete({
     *   where: {
     *     // ... filter to delete one Company
     *   }
     * })
     * 
     */
    delete<T extends CompanyDeleteArgs>(args: SelectSubset<T, CompanyDeleteArgs<ExtArgs>>): Prisma__CompanyClient<$Result.GetResult<Prisma.$CompanyPayload<ExtArgs>, T, "delete", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Update one Company.
     * @param {CompanyUpdateArgs} args - Arguments to update one Company.
     * @example
     * // Update one Company
     * const company = await prisma.company.update({
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: {
     *     // ... provide data here
     *   }
     * })
     * 
     */
    update<T extends CompanyUpdateArgs>(args: SelectSubset<T, CompanyUpdateArgs<ExtArgs>>): Prisma__CompanyClient<$Result.GetResult<Prisma.$CompanyPayload<ExtArgs>, T, "update", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Delete zero or more Companies.
     * @param {CompanyDeleteManyArgs} args - Arguments to filter Companies to delete.
     * @example
     * // Delete a few Companies
     * const { count } = await prisma.company.deleteMany({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     * 
     */
    deleteMany<T extends CompanyDeleteManyArgs>(args?: SelectSubset<T, CompanyDeleteManyArgs<ExtArgs>>): Prisma.PrismaPromise<BatchPayload>

    /**
     * Update zero or more Companies.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {CompanyUpdateManyArgs} args - Arguments to update one or more rows.
     * @example
     * // Update many Companies
     * const company = await prisma.company.updateMany({
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: {
     *     // ... provide data here
     *   }
     * })
     * 
     */
    updateMany<T extends CompanyUpdateManyArgs>(args: SelectSubset<T, CompanyUpdateManyArgs<ExtArgs>>): Prisma.PrismaPromise<BatchPayload>

    /**
     * Update zero or more Companies and returns the data updated in the database.
     * @param {CompanyUpdateManyAndReturnArgs} args - Arguments to update many Companies.
     * @example
     * // Update many Companies
     * const company = await prisma.company.updateManyAndReturn({
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * 
     * // Update zero or more Companies and only return the `id`
     * const companyWithIdOnly = await prisma.company.updateManyAndReturn({
     *   select: { id: true },
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * 
     */
    updateManyAndReturn<T extends CompanyUpdateManyAndReturnArgs>(args: SelectSubset<T, CompanyUpdateManyAndReturnArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$CompanyPayload<ExtArgs>, T, "updateManyAndReturn", GlobalOmitOptions>>

    /**
     * Create or update one Company.
     * @param {CompanyUpsertArgs} args - Arguments to update or create a Company.
     * @example
     * // Update or create a Company
     * const company = await prisma.company.upsert({
     *   create: {
     *     // ... data to create a Company
     *   },
     *   update: {
     *     // ... in case it already exists, update
     *   },
     *   where: {
     *     // ... the filter for the Company we want to update
     *   }
     * })
     */
    upsert<T extends CompanyUpsertArgs>(args: SelectSubset<T, CompanyUpsertArgs<ExtArgs>>): Prisma__CompanyClient<$Result.GetResult<Prisma.$CompanyPayload<ExtArgs>, T, "upsert", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>


    /**
     * Count the number of Companies.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {CompanyCountArgs} args - Arguments to filter Companies to count.
     * @example
     * // Count the number of Companies
     * const count = await prisma.company.count({
     *   where: {
     *     // ... the filter for the Companies we want to count
     *   }
     * })
    **/
    count<T extends CompanyCountArgs>(
      args?: Subset<T, CompanyCountArgs>,
    ): Prisma.PrismaPromise<
      T extends $Utils.Record<'select', any>
        ? T['select'] extends true
          ? number
          : GetScalarType<T['select'], CompanyCountAggregateOutputType>
        : number
    >

    /**
     * Allows you to perform aggregations operations on a Company.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {CompanyAggregateArgs} args - Select which aggregations you would like to apply and on what fields.
     * @example
     * // Ordered by age ascending
     * // Where email contains prisma.io
     * // Limited to the 10 users
     * const aggregations = await prisma.user.aggregate({
     *   _avg: {
     *     age: true,
     *   },
     *   where: {
     *     email: {
     *       contains: "prisma.io",
     *     },
     *   },
     *   orderBy: {
     *     age: "asc",
     *   },
     *   take: 10,
     * })
    **/
    aggregate<T extends CompanyAggregateArgs>(args: Subset<T, CompanyAggregateArgs>): Prisma.PrismaPromise<GetCompanyAggregateType<T>>

    /**
     * Group by Company.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {CompanyGroupByArgs} args - Group by arguments.
     * @example
     * // Group by city, order by createdAt, get count
     * const result = await prisma.user.groupBy({
     *   by: ['city', 'createdAt'],
     *   orderBy: {
     *     createdAt: true
     *   },
     *   _count: {
     *     _all: true
     *   },
     * })
     * 
    **/
    groupBy<
      T extends CompanyGroupByArgs,
      HasSelectOrTake extends Or<
        Extends<'skip', Keys<T>>,
        Extends<'take', Keys<T>>
      >,
      OrderByArg extends True extends HasSelectOrTake
        ? { orderBy: CompanyGroupByArgs['orderBy'] }
        : { orderBy?: CompanyGroupByArgs['orderBy'] },
      OrderFields extends ExcludeUnderscoreKeys<Keys<MaybeTupleToUnion<T['orderBy']>>>,
      ByFields extends MaybeTupleToUnion<T['by']>,
      ByValid extends Has<ByFields, OrderFields>,
      HavingFields extends GetHavingFields<T['having']>,
      HavingValid extends Has<ByFields, HavingFields>,
      ByEmpty extends T['by'] extends never[] ? True : False,
      InputErrors extends ByEmpty extends True
      ? `Error: "by" must not be empty.`
      : HavingValid extends False
      ? {
          [P in HavingFields]: P extends ByFields
            ? never
            : P extends string
            ? `Error: Field "${P}" used in "having" needs to be provided in "by".`
            : [
                Error,
                'Field ',
                P,
                ` in "having" needs to be provided in "by"`,
              ]
        }[HavingFields]
      : 'take' extends Keys<T>
      ? 'orderBy' extends Keys<T>
        ? ByValid extends True
          ? {}
          : {
              [P in OrderFields]: P extends ByFields
                ? never
                : `Error: Field "${P}" in "orderBy" needs to be provided in "by"`
            }[OrderFields]
        : 'Error: If you provide "take", you also need to provide "orderBy"'
      : 'skip' extends Keys<T>
      ? 'orderBy' extends Keys<T>
        ? ByValid extends True
          ? {}
          : {
              [P in OrderFields]: P extends ByFields
                ? never
                : `Error: Field "${P}" in "orderBy" needs to be provided in "by"`
            }[OrderFields]
        : 'Error: If you provide "skip", you also need to provide "orderBy"'
      : ByValid extends True
      ? {}
      : {
          [P in OrderFields]: P extends ByFields
            ? never
            : `Error: Field "${P}" in "orderBy" needs to be provided in "by"`
        }[OrderFields]
    >(args: SubsetIntersection<T, CompanyGroupByArgs, OrderByArg> & InputErrors): {} extends InputErrors ? GetCompanyGroupByPayload<T> : Prisma.PrismaPromise<InputErrors>
  /**
   * Fields of the Company model
   */
  readonly fields: CompanyFieldRefs;
  }

  /**
   * The delegate class that acts as a "Promise-like" for Company.
   * Why is this prefixed with `Prisma__`?
   * Because we want to prevent naming conflicts as mentioned in
   * https://github.com/prisma/prisma-client-js/issues/707
   */
  export interface Prisma__CompanyClient<T, Null = never, ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs, GlobalOmitOptions = {}> extends Prisma.PrismaPromise<T> {
    readonly [Symbol.toStringTag]: "PrismaPromise"
    /**
     * Attaches callbacks for the resolution and/or rejection of the Promise.
     * @param onfulfilled The callback to execute when the Promise is resolved.
     * @param onrejected The callback to execute when the Promise is rejected.
     * @returns A Promise for the completion of which ever callback is executed.
     */
    then<TResult1 = T, TResult2 = never>(onfulfilled?: ((value: T) => TResult1 | PromiseLike<TResult1>) | undefined | null, onrejected?: ((reason: any) => TResult2 | PromiseLike<TResult2>) | undefined | null): $Utils.JsPromise<TResult1 | TResult2>
    /**
     * Attaches a callback for only the rejection of the Promise.
     * @param onrejected The callback to execute when the Promise is rejected.
     * @returns A Promise for the completion of the callback.
     */
    catch<TResult = never>(onrejected?: ((reason: any) => TResult | PromiseLike<TResult>) | undefined | null): $Utils.JsPromise<T | TResult>
    /**
     * Attaches a callback that is invoked when the Promise is settled (fulfilled or rejected). The
     * resolved value cannot be modified from the callback.
     * @param onfinally The callback to execute when the Promise is settled (fulfilled or rejected).
     * @returns A Promise for the completion of the callback.
     */
    finally(onfinally?: (() => void) | undefined | null): $Utils.JsPromise<T>
  }




  /**
   * Fields of the Company model
   */
  interface CompanyFieldRefs {
    readonly id: FieldRef<"Company", 'String'>
    readonly ownerId: FieldRef<"Company", 'String'>
  }
    

  // Custom InputTypes
  /**
   * Company findUnique
   */
  export type CompanyFindUniqueArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Company
     */
    select?: CompanySelect<ExtArgs> | null
    /**
     * Omit specific fields from the Company
     */
    omit?: CompanyOmit<ExtArgs> | null
    /**
     * Filter, which Company to fetch.
     */
    where: CompanyWhereUniqueInput
  }

  /**
   * Company findUniqueOrThrow
   */
  export type CompanyFindUniqueOrThrowArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Company
     */
    select?: CompanySelect<ExtArgs> | null
    /**
     * Omit specific fields from the Company
     */
    omit?: CompanyOmit<ExtArgs> | null
    /**
     * Filter, which Company to fetch.
     */
    where: CompanyWhereUniqueInput
  }

  /**
   * Company findFirst
   */
  export type CompanyFindFirstArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Company
     */
    select?: CompanySelect<ExtArgs> | null
    /**
     * Omit specific fields from the Company
     */
    omit?: CompanyOmit<ExtArgs> | null
    /**
     * Filter, which Company to fetch.
     */
    where?: CompanyWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of Companies to fetch.
     */
    orderBy?: CompanyOrderByWithRelationInput | CompanyOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for searching for Companies.
     */
    cursor?: CompanyWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` Companies from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` Companies.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/distinct Distinct Docs}
     * 
     * Filter by unique combinations of Companies.
     */
    distinct?: CompanyScalarFieldEnum | CompanyScalarFieldEnum[]
  }

  /**
   * Company findFirstOrThrow
   */
  export type CompanyFindFirstOrThrowArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Company
     */
    select?: CompanySelect<ExtArgs> | null
    /**
     * Omit specific fields from the Company
     */
    omit?: CompanyOmit<ExtArgs> | null
    /**
     * Filter, which Company to fetch.
     */
    where?: CompanyWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of Companies to fetch.
     */
    orderBy?: CompanyOrderByWithRelationInput | CompanyOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for searching for Companies.
     */
    cursor?: CompanyWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` Companies from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` Companies.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/distinct Distinct Docs}
     * 
     * Filter by unique combinations of Companies.
     */
    distinct?: CompanyScalarFieldEnum | CompanyScalarFieldEnum[]
  }

  /**
   * Company findMany
   */
  export type CompanyFindManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Company
     */
    select?: CompanySelect<ExtArgs> | null
    /**
     * Omit specific fields from the Company
     */
    omit?: CompanyOmit<ExtArgs> | null
    /**
     * Filter, which Companies to fetch.
     */
    where?: CompanyWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of Companies to fetch.
     */
    orderBy?: CompanyOrderByWithRelationInput | CompanyOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for listing Companies.
     */
    cursor?: CompanyWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` Companies from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` Companies.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/distinct Distinct Docs}
     * 
     * Filter by unique combinations of Companies.
     */
    distinct?: CompanyScalarFieldEnum | CompanyScalarFieldEnum[]
  }

  /**
   * Company create
   */
  export type CompanyCreateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Company
     */
    select?: CompanySelect<ExtArgs> | null
    /**
     * Omit specific fields from the Company
     */
    omit?: CompanyOmit<ExtArgs> | null
    /**
     * The data needed to create a Company.
     */
    data: XOR<CompanyCreateInput, CompanyUncheckedCreateInput>
  }

  /**
   * Company createMany
   */
  export type CompanyCreateManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * The data used to create many Companies.
     */
    data: CompanyCreateManyInput | CompanyCreateManyInput[]
    skipDuplicates?: boolean
  }

  /**
   * Company createManyAndReturn
   */
  export type CompanyCreateManyAndReturnArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Company
     */
    select?: CompanySelectCreateManyAndReturn<ExtArgs> | null
    /**
     * Omit specific fields from the Company
     */
    omit?: CompanyOmit<ExtArgs> | null
    /**
     * The data used to create many Companies.
     */
    data: CompanyCreateManyInput | CompanyCreateManyInput[]
    skipDuplicates?: boolean
  }

  /**
   * Company update
   */
  export type CompanyUpdateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Company
     */
    select?: CompanySelect<ExtArgs> | null
    /**
     * Omit specific fields from the Company
     */
    omit?: CompanyOmit<ExtArgs> | null
    /**
     * The data needed to update a Company.
     */
    data: XOR<CompanyUpdateInput, CompanyUncheckedUpdateInput>
    /**
     * Choose, which Company to update.
     */
    where: CompanyWhereUniqueInput
  }

  /**
   * Company updateMany
   */
  export type CompanyUpdateManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * The data used to update Companies.
     */
    data: XOR<CompanyUpdateManyMutationInput, CompanyUncheckedUpdateManyInput>
    /**
     * Filter which Companies to update
     */
    where?: CompanyWhereInput
    /**
     * Limit how many Companies to update.
     */
    limit?: number
  }

  /**
   * Company updateManyAndReturn
   */
  export type CompanyUpdateManyAndReturnArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Company
     */
    select?: CompanySelectUpdateManyAndReturn<ExtArgs> | null
    /**
     * Omit specific fields from the Company
     */
    omit?: CompanyOmit<ExtArgs> | null
    /**
     * The data used to update Companies.
     */
    data: XOR<CompanyUpdateManyMutationInput, CompanyUncheckedUpdateManyInput>
    /**
     * Filter which Companies to update
     */
    where?: CompanyWhereInput
    /**
     * Limit how many Companies to update.
     */
    limit?: number
  }

  /**
   * Company upsert
   */
  export type CompanyUpsertArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Company
     */
    select?: CompanySelect<ExtArgs> | null
    /**
     * Omit specific fields from the Company
     */
    omit?: CompanyOmit<ExtArgs> | null
    /**
     * The filter to search for the Company to update in case it exists.
     */
    where: CompanyWhereUniqueInput
    /**
     * In case the Company found by the `where` argument doesn't exist, create a new Company with this data.
     */
    create: XOR<CompanyCreateInput, CompanyUncheckedCreateInput>
    /**
     * In case the Company was found with the provided `where` argument, update it with this data.
     */
    update: XOR<CompanyUpdateInput, CompanyUncheckedUpdateInput>
  }

  /**
   * Company delete
   */
  export type CompanyDeleteArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Company
     */
    select?: CompanySelect<ExtArgs> | null
    /**
     * Omit specific fields from the Company
     */
    omit?: CompanyOmit<ExtArgs> | null
    /**
     * Filter which Company to delete.
     */
    where: CompanyWhereUniqueInput
  }

  /**
   * Company deleteMany
   */
  export type CompanyDeleteManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Filter which Companies to delete
     */
    where?: CompanyWhereInput
    /**
     * Limit how many Companies to delete.
     */
    limit?: number
  }

  /**
   * Company without action
   */
  export type CompanyDefaultArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Company
     */
    select?: CompanySelect<ExtArgs> | null
    /**
     * Omit specific fields from the Company
     */
    omit?: CompanyOmit<ExtArgs> | null
  }


  /**
   * Model CompanyInvitation
   */

  export type AggregateCompanyInvitation = {
    _count: CompanyInvitationCountAggregateOutputType | null
    _min: CompanyInvitationMinAggregateOutputType | null
    _max: CompanyInvitationMaxAggregateOutputType | null
  }

  export type CompanyInvitationMinAggregateOutputType = {
    id: string | null
    codeHash: string | null
    companyId: string | null
    companyName: string | null
    employeeId: string | null
    name: string | null
    email: string | null
    limitsId: string | null
    emailHash: string | null
    expiresAt: Date | null
    acceptedAt: Date | null
    revokedAt: Date | null
    createdAt: Date | null
  }

  export type CompanyInvitationMaxAggregateOutputType = {
    id: string | null
    codeHash: string | null
    companyId: string | null
    companyName: string | null
    employeeId: string | null
    name: string | null
    email: string | null
    limitsId: string | null
    emailHash: string | null
    expiresAt: Date | null
    acceptedAt: Date | null
    revokedAt: Date | null
    createdAt: Date | null
  }

  export type CompanyInvitationCountAggregateOutputType = {
    id: number
    codeHash: number
    companyId: number
    companyName: number
    employeeId: number
    name: number
    email: number
    limitsId: number
    emailHash: number
    expiresAt: number
    acceptedAt: number
    revokedAt: number
    createdAt: number
    _all: number
  }


  export type CompanyInvitationMinAggregateInputType = {
    id?: true
    codeHash?: true
    companyId?: true
    companyName?: true
    employeeId?: true
    name?: true
    email?: true
    limitsId?: true
    emailHash?: true
    expiresAt?: true
    acceptedAt?: true
    revokedAt?: true
    createdAt?: true
  }

  export type CompanyInvitationMaxAggregateInputType = {
    id?: true
    codeHash?: true
    companyId?: true
    companyName?: true
    employeeId?: true
    name?: true
    email?: true
    limitsId?: true
    emailHash?: true
    expiresAt?: true
    acceptedAt?: true
    revokedAt?: true
    createdAt?: true
  }

  export type CompanyInvitationCountAggregateInputType = {
    id?: true
    codeHash?: true
    companyId?: true
    companyName?: true
    employeeId?: true
    name?: true
    email?: true
    limitsId?: true
    emailHash?: true
    expiresAt?: true
    acceptedAt?: true
    revokedAt?: true
    createdAt?: true
    _all?: true
  }

  export type CompanyInvitationAggregateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Filter which CompanyInvitation to aggregate.
     */
    where?: CompanyInvitationWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of CompanyInvitations to fetch.
     */
    orderBy?: CompanyInvitationOrderByWithRelationInput | CompanyInvitationOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the start position
     */
    cursor?: CompanyInvitationWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` CompanyInvitations from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` CompanyInvitations.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Count returned CompanyInvitations
    **/
    _count?: true | CompanyInvitationCountAggregateInputType
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Select which fields to find the minimum value
    **/
    _min?: CompanyInvitationMinAggregateInputType
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Select which fields to find the maximum value
    **/
    _max?: CompanyInvitationMaxAggregateInputType
  }

  export type GetCompanyInvitationAggregateType<T extends CompanyInvitationAggregateArgs> = {
        [P in keyof T & keyof AggregateCompanyInvitation]: P extends '_count' | 'count'
      ? T[P] extends true
        ? number
        : GetScalarType<T[P], AggregateCompanyInvitation[P]>
      : GetScalarType<T[P], AggregateCompanyInvitation[P]>
  }




  export type CompanyInvitationGroupByArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    where?: CompanyInvitationWhereInput
    orderBy?: CompanyInvitationOrderByWithAggregationInput | CompanyInvitationOrderByWithAggregationInput[]
    by: CompanyInvitationScalarFieldEnum[] | CompanyInvitationScalarFieldEnum
    having?: CompanyInvitationScalarWhereWithAggregatesInput
    take?: number
    skip?: number
    _count?: CompanyInvitationCountAggregateInputType | true
    _min?: CompanyInvitationMinAggregateInputType
    _max?: CompanyInvitationMaxAggregateInputType
  }

  export type CompanyInvitationGroupByOutputType = {
    id: string
    codeHash: string
    companyId: string
    companyName: string
    employeeId: string
    name: string
    email: string
    limitsId: string
    emailHash: string
    expiresAt: Date
    acceptedAt: Date | null
    revokedAt: Date | null
    createdAt: Date
    _count: CompanyInvitationCountAggregateOutputType | null
    _min: CompanyInvitationMinAggregateOutputType | null
    _max: CompanyInvitationMaxAggregateOutputType | null
  }

  type GetCompanyInvitationGroupByPayload<T extends CompanyInvitationGroupByArgs> = Prisma.PrismaPromise<
    Array<
      PickEnumerable<CompanyInvitationGroupByOutputType, T['by']> &
        {
          [P in ((keyof T) & (keyof CompanyInvitationGroupByOutputType))]: P extends '_count'
            ? T[P] extends boolean
              ? number
              : GetScalarType<T[P], CompanyInvitationGroupByOutputType[P]>
            : GetScalarType<T[P], CompanyInvitationGroupByOutputType[P]>
        }
      >
    >


  export type CompanyInvitationSelect<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetSelect<{
    id?: boolean
    codeHash?: boolean
    companyId?: boolean
    companyName?: boolean
    employeeId?: boolean
    name?: boolean
    email?: boolean
    limitsId?: boolean
    emailHash?: boolean
    expiresAt?: boolean
    acceptedAt?: boolean
    revokedAt?: boolean
    createdAt?: boolean
  }, ExtArgs["result"]["companyInvitation"]>

  export type CompanyInvitationSelectCreateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetSelect<{
    id?: boolean
    codeHash?: boolean
    companyId?: boolean
    companyName?: boolean
    employeeId?: boolean
    name?: boolean
    email?: boolean
    limitsId?: boolean
    emailHash?: boolean
    expiresAt?: boolean
    acceptedAt?: boolean
    revokedAt?: boolean
    createdAt?: boolean
  }, ExtArgs["result"]["companyInvitation"]>

  export type CompanyInvitationSelectUpdateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetSelect<{
    id?: boolean
    codeHash?: boolean
    companyId?: boolean
    companyName?: boolean
    employeeId?: boolean
    name?: boolean
    email?: boolean
    limitsId?: boolean
    emailHash?: boolean
    expiresAt?: boolean
    acceptedAt?: boolean
    revokedAt?: boolean
    createdAt?: boolean
  }, ExtArgs["result"]["companyInvitation"]>

  export type CompanyInvitationSelectScalar = {
    id?: boolean
    codeHash?: boolean
    companyId?: boolean
    companyName?: boolean
    employeeId?: boolean
    name?: boolean
    email?: boolean
    limitsId?: boolean
    emailHash?: boolean
    expiresAt?: boolean
    acceptedAt?: boolean
    revokedAt?: boolean
    createdAt?: boolean
  }

  export type CompanyInvitationOmit<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetOmit<"id" | "codeHash" | "companyId" | "companyName" | "employeeId" | "name" | "email" | "limitsId" | "emailHash" | "expiresAt" | "acceptedAt" | "revokedAt" | "createdAt", ExtArgs["result"]["companyInvitation"]>

  export type $CompanyInvitationPayload<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    name: "CompanyInvitation"
    objects: {}
    scalars: $Extensions.GetPayloadResult<{
      id: string
      /**
       * SHA-256 of the secret of the link.
       * @DtoHide
       */
      codeHash: string
      companyId: string
      /**
       * Of the day it was sent, to show to the person. Empty, as the name and the
       * email, once the company or the account it made is deleted.
       */
      companyName: string
      employeeId: string
      name: string
      email: string
      /**
       * `limitsIdOf` the owner, and an HMAC of the email (`hashEmail`): the limits
       * count by these, so deleting the account does not start them anew.
       */
      limitsId: string
      /**
       * @DtoHide
       */
      emailHash: string
      expiresAt: Date
      acceptedAt: Date | null
      /**
       * Cancelled, or replaced by a newer one.
       */
      revokedAt: Date | null
      createdAt: Date
    }, ExtArgs["result"]["companyInvitation"]>
    composites: {}
  }

  type CompanyInvitationGetPayload<S extends boolean | null | undefined | CompanyInvitationDefaultArgs> = $Result.GetResult<Prisma.$CompanyInvitationPayload, S>

  type CompanyInvitationCountArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> =
    Omit<CompanyInvitationFindManyArgs, 'select' | 'include' | 'distinct' | 'omit'> & {
      select?: CompanyInvitationCountAggregateInputType | true
    }

  export interface CompanyInvitationDelegate<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs, GlobalOmitOptions = {}> {
    [K: symbol]: { types: Prisma.TypeMap<ExtArgs>['model']['CompanyInvitation'], meta: { name: 'CompanyInvitation' } }
    /**
     * Find zero or one CompanyInvitation that matches the filter.
     * @param {CompanyInvitationFindUniqueArgs} args - Arguments to find a CompanyInvitation
     * @example
     * // Get one CompanyInvitation
     * const companyInvitation = await prisma.companyInvitation.findUnique({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findUnique<T extends CompanyInvitationFindUniqueArgs>(args: SelectSubset<T, CompanyInvitationFindUniqueArgs<ExtArgs>>): Prisma__CompanyInvitationClient<$Result.GetResult<Prisma.$CompanyInvitationPayload<ExtArgs>, T, "findUnique", GlobalOmitOptions> | null, null, ExtArgs, GlobalOmitOptions>

    /**
     * Find one CompanyInvitation that matches the filter or throw an error with `error.code='P2025'`
     * if no matches were found.
     * @param {CompanyInvitationFindUniqueOrThrowArgs} args - Arguments to find a CompanyInvitation
     * @example
     * // Get one CompanyInvitation
     * const companyInvitation = await prisma.companyInvitation.findUniqueOrThrow({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findUniqueOrThrow<T extends CompanyInvitationFindUniqueOrThrowArgs>(args: SelectSubset<T, CompanyInvitationFindUniqueOrThrowArgs<ExtArgs>>): Prisma__CompanyInvitationClient<$Result.GetResult<Prisma.$CompanyInvitationPayload<ExtArgs>, T, "findUniqueOrThrow", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Find the first CompanyInvitation that matches the filter.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {CompanyInvitationFindFirstArgs} args - Arguments to find a CompanyInvitation
     * @example
     * // Get one CompanyInvitation
     * const companyInvitation = await prisma.companyInvitation.findFirst({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findFirst<T extends CompanyInvitationFindFirstArgs>(args?: SelectSubset<T, CompanyInvitationFindFirstArgs<ExtArgs>>): Prisma__CompanyInvitationClient<$Result.GetResult<Prisma.$CompanyInvitationPayload<ExtArgs>, T, "findFirst", GlobalOmitOptions> | null, null, ExtArgs, GlobalOmitOptions>

    /**
     * Find the first CompanyInvitation that matches the filter or
     * throw `PrismaKnownClientError` with `P2025` code if no matches were found.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {CompanyInvitationFindFirstOrThrowArgs} args - Arguments to find a CompanyInvitation
     * @example
     * // Get one CompanyInvitation
     * const companyInvitation = await prisma.companyInvitation.findFirstOrThrow({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findFirstOrThrow<T extends CompanyInvitationFindFirstOrThrowArgs>(args?: SelectSubset<T, CompanyInvitationFindFirstOrThrowArgs<ExtArgs>>): Prisma__CompanyInvitationClient<$Result.GetResult<Prisma.$CompanyInvitationPayload<ExtArgs>, T, "findFirstOrThrow", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Find zero or more CompanyInvitations that matches the filter.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {CompanyInvitationFindManyArgs} args - Arguments to filter and select certain fields only.
     * @example
     * // Get all CompanyInvitations
     * const companyInvitations = await prisma.companyInvitation.findMany()
     * 
     * // Get first 10 CompanyInvitations
     * const companyInvitations = await prisma.companyInvitation.findMany({ take: 10 })
     * 
     * // Only select the `id`
     * const companyInvitationWithIdOnly = await prisma.companyInvitation.findMany({ select: { id: true } })
     * 
     */
    findMany<T extends CompanyInvitationFindManyArgs>(args?: SelectSubset<T, CompanyInvitationFindManyArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$CompanyInvitationPayload<ExtArgs>, T, "findMany", GlobalOmitOptions>>

    /**
     * Create a CompanyInvitation.
     * @param {CompanyInvitationCreateArgs} args - Arguments to create a CompanyInvitation.
     * @example
     * // Create one CompanyInvitation
     * const CompanyInvitation = await prisma.companyInvitation.create({
     *   data: {
     *     // ... data to create a CompanyInvitation
     *   }
     * })
     * 
     */
    create<T extends CompanyInvitationCreateArgs>(args: SelectSubset<T, CompanyInvitationCreateArgs<ExtArgs>>): Prisma__CompanyInvitationClient<$Result.GetResult<Prisma.$CompanyInvitationPayload<ExtArgs>, T, "create", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Create many CompanyInvitations.
     * @param {CompanyInvitationCreateManyArgs} args - Arguments to create many CompanyInvitations.
     * @example
     * // Create many CompanyInvitations
     * const companyInvitation = await prisma.companyInvitation.createMany({
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     *     
     */
    createMany<T extends CompanyInvitationCreateManyArgs>(args?: SelectSubset<T, CompanyInvitationCreateManyArgs<ExtArgs>>): Prisma.PrismaPromise<BatchPayload>

    /**
     * Create many CompanyInvitations and returns the data saved in the database.
     * @param {CompanyInvitationCreateManyAndReturnArgs} args - Arguments to create many CompanyInvitations.
     * @example
     * // Create many CompanyInvitations
     * const companyInvitation = await prisma.companyInvitation.createManyAndReturn({
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * 
     * // Create many CompanyInvitations and only return the `id`
     * const companyInvitationWithIdOnly = await prisma.companyInvitation.createManyAndReturn({
     *   select: { id: true },
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * 
     */
    createManyAndReturn<T extends CompanyInvitationCreateManyAndReturnArgs>(args?: SelectSubset<T, CompanyInvitationCreateManyAndReturnArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$CompanyInvitationPayload<ExtArgs>, T, "createManyAndReturn", GlobalOmitOptions>>

    /**
     * Delete a CompanyInvitation.
     * @param {CompanyInvitationDeleteArgs} args - Arguments to delete one CompanyInvitation.
     * @example
     * // Delete one CompanyInvitation
     * const CompanyInvitation = await prisma.companyInvitation.delete({
     *   where: {
     *     // ... filter to delete one CompanyInvitation
     *   }
     * })
     * 
     */
    delete<T extends CompanyInvitationDeleteArgs>(args: SelectSubset<T, CompanyInvitationDeleteArgs<ExtArgs>>): Prisma__CompanyInvitationClient<$Result.GetResult<Prisma.$CompanyInvitationPayload<ExtArgs>, T, "delete", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Update one CompanyInvitation.
     * @param {CompanyInvitationUpdateArgs} args - Arguments to update one CompanyInvitation.
     * @example
     * // Update one CompanyInvitation
     * const companyInvitation = await prisma.companyInvitation.update({
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: {
     *     // ... provide data here
     *   }
     * })
     * 
     */
    update<T extends CompanyInvitationUpdateArgs>(args: SelectSubset<T, CompanyInvitationUpdateArgs<ExtArgs>>): Prisma__CompanyInvitationClient<$Result.GetResult<Prisma.$CompanyInvitationPayload<ExtArgs>, T, "update", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Delete zero or more CompanyInvitations.
     * @param {CompanyInvitationDeleteManyArgs} args - Arguments to filter CompanyInvitations to delete.
     * @example
     * // Delete a few CompanyInvitations
     * const { count } = await prisma.companyInvitation.deleteMany({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     * 
     */
    deleteMany<T extends CompanyInvitationDeleteManyArgs>(args?: SelectSubset<T, CompanyInvitationDeleteManyArgs<ExtArgs>>): Prisma.PrismaPromise<BatchPayload>

    /**
     * Update zero or more CompanyInvitations.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {CompanyInvitationUpdateManyArgs} args - Arguments to update one or more rows.
     * @example
     * // Update many CompanyInvitations
     * const companyInvitation = await prisma.companyInvitation.updateMany({
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: {
     *     // ... provide data here
     *   }
     * })
     * 
     */
    updateMany<T extends CompanyInvitationUpdateManyArgs>(args: SelectSubset<T, CompanyInvitationUpdateManyArgs<ExtArgs>>): Prisma.PrismaPromise<BatchPayload>

    /**
     * Update zero or more CompanyInvitations and returns the data updated in the database.
     * @param {CompanyInvitationUpdateManyAndReturnArgs} args - Arguments to update many CompanyInvitations.
     * @example
     * // Update many CompanyInvitations
     * const companyInvitation = await prisma.companyInvitation.updateManyAndReturn({
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * 
     * // Update zero or more CompanyInvitations and only return the `id`
     * const companyInvitationWithIdOnly = await prisma.companyInvitation.updateManyAndReturn({
     *   select: { id: true },
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * 
     */
    updateManyAndReturn<T extends CompanyInvitationUpdateManyAndReturnArgs>(args: SelectSubset<T, CompanyInvitationUpdateManyAndReturnArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$CompanyInvitationPayload<ExtArgs>, T, "updateManyAndReturn", GlobalOmitOptions>>

    /**
     * Create or update one CompanyInvitation.
     * @param {CompanyInvitationUpsertArgs} args - Arguments to update or create a CompanyInvitation.
     * @example
     * // Update or create a CompanyInvitation
     * const companyInvitation = await prisma.companyInvitation.upsert({
     *   create: {
     *     // ... data to create a CompanyInvitation
     *   },
     *   update: {
     *     // ... in case it already exists, update
     *   },
     *   where: {
     *     // ... the filter for the CompanyInvitation we want to update
     *   }
     * })
     */
    upsert<T extends CompanyInvitationUpsertArgs>(args: SelectSubset<T, CompanyInvitationUpsertArgs<ExtArgs>>): Prisma__CompanyInvitationClient<$Result.GetResult<Prisma.$CompanyInvitationPayload<ExtArgs>, T, "upsert", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>


    /**
     * Count the number of CompanyInvitations.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {CompanyInvitationCountArgs} args - Arguments to filter CompanyInvitations to count.
     * @example
     * // Count the number of CompanyInvitations
     * const count = await prisma.companyInvitation.count({
     *   where: {
     *     // ... the filter for the CompanyInvitations we want to count
     *   }
     * })
    **/
    count<T extends CompanyInvitationCountArgs>(
      args?: Subset<T, CompanyInvitationCountArgs>,
    ): Prisma.PrismaPromise<
      T extends $Utils.Record<'select', any>
        ? T['select'] extends true
          ? number
          : GetScalarType<T['select'], CompanyInvitationCountAggregateOutputType>
        : number
    >

    /**
     * Allows you to perform aggregations operations on a CompanyInvitation.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {CompanyInvitationAggregateArgs} args - Select which aggregations you would like to apply and on what fields.
     * @example
     * // Ordered by age ascending
     * // Where email contains prisma.io
     * // Limited to the 10 users
     * const aggregations = await prisma.user.aggregate({
     *   _avg: {
     *     age: true,
     *   },
     *   where: {
     *     email: {
     *       contains: "prisma.io",
     *     },
     *   },
     *   orderBy: {
     *     age: "asc",
     *   },
     *   take: 10,
     * })
    **/
    aggregate<T extends CompanyInvitationAggregateArgs>(args: Subset<T, CompanyInvitationAggregateArgs>): Prisma.PrismaPromise<GetCompanyInvitationAggregateType<T>>

    /**
     * Group by CompanyInvitation.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {CompanyInvitationGroupByArgs} args - Group by arguments.
     * @example
     * // Group by city, order by createdAt, get count
     * const result = await prisma.user.groupBy({
     *   by: ['city', 'createdAt'],
     *   orderBy: {
     *     createdAt: true
     *   },
     *   _count: {
     *     _all: true
     *   },
     * })
     * 
    **/
    groupBy<
      T extends CompanyInvitationGroupByArgs,
      HasSelectOrTake extends Or<
        Extends<'skip', Keys<T>>,
        Extends<'take', Keys<T>>
      >,
      OrderByArg extends True extends HasSelectOrTake
        ? { orderBy: CompanyInvitationGroupByArgs['orderBy'] }
        : { orderBy?: CompanyInvitationGroupByArgs['orderBy'] },
      OrderFields extends ExcludeUnderscoreKeys<Keys<MaybeTupleToUnion<T['orderBy']>>>,
      ByFields extends MaybeTupleToUnion<T['by']>,
      ByValid extends Has<ByFields, OrderFields>,
      HavingFields extends GetHavingFields<T['having']>,
      HavingValid extends Has<ByFields, HavingFields>,
      ByEmpty extends T['by'] extends never[] ? True : False,
      InputErrors extends ByEmpty extends True
      ? `Error: "by" must not be empty.`
      : HavingValid extends False
      ? {
          [P in HavingFields]: P extends ByFields
            ? never
            : P extends string
            ? `Error: Field "${P}" used in "having" needs to be provided in "by".`
            : [
                Error,
                'Field ',
                P,
                ` in "having" needs to be provided in "by"`,
              ]
        }[HavingFields]
      : 'take' extends Keys<T>
      ? 'orderBy' extends Keys<T>
        ? ByValid extends True
          ? {}
          : {
              [P in OrderFields]: P extends ByFields
                ? never
                : `Error: Field "${P}" in "orderBy" needs to be provided in "by"`
            }[OrderFields]
        : 'Error: If you provide "take", you also need to provide "orderBy"'
      : 'skip' extends Keys<T>
      ? 'orderBy' extends Keys<T>
        ? ByValid extends True
          ? {}
          : {
              [P in OrderFields]: P extends ByFields
                ? never
                : `Error: Field "${P}" in "orderBy" needs to be provided in "by"`
            }[OrderFields]
        : 'Error: If you provide "skip", you also need to provide "orderBy"'
      : ByValid extends True
      ? {}
      : {
          [P in OrderFields]: P extends ByFields
            ? never
            : `Error: Field "${P}" in "orderBy" needs to be provided in "by"`
        }[OrderFields]
    >(args: SubsetIntersection<T, CompanyInvitationGroupByArgs, OrderByArg> & InputErrors): {} extends InputErrors ? GetCompanyInvitationGroupByPayload<T> : Prisma.PrismaPromise<InputErrors>
  /**
   * Fields of the CompanyInvitation model
   */
  readonly fields: CompanyInvitationFieldRefs;
  }

  /**
   * The delegate class that acts as a "Promise-like" for CompanyInvitation.
   * Why is this prefixed with `Prisma__`?
   * Because we want to prevent naming conflicts as mentioned in
   * https://github.com/prisma/prisma-client-js/issues/707
   */
  export interface Prisma__CompanyInvitationClient<T, Null = never, ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs, GlobalOmitOptions = {}> extends Prisma.PrismaPromise<T> {
    readonly [Symbol.toStringTag]: "PrismaPromise"
    /**
     * Attaches callbacks for the resolution and/or rejection of the Promise.
     * @param onfulfilled The callback to execute when the Promise is resolved.
     * @param onrejected The callback to execute when the Promise is rejected.
     * @returns A Promise for the completion of which ever callback is executed.
     */
    then<TResult1 = T, TResult2 = never>(onfulfilled?: ((value: T) => TResult1 | PromiseLike<TResult1>) | undefined | null, onrejected?: ((reason: any) => TResult2 | PromiseLike<TResult2>) | undefined | null): $Utils.JsPromise<TResult1 | TResult2>
    /**
     * Attaches a callback for only the rejection of the Promise.
     * @param onrejected The callback to execute when the Promise is rejected.
     * @returns A Promise for the completion of the callback.
     */
    catch<TResult = never>(onrejected?: ((reason: any) => TResult | PromiseLike<TResult>) | undefined | null): $Utils.JsPromise<T | TResult>
    /**
     * Attaches a callback that is invoked when the Promise is settled (fulfilled or rejected). The
     * resolved value cannot be modified from the callback.
     * @param onfinally The callback to execute when the Promise is settled (fulfilled or rejected).
     * @returns A Promise for the completion of the callback.
     */
    finally(onfinally?: (() => void) | undefined | null): $Utils.JsPromise<T>
  }




  /**
   * Fields of the CompanyInvitation model
   */
  interface CompanyInvitationFieldRefs {
    readonly id: FieldRef<"CompanyInvitation", 'String'>
    readonly codeHash: FieldRef<"CompanyInvitation", 'String'>
    readonly companyId: FieldRef<"CompanyInvitation", 'String'>
    readonly companyName: FieldRef<"CompanyInvitation", 'String'>
    readonly employeeId: FieldRef<"CompanyInvitation", 'String'>
    readonly name: FieldRef<"CompanyInvitation", 'String'>
    readonly email: FieldRef<"CompanyInvitation", 'String'>
    readonly limitsId: FieldRef<"CompanyInvitation", 'String'>
    readonly emailHash: FieldRef<"CompanyInvitation", 'String'>
    readonly expiresAt: FieldRef<"CompanyInvitation", 'DateTime'>
    readonly acceptedAt: FieldRef<"CompanyInvitation", 'DateTime'>
    readonly revokedAt: FieldRef<"CompanyInvitation", 'DateTime'>
    readonly createdAt: FieldRef<"CompanyInvitation", 'DateTime'>
  }
    

  // Custom InputTypes
  /**
   * CompanyInvitation findUnique
   */
  export type CompanyInvitationFindUniqueArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the CompanyInvitation
     */
    select?: CompanyInvitationSelect<ExtArgs> | null
    /**
     * Omit specific fields from the CompanyInvitation
     */
    omit?: CompanyInvitationOmit<ExtArgs> | null
    /**
     * Filter, which CompanyInvitation to fetch.
     */
    where: CompanyInvitationWhereUniqueInput
  }

  /**
   * CompanyInvitation findUniqueOrThrow
   */
  export type CompanyInvitationFindUniqueOrThrowArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the CompanyInvitation
     */
    select?: CompanyInvitationSelect<ExtArgs> | null
    /**
     * Omit specific fields from the CompanyInvitation
     */
    omit?: CompanyInvitationOmit<ExtArgs> | null
    /**
     * Filter, which CompanyInvitation to fetch.
     */
    where: CompanyInvitationWhereUniqueInput
  }

  /**
   * CompanyInvitation findFirst
   */
  export type CompanyInvitationFindFirstArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the CompanyInvitation
     */
    select?: CompanyInvitationSelect<ExtArgs> | null
    /**
     * Omit specific fields from the CompanyInvitation
     */
    omit?: CompanyInvitationOmit<ExtArgs> | null
    /**
     * Filter, which CompanyInvitation to fetch.
     */
    where?: CompanyInvitationWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of CompanyInvitations to fetch.
     */
    orderBy?: CompanyInvitationOrderByWithRelationInput | CompanyInvitationOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for searching for CompanyInvitations.
     */
    cursor?: CompanyInvitationWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` CompanyInvitations from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` CompanyInvitations.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/distinct Distinct Docs}
     * 
     * Filter by unique combinations of CompanyInvitations.
     */
    distinct?: CompanyInvitationScalarFieldEnum | CompanyInvitationScalarFieldEnum[]
  }

  /**
   * CompanyInvitation findFirstOrThrow
   */
  export type CompanyInvitationFindFirstOrThrowArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the CompanyInvitation
     */
    select?: CompanyInvitationSelect<ExtArgs> | null
    /**
     * Omit specific fields from the CompanyInvitation
     */
    omit?: CompanyInvitationOmit<ExtArgs> | null
    /**
     * Filter, which CompanyInvitation to fetch.
     */
    where?: CompanyInvitationWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of CompanyInvitations to fetch.
     */
    orderBy?: CompanyInvitationOrderByWithRelationInput | CompanyInvitationOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for searching for CompanyInvitations.
     */
    cursor?: CompanyInvitationWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` CompanyInvitations from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` CompanyInvitations.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/distinct Distinct Docs}
     * 
     * Filter by unique combinations of CompanyInvitations.
     */
    distinct?: CompanyInvitationScalarFieldEnum | CompanyInvitationScalarFieldEnum[]
  }

  /**
   * CompanyInvitation findMany
   */
  export type CompanyInvitationFindManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the CompanyInvitation
     */
    select?: CompanyInvitationSelect<ExtArgs> | null
    /**
     * Omit specific fields from the CompanyInvitation
     */
    omit?: CompanyInvitationOmit<ExtArgs> | null
    /**
     * Filter, which CompanyInvitations to fetch.
     */
    where?: CompanyInvitationWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of CompanyInvitations to fetch.
     */
    orderBy?: CompanyInvitationOrderByWithRelationInput | CompanyInvitationOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for listing CompanyInvitations.
     */
    cursor?: CompanyInvitationWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` CompanyInvitations from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` CompanyInvitations.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/distinct Distinct Docs}
     * 
     * Filter by unique combinations of CompanyInvitations.
     */
    distinct?: CompanyInvitationScalarFieldEnum | CompanyInvitationScalarFieldEnum[]
  }

  /**
   * CompanyInvitation create
   */
  export type CompanyInvitationCreateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the CompanyInvitation
     */
    select?: CompanyInvitationSelect<ExtArgs> | null
    /**
     * Omit specific fields from the CompanyInvitation
     */
    omit?: CompanyInvitationOmit<ExtArgs> | null
    /**
     * The data needed to create a CompanyInvitation.
     */
    data: XOR<CompanyInvitationCreateInput, CompanyInvitationUncheckedCreateInput>
  }

  /**
   * CompanyInvitation createMany
   */
  export type CompanyInvitationCreateManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * The data used to create many CompanyInvitations.
     */
    data: CompanyInvitationCreateManyInput | CompanyInvitationCreateManyInput[]
    skipDuplicates?: boolean
  }

  /**
   * CompanyInvitation createManyAndReturn
   */
  export type CompanyInvitationCreateManyAndReturnArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the CompanyInvitation
     */
    select?: CompanyInvitationSelectCreateManyAndReturn<ExtArgs> | null
    /**
     * Omit specific fields from the CompanyInvitation
     */
    omit?: CompanyInvitationOmit<ExtArgs> | null
    /**
     * The data used to create many CompanyInvitations.
     */
    data: CompanyInvitationCreateManyInput | CompanyInvitationCreateManyInput[]
    skipDuplicates?: boolean
  }

  /**
   * CompanyInvitation update
   */
  export type CompanyInvitationUpdateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the CompanyInvitation
     */
    select?: CompanyInvitationSelect<ExtArgs> | null
    /**
     * Omit specific fields from the CompanyInvitation
     */
    omit?: CompanyInvitationOmit<ExtArgs> | null
    /**
     * The data needed to update a CompanyInvitation.
     */
    data: XOR<CompanyInvitationUpdateInput, CompanyInvitationUncheckedUpdateInput>
    /**
     * Choose, which CompanyInvitation to update.
     */
    where: CompanyInvitationWhereUniqueInput
  }

  /**
   * CompanyInvitation updateMany
   */
  export type CompanyInvitationUpdateManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * The data used to update CompanyInvitations.
     */
    data: XOR<CompanyInvitationUpdateManyMutationInput, CompanyInvitationUncheckedUpdateManyInput>
    /**
     * Filter which CompanyInvitations to update
     */
    where?: CompanyInvitationWhereInput
    /**
     * Limit how many CompanyInvitations to update.
     */
    limit?: number
  }

  /**
   * CompanyInvitation updateManyAndReturn
   */
  export type CompanyInvitationUpdateManyAndReturnArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the CompanyInvitation
     */
    select?: CompanyInvitationSelectUpdateManyAndReturn<ExtArgs> | null
    /**
     * Omit specific fields from the CompanyInvitation
     */
    omit?: CompanyInvitationOmit<ExtArgs> | null
    /**
     * The data used to update CompanyInvitations.
     */
    data: XOR<CompanyInvitationUpdateManyMutationInput, CompanyInvitationUncheckedUpdateManyInput>
    /**
     * Filter which CompanyInvitations to update
     */
    where?: CompanyInvitationWhereInput
    /**
     * Limit how many CompanyInvitations to update.
     */
    limit?: number
  }

  /**
   * CompanyInvitation upsert
   */
  export type CompanyInvitationUpsertArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the CompanyInvitation
     */
    select?: CompanyInvitationSelect<ExtArgs> | null
    /**
     * Omit specific fields from the CompanyInvitation
     */
    omit?: CompanyInvitationOmit<ExtArgs> | null
    /**
     * The filter to search for the CompanyInvitation to update in case it exists.
     */
    where: CompanyInvitationWhereUniqueInput
    /**
     * In case the CompanyInvitation found by the `where` argument doesn't exist, create a new CompanyInvitation with this data.
     */
    create: XOR<CompanyInvitationCreateInput, CompanyInvitationUncheckedCreateInput>
    /**
     * In case the CompanyInvitation was found with the provided `where` argument, update it with this data.
     */
    update: XOR<CompanyInvitationUpdateInput, CompanyInvitationUncheckedUpdateInput>
  }

  /**
   * CompanyInvitation delete
   */
  export type CompanyInvitationDeleteArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the CompanyInvitation
     */
    select?: CompanyInvitationSelect<ExtArgs> | null
    /**
     * Omit specific fields from the CompanyInvitation
     */
    omit?: CompanyInvitationOmit<ExtArgs> | null
    /**
     * Filter which CompanyInvitation to delete.
     */
    where: CompanyInvitationWhereUniqueInput
  }

  /**
   * CompanyInvitation deleteMany
   */
  export type CompanyInvitationDeleteManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Filter which CompanyInvitations to delete
     */
    where?: CompanyInvitationWhereInput
    /**
     * Limit how many CompanyInvitations to delete.
     */
    limit?: number
  }

  /**
   * CompanyInvitation without action
   */
  export type CompanyInvitationDefaultArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the CompanyInvitation
     */
    select?: CompanyInvitationSelect<ExtArgs> | null
    /**
     * Omit specific fields from the CompanyInvitation
     */
    omit?: CompanyInvitationOmit<ExtArgs> | null
  }


  /**
   * Model UnconfirmedAccounts
   */

  export type AggregateUnconfirmedAccounts = {
    _count: UnconfirmedAccountsCountAggregateOutputType | null
    _avg: UnconfirmedAccountsAvgAggregateOutputType | null
    _sum: UnconfirmedAccountsSumAggregateOutputType | null
    _min: UnconfirmedAccountsMinAggregateOutputType | null
    _max: UnconfirmedAccountsMaxAggregateOutputType | null
  }

  export type UnconfirmedAccountsAvgAggregateOutputType = {
    count: number | null
  }

  export type UnconfirmedAccountsSumAggregateOutputType = {
    count: number | null
  }

  export type UnconfirmedAccountsMinAggregateOutputType = {
    day: Date | null
    count: number | null
  }

  export type UnconfirmedAccountsMaxAggregateOutputType = {
    day: Date | null
    count: number | null
  }

  export type UnconfirmedAccountsCountAggregateOutputType = {
    day: number
    count: number
    _all: number
  }


  export type UnconfirmedAccountsAvgAggregateInputType = {
    count?: true
  }

  export type UnconfirmedAccountsSumAggregateInputType = {
    count?: true
  }

  export type UnconfirmedAccountsMinAggregateInputType = {
    day?: true
    count?: true
  }

  export type UnconfirmedAccountsMaxAggregateInputType = {
    day?: true
    count?: true
  }

  export type UnconfirmedAccountsCountAggregateInputType = {
    day?: true
    count?: true
    _all?: true
  }

  export type UnconfirmedAccountsAggregateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Filter which UnconfirmedAccounts to aggregate.
     */
    where?: UnconfirmedAccountsWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of UnconfirmedAccounts to fetch.
     */
    orderBy?: UnconfirmedAccountsOrderByWithRelationInput | UnconfirmedAccountsOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the start position
     */
    cursor?: UnconfirmedAccountsWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` UnconfirmedAccounts from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` UnconfirmedAccounts.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Count returned UnconfirmedAccounts
    **/
    _count?: true | UnconfirmedAccountsCountAggregateInputType
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Select which fields to average
    **/
    _avg?: UnconfirmedAccountsAvgAggregateInputType
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Select which fields to sum
    **/
    _sum?: UnconfirmedAccountsSumAggregateInputType
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Select which fields to find the minimum value
    **/
    _min?: UnconfirmedAccountsMinAggregateInputType
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Select which fields to find the maximum value
    **/
    _max?: UnconfirmedAccountsMaxAggregateInputType
  }

  export type GetUnconfirmedAccountsAggregateType<T extends UnconfirmedAccountsAggregateArgs> = {
        [P in keyof T & keyof AggregateUnconfirmedAccounts]: P extends '_count' | 'count'
      ? T[P] extends true
        ? number
        : GetScalarType<T[P], AggregateUnconfirmedAccounts[P]>
      : GetScalarType<T[P], AggregateUnconfirmedAccounts[P]>
  }




  export type UnconfirmedAccountsGroupByArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    where?: UnconfirmedAccountsWhereInput
    orderBy?: UnconfirmedAccountsOrderByWithAggregationInput | UnconfirmedAccountsOrderByWithAggregationInput[]
    by: UnconfirmedAccountsScalarFieldEnum[] | UnconfirmedAccountsScalarFieldEnum
    having?: UnconfirmedAccountsScalarWhereWithAggregatesInput
    take?: number
    skip?: number
    _count?: UnconfirmedAccountsCountAggregateInputType | true
    _avg?: UnconfirmedAccountsAvgAggregateInputType
    _sum?: UnconfirmedAccountsSumAggregateInputType
    _min?: UnconfirmedAccountsMinAggregateInputType
    _max?: UnconfirmedAccountsMaxAggregateInputType
  }

  export type UnconfirmedAccountsGroupByOutputType = {
    day: Date
    count: number
    _count: UnconfirmedAccountsCountAggregateOutputType | null
    _avg: UnconfirmedAccountsAvgAggregateOutputType | null
    _sum: UnconfirmedAccountsSumAggregateOutputType | null
    _min: UnconfirmedAccountsMinAggregateOutputType | null
    _max: UnconfirmedAccountsMaxAggregateOutputType | null
  }

  type GetUnconfirmedAccountsGroupByPayload<T extends UnconfirmedAccountsGroupByArgs> = Prisma.PrismaPromise<
    Array<
      PickEnumerable<UnconfirmedAccountsGroupByOutputType, T['by']> &
        {
          [P in ((keyof T) & (keyof UnconfirmedAccountsGroupByOutputType))]: P extends '_count'
            ? T[P] extends boolean
              ? number
              : GetScalarType<T[P], UnconfirmedAccountsGroupByOutputType[P]>
            : GetScalarType<T[P], UnconfirmedAccountsGroupByOutputType[P]>
        }
      >
    >


  export type UnconfirmedAccountsSelect<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetSelect<{
    day?: boolean
    count?: boolean
  }, ExtArgs["result"]["unconfirmedAccounts"]>

  export type UnconfirmedAccountsSelectCreateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetSelect<{
    day?: boolean
    count?: boolean
  }, ExtArgs["result"]["unconfirmedAccounts"]>

  export type UnconfirmedAccountsSelectUpdateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetSelect<{
    day?: boolean
    count?: boolean
  }, ExtArgs["result"]["unconfirmedAccounts"]>

  export type UnconfirmedAccountsSelectScalar = {
    day?: boolean
    count?: boolean
  }

  export type UnconfirmedAccountsOmit<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetOmit<"day" | "count", ExtArgs["result"]["unconfirmedAccounts"]>

  export type $UnconfirmedAccountsPayload<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    name: "UnconfirmedAccounts"
    objects: {}
    scalars: $Extensions.GetPayloadResult<{
      /**
       * In UTC.
       */
      day: Date
      count: number
    }, ExtArgs["result"]["unconfirmedAccounts"]>
    composites: {}
  }

  type UnconfirmedAccountsGetPayload<S extends boolean | null | undefined | UnconfirmedAccountsDefaultArgs> = $Result.GetResult<Prisma.$UnconfirmedAccountsPayload, S>

  type UnconfirmedAccountsCountArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> =
    Omit<UnconfirmedAccountsFindManyArgs, 'select' | 'include' | 'distinct' | 'omit'> & {
      select?: UnconfirmedAccountsCountAggregateInputType | true
    }

  export interface UnconfirmedAccountsDelegate<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs, GlobalOmitOptions = {}> {
    [K: symbol]: { types: Prisma.TypeMap<ExtArgs>['model']['UnconfirmedAccounts'], meta: { name: 'UnconfirmedAccounts' } }
    /**
     * Find zero or one UnconfirmedAccounts that matches the filter.
     * @param {UnconfirmedAccountsFindUniqueArgs} args - Arguments to find a UnconfirmedAccounts
     * @example
     * // Get one UnconfirmedAccounts
     * const unconfirmedAccounts = await prisma.unconfirmedAccounts.findUnique({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findUnique<T extends UnconfirmedAccountsFindUniqueArgs>(args: SelectSubset<T, UnconfirmedAccountsFindUniqueArgs<ExtArgs>>): Prisma__UnconfirmedAccountsClient<$Result.GetResult<Prisma.$UnconfirmedAccountsPayload<ExtArgs>, T, "findUnique", GlobalOmitOptions> | null, null, ExtArgs, GlobalOmitOptions>

    /**
     * Find one UnconfirmedAccounts that matches the filter or throw an error with `error.code='P2025'`
     * if no matches were found.
     * @param {UnconfirmedAccountsFindUniqueOrThrowArgs} args - Arguments to find a UnconfirmedAccounts
     * @example
     * // Get one UnconfirmedAccounts
     * const unconfirmedAccounts = await prisma.unconfirmedAccounts.findUniqueOrThrow({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findUniqueOrThrow<T extends UnconfirmedAccountsFindUniqueOrThrowArgs>(args: SelectSubset<T, UnconfirmedAccountsFindUniqueOrThrowArgs<ExtArgs>>): Prisma__UnconfirmedAccountsClient<$Result.GetResult<Prisma.$UnconfirmedAccountsPayload<ExtArgs>, T, "findUniqueOrThrow", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Find the first UnconfirmedAccounts that matches the filter.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {UnconfirmedAccountsFindFirstArgs} args - Arguments to find a UnconfirmedAccounts
     * @example
     * // Get one UnconfirmedAccounts
     * const unconfirmedAccounts = await prisma.unconfirmedAccounts.findFirst({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findFirst<T extends UnconfirmedAccountsFindFirstArgs>(args?: SelectSubset<T, UnconfirmedAccountsFindFirstArgs<ExtArgs>>): Prisma__UnconfirmedAccountsClient<$Result.GetResult<Prisma.$UnconfirmedAccountsPayload<ExtArgs>, T, "findFirst", GlobalOmitOptions> | null, null, ExtArgs, GlobalOmitOptions>

    /**
     * Find the first UnconfirmedAccounts that matches the filter or
     * throw `PrismaKnownClientError` with `P2025` code if no matches were found.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {UnconfirmedAccountsFindFirstOrThrowArgs} args - Arguments to find a UnconfirmedAccounts
     * @example
     * // Get one UnconfirmedAccounts
     * const unconfirmedAccounts = await prisma.unconfirmedAccounts.findFirstOrThrow({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findFirstOrThrow<T extends UnconfirmedAccountsFindFirstOrThrowArgs>(args?: SelectSubset<T, UnconfirmedAccountsFindFirstOrThrowArgs<ExtArgs>>): Prisma__UnconfirmedAccountsClient<$Result.GetResult<Prisma.$UnconfirmedAccountsPayload<ExtArgs>, T, "findFirstOrThrow", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Find zero or more UnconfirmedAccounts that matches the filter.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {UnconfirmedAccountsFindManyArgs} args - Arguments to filter and select certain fields only.
     * @example
     * // Get all UnconfirmedAccounts
     * const unconfirmedAccounts = await prisma.unconfirmedAccounts.findMany()
     * 
     * // Get first 10 UnconfirmedAccounts
     * const unconfirmedAccounts = await prisma.unconfirmedAccounts.findMany({ take: 10 })
     * 
     * // Only select the `day`
     * const unconfirmedAccountsWithDayOnly = await prisma.unconfirmedAccounts.findMany({ select: { day: true } })
     * 
     */
    findMany<T extends UnconfirmedAccountsFindManyArgs>(args?: SelectSubset<T, UnconfirmedAccountsFindManyArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$UnconfirmedAccountsPayload<ExtArgs>, T, "findMany", GlobalOmitOptions>>

    /**
     * Create a UnconfirmedAccounts.
     * @param {UnconfirmedAccountsCreateArgs} args - Arguments to create a UnconfirmedAccounts.
     * @example
     * // Create one UnconfirmedAccounts
     * const UnconfirmedAccounts = await prisma.unconfirmedAccounts.create({
     *   data: {
     *     // ... data to create a UnconfirmedAccounts
     *   }
     * })
     * 
     */
    create<T extends UnconfirmedAccountsCreateArgs>(args: SelectSubset<T, UnconfirmedAccountsCreateArgs<ExtArgs>>): Prisma__UnconfirmedAccountsClient<$Result.GetResult<Prisma.$UnconfirmedAccountsPayload<ExtArgs>, T, "create", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Create many UnconfirmedAccounts.
     * @param {UnconfirmedAccountsCreateManyArgs} args - Arguments to create many UnconfirmedAccounts.
     * @example
     * // Create many UnconfirmedAccounts
     * const unconfirmedAccounts = await prisma.unconfirmedAccounts.createMany({
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     *     
     */
    createMany<T extends UnconfirmedAccountsCreateManyArgs>(args?: SelectSubset<T, UnconfirmedAccountsCreateManyArgs<ExtArgs>>): Prisma.PrismaPromise<BatchPayload>

    /**
     * Create many UnconfirmedAccounts and returns the data saved in the database.
     * @param {UnconfirmedAccountsCreateManyAndReturnArgs} args - Arguments to create many UnconfirmedAccounts.
     * @example
     * // Create many UnconfirmedAccounts
     * const unconfirmedAccounts = await prisma.unconfirmedAccounts.createManyAndReturn({
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * 
     * // Create many UnconfirmedAccounts and only return the `day`
     * const unconfirmedAccountsWithDayOnly = await prisma.unconfirmedAccounts.createManyAndReturn({
     *   select: { day: true },
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * 
     */
    createManyAndReturn<T extends UnconfirmedAccountsCreateManyAndReturnArgs>(args?: SelectSubset<T, UnconfirmedAccountsCreateManyAndReturnArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$UnconfirmedAccountsPayload<ExtArgs>, T, "createManyAndReturn", GlobalOmitOptions>>

    /**
     * Delete a UnconfirmedAccounts.
     * @param {UnconfirmedAccountsDeleteArgs} args - Arguments to delete one UnconfirmedAccounts.
     * @example
     * // Delete one UnconfirmedAccounts
     * const UnconfirmedAccounts = await prisma.unconfirmedAccounts.delete({
     *   where: {
     *     // ... filter to delete one UnconfirmedAccounts
     *   }
     * })
     * 
     */
    delete<T extends UnconfirmedAccountsDeleteArgs>(args: SelectSubset<T, UnconfirmedAccountsDeleteArgs<ExtArgs>>): Prisma__UnconfirmedAccountsClient<$Result.GetResult<Prisma.$UnconfirmedAccountsPayload<ExtArgs>, T, "delete", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Update one UnconfirmedAccounts.
     * @param {UnconfirmedAccountsUpdateArgs} args - Arguments to update one UnconfirmedAccounts.
     * @example
     * // Update one UnconfirmedAccounts
     * const unconfirmedAccounts = await prisma.unconfirmedAccounts.update({
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: {
     *     // ... provide data here
     *   }
     * })
     * 
     */
    update<T extends UnconfirmedAccountsUpdateArgs>(args: SelectSubset<T, UnconfirmedAccountsUpdateArgs<ExtArgs>>): Prisma__UnconfirmedAccountsClient<$Result.GetResult<Prisma.$UnconfirmedAccountsPayload<ExtArgs>, T, "update", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Delete zero or more UnconfirmedAccounts.
     * @param {UnconfirmedAccountsDeleteManyArgs} args - Arguments to filter UnconfirmedAccounts to delete.
     * @example
     * // Delete a few UnconfirmedAccounts
     * const { count } = await prisma.unconfirmedAccounts.deleteMany({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     * 
     */
    deleteMany<T extends UnconfirmedAccountsDeleteManyArgs>(args?: SelectSubset<T, UnconfirmedAccountsDeleteManyArgs<ExtArgs>>): Prisma.PrismaPromise<BatchPayload>

    /**
     * Update zero or more UnconfirmedAccounts.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {UnconfirmedAccountsUpdateManyArgs} args - Arguments to update one or more rows.
     * @example
     * // Update many UnconfirmedAccounts
     * const unconfirmedAccounts = await prisma.unconfirmedAccounts.updateMany({
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: {
     *     // ... provide data here
     *   }
     * })
     * 
     */
    updateMany<T extends UnconfirmedAccountsUpdateManyArgs>(args: SelectSubset<T, UnconfirmedAccountsUpdateManyArgs<ExtArgs>>): Prisma.PrismaPromise<BatchPayload>

    /**
     * Update zero or more UnconfirmedAccounts and returns the data updated in the database.
     * @param {UnconfirmedAccountsUpdateManyAndReturnArgs} args - Arguments to update many UnconfirmedAccounts.
     * @example
     * // Update many UnconfirmedAccounts
     * const unconfirmedAccounts = await prisma.unconfirmedAccounts.updateManyAndReturn({
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * 
     * // Update zero or more UnconfirmedAccounts and only return the `day`
     * const unconfirmedAccountsWithDayOnly = await prisma.unconfirmedAccounts.updateManyAndReturn({
     *   select: { day: true },
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * 
     */
    updateManyAndReturn<T extends UnconfirmedAccountsUpdateManyAndReturnArgs>(args: SelectSubset<T, UnconfirmedAccountsUpdateManyAndReturnArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$UnconfirmedAccountsPayload<ExtArgs>, T, "updateManyAndReturn", GlobalOmitOptions>>

    /**
     * Create or update one UnconfirmedAccounts.
     * @param {UnconfirmedAccountsUpsertArgs} args - Arguments to update or create a UnconfirmedAccounts.
     * @example
     * // Update or create a UnconfirmedAccounts
     * const unconfirmedAccounts = await prisma.unconfirmedAccounts.upsert({
     *   create: {
     *     // ... data to create a UnconfirmedAccounts
     *   },
     *   update: {
     *     // ... in case it already exists, update
     *   },
     *   where: {
     *     // ... the filter for the UnconfirmedAccounts we want to update
     *   }
     * })
     */
    upsert<T extends UnconfirmedAccountsUpsertArgs>(args: SelectSubset<T, UnconfirmedAccountsUpsertArgs<ExtArgs>>): Prisma__UnconfirmedAccountsClient<$Result.GetResult<Prisma.$UnconfirmedAccountsPayload<ExtArgs>, T, "upsert", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>


    /**
     * Count the number of UnconfirmedAccounts.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {UnconfirmedAccountsCountArgs} args - Arguments to filter UnconfirmedAccounts to count.
     * @example
     * // Count the number of UnconfirmedAccounts
     * const count = await prisma.unconfirmedAccounts.count({
     *   where: {
     *     // ... the filter for the UnconfirmedAccounts we want to count
     *   }
     * })
    **/
    count<T extends UnconfirmedAccountsCountArgs>(
      args?: Subset<T, UnconfirmedAccountsCountArgs>,
    ): Prisma.PrismaPromise<
      T extends $Utils.Record<'select', any>
        ? T['select'] extends true
          ? number
          : GetScalarType<T['select'], UnconfirmedAccountsCountAggregateOutputType>
        : number
    >

    /**
     * Allows you to perform aggregations operations on a UnconfirmedAccounts.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {UnconfirmedAccountsAggregateArgs} args - Select which aggregations you would like to apply and on what fields.
     * @example
     * // Ordered by age ascending
     * // Where email contains prisma.io
     * // Limited to the 10 users
     * const aggregations = await prisma.user.aggregate({
     *   _avg: {
     *     age: true,
     *   },
     *   where: {
     *     email: {
     *       contains: "prisma.io",
     *     },
     *   },
     *   orderBy: {
     *     age: "asc",
     *   },
     *   take: 10,
     * })
    **/
    aggregate<T extends UnconfirmedAccountsAggregateArgs>(args: Subset<T, UnconfirmedAccountsAggregateArgs>): Prisma.PrismaPromise<GetUnconfirmedAccountsAggregateType<T>>

    /**
     * Group by UnconfirmedAccounts.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {UnconfirmedAccountsGroupByArgs} args - Group by arguments.
     * @example
     * // Group by city, order by createdAt, get count
     * const result = await prisma.user.groupBy({
     *   by: ['city', 'createdAt'],
     *   orderBy: {
     *     createdAt: true
     *   },
     *   _count: {
     *     _all: true
     *   },
     * })
     * 
    **/
    groupBy<
      T extends UnconfirmedAccountsGroupByArgs,
      HasSelectOrTake extends Or<
        Extends<'skip', Keys<T>>,
        Extends<'take', Keys<T>>
      >,
      OrderByArg extends True extends HasSelectOrTake
        ? { orderBy: UnconfirmedAccountsGroupByArgs['orderBy'] }
        : { orderBy?: UnconfirmedAccountsGroupByArgs['orderBy'] },
      OrderFields extends ExcludeUnderscoreKeys<Keys<MaybeTupleToUnion<T['orderBy']>>>,
      ByFields extends MaybeTupleToUnion<T['by']>,
      ByValid extends Has<ByFields, OrderFields>,
      HavingFields extends GetHavingFields<T['having']>,
      HavingValid extends Has<ByFields, HavingFields>,
      ByEmpty extends T['by'] extends never[] ? True : False,
      InputErrors extends ByEmpty extends True
      ? `Error: "by" must not be empty.`
      : HavingValid extends False
      ? {
          [P in HavingFields]: P extends ByFields
            ? never
            : P extends string
            ? `Error: Field "${P}" used in "having" needs to be provided in "by".`
            : [
                Error,
                'Field ',
                P,
                ` in "having" needs to be provided in "by"`,
              ]
        }[HavingFields]
      : 'take' extends Keys<T>
      ? 'orderBy' extends Keys<T>
        ? ByValid extends True
          ? {}
          : {
              [P in OrderFields]: P extends ByFields
                ? never
                : `Error: Field "${P}" in "orderBy" needs to be provided in "by"`
            }[OrderFields]
        : 'Error: If you provide "take", you also need to provide "orderBy"'
      : 'skip' extends Keys<T>
      ? 'orderBy' extends Keys<T>
        ? ByValid extends True
          ? {}
          : {
              [P in OrderFields]: P extends ByFields
                ? never
                : `Error: Field "${P}" in "orderBy" needs to be provided in "by"`
            }[OrderFields]
        : 'Error: If you provide "skip", you also need to provide "orderBy"'
      : ByValid extends True
      ? {}
      : {
          [P in OrderFields]: P extends ByFields
            ? never
            : `Error: Field "${P}" in "orderBy" needs to be provided in "by"`
        }[OrderFields]
    >(args: SubsetIntersection<T, UnconfirmedAccountsGroupByArgs, OrderByArg> & InputErrors): {} extends InputErrors ? GetUnconfirmedAccountsGroupByPayload<T> : Prisma.PrismaPromise<InputErrors>
  /**
   * Fields of the UnconfirmedAccounts model
   */
  readonly fields: UnconfirmedAccountsFieldRefs;
  }

  /**
   * The delegate class that acts as a "Promise-like" for UnconfirmedAccounts.
   * Why is this prefixed with `Prisma__`?
   * Because we want to prevent naming conflicts as mentioned in
   * https://github.com/prisma/prisma-client-js/issues/707
   */
  export interface Prisma__UnconfirmedAccountsClient<T, Null = never, ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs, GlobalOmitOptions = {}> extends Prisma.PrismaPromise<T> {
    readonly [Symbol.toStringTag]: "PrismaPromise"
    /**
     * Attaches callbacks for the resolution and/or rejection of the Promise.
     * @param onfulfilled The callback to execute when the Promise is resolved.
     * @param onrejected The callback to execute when the Promise is rejected.
     * @returns A Promise for the completion of which ever callback is executed.
     */
    then<TResult1 = T, TResult2 = never>(onfulfilled?: ((value: T) => TResult1 | PromiseLike<TResult1>) | undefined | null, onrejected?: ((reason: any) => TResult2 | PromiseLike<TResult2>) | undefined | null): $Utils.JsPromise<TResult1 | TResult2>
    /**
     * Attaches a callback for only the rejection of the Promise.
     * @param onrejected The callback to execute when the Promise is rejected.
     * @returns A Promise for the completion of the callback.
     */
    catch<TResult = never>(onrejected?: ((reason: any) => TResult | PromiseLike<TResult>) | undefined | null): $Utils.JsPromise<T | TResult>
    /**
     * Attaches a callback that is invoked when the Promise is settled (fulfilled or rejected). The
     * resolved value cannot be modified from the callback.
     * @param onfinally The callback to execute when the Promise is settled (fulfilled or rejected).
     * @returns A Promise for the completion of the callback.
     */
    finally(onfinally?: (() => void) | undefined | null): $Utils.JsPromise<T>
  }




  /**
   * Fields of the UnconfirmedAccounts model
   */
  interface UnconfirmedAccountsFieldRefs {
    readonly day: FieldRef<"UnconfirmedAccounts", 'DateTime'>
    readonly count: FieldRef<"UnconfirmedAccounts", 'Int'>
  }
    

  // Custom InputTypes
  /**
   * UnconfirmedAccounts findUnique
   */
  export type UnconfirmedAccountsFindUniqueArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the UnconfirmedAccounts
     */
    select?: UnconfirmedAccountsSelect<ExtArgs> | null
    /**
     * Omit specific fields from the UnconfirmedAccounts
     */
    omit?: UnconfirmedAccountsOmit<ExtArgs> | null
    /**
     * Filter, which UnconfirmedAccounts to fetch.
     */
    where: UnconfirmedAccountsWhereUniqueInput
  }

  /**
   * UnconfirmedAccounts findUniqueOrThrow
   */
  export type UnconfirmedAccountsFindUniqueOrThrowArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the UnconfirmedAccounts
     */
    select?: UnconfirmedAccountsSelect<ExtArgs> | null
    /**
     * Omit specific fields from the UnconfirmedAccounts
     */
    omit?: UnconfirmedAccountsOmit<ExtArgs> | null
    /**
     * Filter, which UnconfirmedAccounts to fetch.
     */
    where: UnconfirmedAccountsWhereUniqueInput
  }

  /**
   * UnconfirmedAccounts findFirst
   */
  export type UnconfirmedAccountsFindFirstArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the UnconfirmedAccounts
     */
    select?: UnconfirmedAccountsSelect<ExtArgs> | null
    /**
     * Omit specific fields from the UnconfirmedAccounts
     */
    omit?: UnconfirmedAccountsOmit<ExtArgs> | null
    /**
     * Filter, which UnconfirmedAccounts to fetch.
     */
    where?: UnconfirmedAccountsWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of UnconfirmedAccounts to fetch.
     */
    orderBy?: UnconfirmedAccountsOrderByWithRelationInput | UnconfirmedAccountsOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for searching for UnconfirmedAccounts.
     */
    cursor?: UnconfirmedAccountsWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` UnconfirmedAccounts from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` UnconfirmedAccounts.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/distinct Distinct Docs}
     * 
     * Filter by unique combinations of UnconfirmedAccounts.
     */
    distinct?: UnconfirmedAccountsScalarFieldEnum | UnconfirmedAccountsScalarFieldEnum[]
  }

  /**
   * UnconfirmedAccounts findFirstOrThrow
   */
  export type UnconfirmedAccountsFindFirstOrThrowArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the UnconfirmedAccounts
     */
    select?: UnconfirmedAccountsSelect<ExtArgs> | null
    /**
     * Omit specific fields from the UnconfirmedAccounts
     */
    omit?: UnconfirmedAccountsOmit<ExtArgs> | null
    /**
     * Filter, which UnconfirmedAccounts to fetch.
     */
    where?: UnconfirmedAccountsWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of UnconfirmedAccounts to fetch.
     */
    orderBy?: UnconfirmedAccountsOrderByWithRelationInput | UnconfirmedAccountsOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for searching for UnconfirmedAccounts.
     */
    cursor?: UnconfirmedAccountsWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` UnconfirmedAccounts from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` UnconfirmedAccounts.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/distinct Distinct Docs}
     * 
     * Filter by unique combinations of UnconfirmedAccounts.
     */
    distinct?: UnconfirmedAccountsScalarFieldEnum | UnconfirmedAccountsScalarFieldEnum[]
  }

  /**
   * UnconfirmedAccounts findMany
   */
  export type UnconfirmedAccountsFindManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the UnconfirmedAccounts
     */
    select?: UnconfirmedAccountsSelect<ExtArgs> | null
    /**
     * Omit specific fields from the UnconfirmedAccounts
     */
    omit?: UnconfirmedAccountsOmit<ExtArgs> | null
    /**
     * Filter, which UnconfirmedAccounts to fetch.
     */
    where?: UnconfirmedAccountsWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of UnconfirmedAccounts to fetch.
     */
    orderBy?: UnconfirmedAccountsOrderByWithRelationInput | UnconfirmedAccountsOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for listing UnconfirmedAccounts.
     */
    cursor?: UnconfirmedAccountsWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` UnconfirmedAccounts from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` UnconfirmedAccounts.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/distinct Distinct Docs}
     * 
     * Filter by unique combinations of UnconfirmedAccounts.
     */
    distinct?: UnconfirmedAccountsScalarFieldEnum | UnconfirmedAccountsScalarFieldEnum[]
  }

  /**
   * UnconfirmedAccounts create
   */
  export type UnconfirmedAccountsCreateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the UnconfirmedAccounts
     */
    select?: UnconfirmedAccountsSelect<ExtArgs> | null
    /**
     * Omit specific fields from the UnconfirmedAccounts
     */
    omit?: UnconfirmedAccountsOmit<ExtArgs> | null
    /**
     * The data needed to create a UnconfirmedAccounts.
     */
    data: XOR<UnconfirmedAccountsCreateInput, UnconfirmedAccountsUncheckedCreateInput>
  }

  /**
   * UnconfirmedAccounts createMany
   */
  export type UnconfirmedAccountsCreateManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * The data used to create many UnconfirmedAccounts.
     */
    data: UnconfirmedAccountsCreateManyInput | UnconfirmedAccountsCreateManyInput[]
    skipDuplicates?: boolean
  }

  /**
   * UnconfirmedAccounts createManyAndReturn
   */
  export type UnconfirmedAccountsCreateManyAndReturnArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the UnconfirmedAccounts
     */
    select?: UnconfirmedAccountsSelectCreateManyAndReturn<ExtArgs> | null
    /**
     * Omit specific fields from the UnconfirmedAccounts
     */
    omit?: UnconfirmedAccountsOmit<ExtArgs> | null
    /**
     * The data used to create many UnconfirmedAccounts.
     */
    data: UnconfirmedAccountsCreateManyInput | UnconfirmedAccountsCreateManyInput[]
    skipDuplicates?: boolean
  }

  /**
   * UnconfirmedAccounts update
   */
  export type UnconfirmedAccountsUpdateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the UnconfirmedAccounts
     */
    select?: UnconfirmedAccountsSelect<ExtArgs> | null
    /**
     * Omit specific fields from the UnconfirmedAccounts
     */
    omit?: UnconfirmedAccountsOmit<ExtArgs> | null
    /**
     * The data needed to update a UnconfirmedAccounts.
     */
    data: XOR<UnconfirmedAccountsUpdateInput, UnconfirmedAccountsUncheckedUpdateInput>
    /**
     * Choose, which UnconfirmedAccounts to update.
     */
    where: UnconfirmedAccountsWhereUniqueInput
  }

  /**
   * UnconfirmedAccounts updateMany
   */
  export type UnconfirmedAccountsUpdateManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * The data used to update UnconfirmedAccounts.
     */
    data: XOR<UnconfirmedAccountsUpdateManyMutationInput, UnconfirmedAccountsUncheckedUpdateManyInput>
    /**
     * Filter which UnconfirmedAccounts to update
     */
    where?: UnconfirmedAccountsWhereInput
    /**
     * Limit how many UnconfirmedAccounts to update.
     */
    limit?: number
  }

  /**
   * UnconfirmedAccounts updateManyAndReturn
   */
  export type UnconfirmedAccountsUpdateManyAndReturnArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the UnconfirmedAccounts
     */
    select?: UnconfirmedAccountsSelectUpdateManyAndReturn<ExtArgs> | null
    /**
     * Omit specific fields from the UnconfirmedAccounts
     */
    omit?: UnconfirmedAccountsOmit<ExtArgs> | null
    /**
     * The data used to update UnconfirmedAccounts.
     */
    data: XOR<UnconfirmedAccountsUpdateManyMutationInput, UnconfirmedAccountsUncheckedUpdateManyInput>
    /**
     * Filter which UnconfirmedAccounts to update
     */
    where?: UnconfirmedAccountsWhereInput
    /**
     * Limit how many UnconfirmedAccounts to update.
     */
    limit?: number
  }

  /**
   * UnconfirmedAccounts upsert
   */
  export type UnconfirmedAccountsUpsertArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the UnconfirmedAccounts
     */
    select?: UnconfirmedAccountsSelect<ExtArgs> | null
    /**
     * Omit specific fields from the UnconfirmedAccounts
     */
    omit?: UnconfirmedAccountsOmit<ExtArgs> | null
    /**
     * The filter to search for the UnconfirmedAccounts to update in case it exists.
     */
    where: UnconfirmedAccountsWhereUniqueInput
    /**
     * In case the UnconfirmedAccounts found by the `where` argument doesn't exist, create a new UnconfirmedAccounts with this data.
     */
    create: XOR<UnconfirmedAccountsCreateInput, UnconfirmedAccountsUncheckedCreateInput>
    /**
     * In case the UnconfirmedAccounts was found with the provided `where` argument, update it with this data.
     */
    update: XOR<UnconfirmedAccountsUpdateInput, UnconfirmedAccountsUncheckedUpdateInput>
  }

  /**
   * UnconfirmedAccounts delete
   */
  export type UnconfirmedAccountsDeleteArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the UnconfirmedAccounts
     */
    select?: UnconfirmedAccountsSelect<ExtArgs> | null
    /**
     * Omit specific fields from the UnconfirmedAccounts
     */
    omit?: UnconfirmedAccountsOmit<ExtArgs> | null
    /**
     * Filter which UnconfirmedAccounts to delete.
     */
    where: UnconfirmedAccountsWhereUniqueInput
  }

  /**
   * UnconfirmedAccounts deleteMany
   */
  export type UnconfirmedAccountsDeleteManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Filter which UnconfirmedAccounts to delete
     */
    where?: UnconfirmedAccountsWhereInput
    /**
     * Limit how many UnconfirmedAccounts to delete.
     */
    limit?: number
  }

  /**
   * UnconfirmedAccounts without action
   */
  export type UnconfirmedAccountsDefaultArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the UnconfirmedAccounts
     */
    select?: UnconfirmedAccountsSelect<ExtArgs> | null
    /**
     * Omit specific fields from the UnconfirmedAccounts
     */
    omit?: UnconfirmedAccountsOmit<ExtArgs> | null
  }


  /**
   * Model RefreshToken
   */

  export type AggregateRefreshToken = {
    _count: RefreshTokenCountAggregateOutputType | null
    _min: RefreshTokenMinAggregateOutputType | null
    _max: RefreshTokenMaxAggregateOutputType | null
  }

  export type RefreshTokenMinAggregateOutputType = {
    id: string | null
    tokenHash: string | null
    userId: string | null
    expiresAt: Date | null
    revokedAt: Date | null
    persistent: boolean | null
    createdAt: Date | null
  }

  export type RefreshTokenMaxAggregateOutputType = {
    id: string | null
    tokenHash: string | null
    userId: string | null
    expiresAt: Date | null
    revokedAt: Date | null
    persistent: boolean | null
    createdAt: Date | null
  }

  export type RefreshTokenCountAggregateOutputType = {
    id: number
    tokenHash: number
    userId: number
    expiresAt: number
    revokedAt: number
    persistent: number
    createdAt: number
    _all: number
  }


  export type RefreshTokenMinAggregateInputType = {
    id?: true
    tokenHash?: true
    userId?: true
    expiresAt?: true
    revokedAt?: true
    persistent?: true
    createdAt?: true
  }

  export type RefreshTokenMaxAggregateInputType = {
    id?: true
    tokenHash?: true
    userId?: true
    expiresAt?: true
    revokedAt?: true
    persistent?: true
    createdAt?: true
  }

  export type RefreshTokenCountAggregateInputType = {
    id?: true
    tokenHash?: true
    userId?: true
    expiresAt?: true
    revokedAt?: true
    persistent?: true
    createdAt?: true
    _all?: true
  }

  export type RefreshTokenAggregateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Filter which RefreshToken to aggregate.
     */
    where?: RefreshTokenWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of RefreshTokens to fetch.
     */
    orderBy?: RefreshTokenOrderByWithRelationInput | RefreshTokenOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the start position
     */
    cursor?: RefreshTokenWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` RefreshTokens from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` RefreshTokens.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Count returned RefreshTokens
    **/
    _count?: true | RefreshTokenCountAggregateInputType
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Select which fields to find the minimum value
    **/
    _min?: RefreshTokenMinAggregateInputType
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Select which fields to find the maximum value
    **/
    _max?: RefreshTokenMaxAggregateInputType
  }

  export type GetRefreshTokenAggregateType<T extends RefreshTokenAggregateArgs> = {
        [P in keyof T & keyof AggregateRefreshToken]: P extends '_count' | 'count'
      ? T[P] extends true
        ? number
        : GetScalarType<T[P], AggregateRefreshToken[P]>
      : GetScalarType<T[P], AggregateRefreshToken[P]>
  }




  export type RefreshTokenGroupByArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    where?: RefreshTokenWhereInput
    orderBy?: RefreshTokenOrderByWithAggregationInput | RefreshTokenOrderByWithAggregationInput[]
    by: RefreshTokenScalarFieldEnum[] | RefreshTokenScalarFieldEnum
    having?: RefreshTokenScalarWhereWithAggregatesInput
    take?: number
    skip?: number
    _count?: RefreshTokenCountAggregateInputType | true
    _min?: RefreshTokenMinAggregateInputType
    _max?: RefreshTokenMaxAggregateInputType
  }

  export type RefreshTokenGroupByOutputType = {
    id: string
    tokenHash: string
    userId: string
    expiresAt: Date
    revokedAt: Date | null
    persistent: boolean
    createdAt: Date
    _count: RefreshTokenCountAggregateOutputType | null
    _min: RefreshTokenMinAggregateOutputType | null
    _max: RefreshTokenMaxAggregateOutputType | null
  }

  type GetRefreshTokenGroupByPayload<T extends RefreshTokenGroupByArgs> = Prisma.PrismaPromise<
    Array<
      PickEnumerable<RefreshTokenGroupByOutputType, T['by']> &
        {
          [P in ((keyof T) & (keyof RefreshTokenGroupByOutputType))]: P extends '_count'
            ? T[P] extends boolean
              ? number
              : GetScalarType<T[P], RefreshTokenGroupByOutputType[P]>
            : GetScalarType<T[P], RefreshTokenGroupByOutputType[P]>
        }
      >
    >


  export type RefreshTokenSelect<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetSelect<{
    id?: boolean
    tokenHash?: boolean
    userId?: boolean
    expiresAt?: boolean
    revokedAt?: boolean
    persistent?: boolean
    createdAt?: boolean
  }, ExtArgs["result"]["refreshToken"]>

  export type RefreshTokenSelectCreateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetSelect<{
    id?: boolean
    tokenHash?: boolean
    userId?: boolean
    expiresAt?: boolean
    revokedAt?: boolean
    persistent?: boolean
    createdAt?: boolean
  }, ExtArgs["result"]["refreshToken"]>

  export type RefreshTokenSelectUpdateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetSelect<{
    id?: boolean
    tokenHash?: boolean
    userId?: boolean
    expiresAt?: boolean
    revokedAt?: boolean
    persistent?: boolean
    createdAt?: boolean
  }, ExtArgs["result"]["refreshToken"]>

  export type RefreshTokenSelectScalar = {
    id?: boolean
    tokenHash?: boolean
    userId?: boolean
    expiresAt?: boolean
    revokedAt?: boolean
    persistent?: boolean
    createdAt?: boolean
  }

  export type RefreshTokenOmit<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetOmit<"id" | "tokenHash" | "userId" | "expiresAt" | "revokedAt" | "persistent" | "createdAt", ExtArgs["result"]["refreshToken"]>

  export type $RefreshTokenPayload<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    name: "RefreshToken"
    objects: {}
    scalars: $Extensions.GetPayloadResult<{
      id: string
      /**
       * @DtoHide
       */
      tokenHash: string
      userId: string
      expiresAt: Date
      revokedAt: Date | null
      /**
       * Issued with "remember me": long-lived token in a persistent cookie
       */
      persistent: boolean
      createdAt: Date
    }, ExtArgs["result"]["refreshToken"]>
    composites: {}
  }

  type RefreshTokenGetPayload<S extends boolean | null | undefined | RefreshTokenDefaultArgs> = $Result.GetResult<Prisma.$RefreshTokenPayload, S>

  type RefreshTokenCountArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> =
    Omit<RefreshTokenFindManyArgs, 'select' | 'include' | 'distinct' | 'omit'> & {
      select?: RefreshTokenCountAggregateInputType | true
    }

  export interface RefreshTokenDelegate<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs, GlobalOmitOptions = {}> {
    [K: symbol]: { types: Prisma.TypeMap<ExtArgs>['model']['RefreshToken'], meta: { name: 'RefreshToken' } }
    /**
     * Find zero or one RefreshToken that matches the filter.
     * @param {RefreshTokenFindUniqueArgs} args - Arguments to find a RefreshToken
     * @example
     * // Get one RefreshToken
     * const refreshToken = await prisma.refreshToken.findUnique({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findUnique<T extends RefreshTokenFindUniqueArgs>(args: SelectSubset<T, RefreshTokenFindUniqueArgs<ExtArgs>>): Prisma__RefreshTokenClient<$Result.GetResult<Prisma.$RefreshTokenPayload<ExtArgs>, T, "findUnique", GlobalOmitOptions> | null, null, ExtArgs, GlobalOmitOptions>

    /**
     * Find one RefreshToken that matches the filter or throw an error with `error.code='P2025'`
     * if no matches were found.
     * @param {RefreshTokenFindUniqueOrThrowArgs} args - Arguments to find a RefreshToken
     * @example
     * // Get one RefreshToken
     * const refreshToken = await prisma.refreshToken.findUniqueOrThrow({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findUniqueOrThrow<T extends RefreshTokenFindUniqueOrThrowArgs>(args: SelectSubset<T, RefreshTokenFindUniqueOrThrowArgs<ExtArgs>>): Prisma__RefreshTokenClient<$Result.GetResult<Prisma.$RefreshTokenPayload<ExtArgs>, T, "findUniqueOrThrow", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Find the first RefreshToken that matches the filter.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {RefreshTokenFindFirstArgs} args - Arguments to find a RefreshToken
     * @example
     * // Get one RefreshToken
     * const refreshToken = await prisma.refreshToken.findFirst({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findFirst<T extends RefreshTokenFindFirstArgs>(args?: SelectSubset<T, RefreshTokenFindFirstArgs<ExtArgs>>): Prisma__RefreshTokenClient<$Result.GetResult<Prisma.$RefreshTokenPayload<ExtArgs>, T, "findFirst", GlobalOmitOptions> | null, null, ExtArgs, GlobalOmitOptions>

    /**
     * Find the first RefreshToken that matches the filter or
     * throw `PrismaKnownClientError` with `P2025` code if no matches were found.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {RefreshTokenFindFirstOrThrowArgs} args - Arguments to find a RefreshToken
     * @example
     * // Get one RefreshToken
     * const refreshToken = await prisma.refreshToken.findFirstOrThrow({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findFirstOrThrow<T extends RefreshTokenFindFirstOrThrowArgs>(args?: SelectSubset<T, RefreshTokenFindFirstOrThrowArgs<ExtArgs>>): Prisma__RefreshTokenClient<$Result.GetResult<Prisma.$RefreshTokenPayload<ExtArgs>, T, "findFirstOrThrow", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Find zero or more RefreshTokens that matches the filter.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {RefreshTokenFindManyArgs} args - Arguments to filter and select certain fields only.
     * @example
     * // Get all RefreshTokens
     * const refreshTokens = await prisma.refreshToken.findMany()
     * 
     * // Get first 10 RefreshTokens
     * const refreshTokens = await prisma.refreshToken.findMany({ take: 10 })
     * 
     * // Only select the `id`
     * const refreshTokenWithIdOnly = await prisma.refreshToken.findMany({ select: { id: true } })
     * 
     */
    findMany<T extends RefreshTokenFindManyArgs>(args?: SelectSubset<T, RefreshTokenFindManyArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$RefreshTokenPayload<ExtArgs>, T, "findMany", GlobalOmitOptions>>

    /**
     * Create a RefreshToken.
     * @param {RefreshTokenCreateArgs} args - Arguments to create a RefreshToken.
     * @example
     * // Create one RefreshToken
     * const RefreshToken = await prisma.refreshToken.create({
     *   data: {
     *     // ... data to create a RefreshToken
     *   }
     * })
     * 
     */
    create<T extends RefreshTokenCreateArgs>(args: SelectSubset<T, RefreshTokenCreateArgs<ExtArgs>>): Prisma__RefreshTokenClient<$Result.GetResult<Prisma.$RefreshTokenPayload<ExtArgs>, T, "create", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Create many RefreshTokens.
     * @param {RefreshTokenCreateManyArgs} args - Arguments to create many RefreshTokens.
     * @example
     * // Create many RefreshTokens
     * const refreshToken = await prisma.refreshToken.createMany({
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     *     
     */
    createMany<T extends RefreshTokenCreateManyArgs>(args?: SelectSubset<T, RefreshTokenCreateManyArgs<ExtArgs>>): Prisma.PrismaPromise<BatchPayload>

    /**
     * Create many RefreshTokens and returns the data saved in the database.
     * @param {RefreshTokenCreateManyAndReturnArgs} args - Arguments to create many RefreshTokens.
     * @example
     * // Create many RefreshTokens
     * const refreshToken = await prisma.refreshToken.createManyAndReturn({
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * 
     * // Create many RefreshTokens and only return the `id`
     * const refreshTokenWithIdOnly = await prisma.refreshToken.createManyAndReturn({
     *   select: { id: true },
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * 
     */
    createManyAndReturn<T extends RefreshTokenCreateManyAndReturnArgs>(args?: SelectSubset<T, RefreshTokenCreateManyAndReturnArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$RefreshTokenPayload<ExtArgs>, T, "createManyAndReturn", GlobalOmitOptions>>

    /**
     * Delete a RefreshToken.
     * @param {RefreshTokenDeleteArgs} args - Arguments to delete one RefreshToken.
     * @example
     * // Delete one RefreshToken
     * const RefreshToken = await prisma.refreshToken.delete({
     *   where: {
     *     // ... filter to delete one RefreshToken
     *   }
     * })
     * 
     */
    delete<T extends RefreshTokenDeleteArgs>(args: SelectSubset<T, RefreshTokenDeleteArgs<ExtArgs>>): Prisma__RefreshTokenClient<$Result.GetResult<Prisma.$RefreshTokenPayload<ExtArgs>, T, "delete", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Update one RefreshToken.
     * @param {RefreshTokenUpdateArgs} args - Arguments to update one RefreshToken.
     * @example
     * // Update one RefreshToken
     * const refreshToken = await prisma.refreshToken.update({
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: {
     *     // ... provide data here
     *   }
     * })
     * 
     */
    update<T extends RefreshTokenUpdateArgs>(args: SelectSubset<T, RefreshTokenUpdateArgs<ExtArgs>>): Prisma__RefreshTokenClient<$Result.GetResult<Prisma.$RefreshTokenPayload<ExtArgs>, T, "update", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Delete zero or more RefreshTokens.
     * @param {RefreshTokenDeleteManyArgs} args - Arguments to filter RefreshTokens to delete.
     * @example
     * // Delete a few RefreshTokens
     * const { count } = await prisma.refreshToken.deleteMany({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     * 
     */
    deleteMany<T extends RefreshTokenDeleteManyArgs>(args?: SelectSubset<T, RefreshTokenDeleteManyArgs<ExtArgs>>): Prisma.PrismaPromise<BatchPayload>

    /**
     * Update zero or more RefreshTokens.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {RefreshTokenUpdateManyArgs} args - Arguments to update one or more rows.
     * @example
     * // Update many RefreshTokens
     * const refreshToken = await prisma.refreshToken.updateMany({
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: {
     *     // ... provide data here
     *   }
     * })
     * 
     */
    updateMany<T extends RefreshTokenUpdateManyArgs>(args: SelectSubset<T, RefreshTokenUpdateManyArgs<ExtArgs>>): Prisma.PrismaPromise<BatchPayload>

    /**
     * Update zero or more RefreshTokens and returns the data updated in the database.
     * @param {RefreshTokenUpdateManyAndReturnArgs} args - Arguments to update many RefreshTokens.
     * @example
     * // Update many RefreshTokens
     * const refreshToken = await prisma.refreshToken.updateManyAndReturn({
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * 
     * // Update zero or more RefreshTokens and only return the `id`
     * const refreshTokenWithIdOnly = await prisma.refreshToken.updateManyAndReturn({
     *   select: { id: true },
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * 
     */
    updateManyAndReturn<T extends RefreshTokenUpdateManyAndReturnArgs>(args: SelectSubset<T, RefreshTokenUpdateManyAndReturnArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$RefreshTokenPayload<ExtArgs>, T, "updateManyAndReturn", GlobalOmitOptions>>

    /**
     * Create or update one RefreshToken.
     * @param {RefreshTokenUpsertArgs} args - Arguments to update or create a RefreshToken.
     * @example
     * // Update or create a RefreshToken
     * const refreshToken = await prisma.refreshToken.upsert({
     *   create: {
     *     // ... data to create a RefreshToken
     *   },
     *   update: {
     *     // ... in case it already exists, update
     *   },
     *   where: {
     *     // ... the filter for the RefreshToken we want to update
     *   }
     * })
     */
    upsert<T extends RefreshTokenUpsertArgs>(args: SelectSubset<T, RefreshTokenUpsertArgs<ExtArgs>>): Prisma__RefreshTokenClient<$Result.GetResult<Prisma.$RefreshTokenPayload<ExtArgs>, T, "upsert", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>


    /**
     * Count the number of RefreshTokens.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {RefreshTokenCountArgs} args - Arguments to filter RefreshTokens to count.
     * @example
     * // Count the number of RefreshTokens
     * const count = await prisma.refreshToken.count({
     *   where: {
     *     // ... the filter for the RefreshTokens we want to count
     *   }
     * })
    **/
    count<T extends RefreshTokenCountArgs>(
      args?: Subset<T, RefreshTokenCountArgs>,
    ): Prisma.PrismaPromise<
      T extends $Utils.Record<'select', any>
        ? T['select'] extends true
          ? number
          : GetScalarType<T['select'], RefreshTokenCountAggregateOutputType>
        : number
    >

    /**
     * Allows you to perform aggregations operations on a RefreshToken.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {RefreshTokenAggregateArgs} args - Select which aggregations you would like to apply and on what fields.
     * @example
     * // Ordered by age ascending
     * // Where email contains prisma.io
     * // Limited to the 10 users
     * const aggregations = await prisma.user.aggregate({
     *   _avg: {
     *     age: true,
     *   },
     *   where: {
     *     email: {
     *       contains: "prisma.io",
     *     },
     *   },
     *   orderBy: {
     *     age: "asc",
     *   },
     *   take: 10,
     * })
    **/
    aggregate<T extends RefreshTokenAggregateArgs>(args: Subset<T, RefreshTokenAggregateArgs>): Prisma.PrismaPromise<GetRefreshTokenAggregateType<T>>

    /**
     * Group by RefreshToken.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {RefreshTokenGroupByArgs} args - Group by arguments.
     * @example
     * // Group by city, order by createdAt, get count
     * const result = await prisma.user.groupBy({
     *   by: ['city', 'createdAt'],
     *   orderBy: {
     *     createdAt: true
     *   },
     *   _count: {
     *     _all: true
     *   },
     * })
     * 
    **/
    groupBy<
      T extends RefreshTokenGroupByArgs,
      HasSelectOrTake extends Or<
        Extends<'skip', Keys<T>>,
        Extends<'take', Keys<T>>
      >,
      OrderByArg extends True extends HasSelectOrTake
        ? { orderBy: RefreshTokenGroupByArgs['orderBy'] }
        : { orderBy?: RefreshTokenGroupByArgs['orderBy'] },
      OrderFields extends ExcludeUnderscoreKeys<Keys<MaybeTupleToUnion<T['orderBy']>>>,
      ByFields extends MaybeTupleToUnion<T['by']>,
      ByValid extends Has<ByFields, OrderFields>,
      HavingFields extends GetHavingFields<T['having']>,
      HavingValid extends Has<ByFields, HavingFields>,
      ByEmpty extends T['by'] extends never[] ? True : False,
      InputErrors extends ByEmpty extends True
      ? `Error: "by" must not be empty.`
      : HavingValid extends False
      ? {
          [P in HavingFields]: P extends ByFields
            ? never
            : P extends string
            ? `Error: Field "${P}" used in "having" needs to be provided in "by".`
            : [
                Error,
                'Field ',
                P,
                ` in "having" needs to be provided in "by"`,
              ]
        }[HavingFields]
      : 'take' extends Keys<T>
      ? 'orderBy' extends Keys<T>
        ? ByValid extends True
          ? {}
          : {
              [P in OrderFields]: P extends ByFields
                ? never
                : `Error: Field "${P}" in "orderBy" needs to be provided in "by"`
            }[OrderFields]
        : 'Error: If you provide "take", you also need to provide "orderBy"'
      : 'skip' extends Keys<T>
      ? 'orderBy' extends Keys<T>
        ? ByValid extends True
          ? {}
          : {
              [P in OrderFields]: P extends ByFields
                ? never
                : `Error: Field "${P}" in "orderBy" needs to be provided in "by"`
            }[OrderFields]
        : 'Error: If you provide "skip", you also need to provide "orderBy"'
      : ByValid extends True
      ? {}
      : {
          [P in OrderFields]: P extends ByFields
            ? never
            : `Error: Field "${P}" in "orderBy" needs to be provided in "by"`
        }[OrderFields]
    >(args: SubsetIntersection<T, RefreshTokenGroupByArgs, OrderByArg> & InputErrors): {} extends InputErrors ? GetRefreshTokenGroupByPayload<T> : Prisma.PrismaPromise<InputErrors>
  /**
   * Fields of the RefreshToken model
   */
  readonly fields: RefreshTokenFieldRefs;
  }

  /**
   * The delegate class that acts as a "Promise-like" for RefreshToken.
   * Why is this prefixed with `Prisma__`?
   * Because we want to prevent naming conflicts as mentioned in
   * https://github.com/prisma/prisma-client-js/issues/707
   */
  export interface Prisma__RefreshTokenClient<T, Null = never, ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs, GlobalOmitOptions = {}> extends Prisma.PrismaPromise<T> {
    readonly [Symbol.toStringTag]: "PrismaPromise"
    /**
     * Attaches callbacks for the resolution and/or rejection of the Promise.
     * @param onfulfilled The callback to execute when the Promise is resolved.
     * @param onrejected The callback to execute when the Promise is rejected.
     * @returns A Promise for the completion of which ever callback is executed.
     */
    then<TResult1 = T, TResult2 = never>(onfulfilled?: ((value: T) => TResult1 | PromiseLike<TResult1>) | undefined | null, onrejected?: ((reason: any) => TResult2 | PromiseLike<TResult2>) | undefined | null): $Utils.JsPromise<TResult1 | TResult2>
    /**
     * Attaches a callback for only the rejection of the Promise.
     * @param onrejected The callback to execute when the Promise is rejected.
     * @returns A Promise for the completion of the callback.
     */
    catch<TResult = never>(onrejected?: ((reason: any) => TResult | PromiseLike<TResult>) | undefined | null): $Utils.JsPromise<T | TResult>
    /**
     * Attaches a callback that is invoked when the Promise is settled (fulfilled or rejected). The
     * resolved value cannot be modified from the callback.
     * @param onfinally The callback to execute when the Promise is settled (fulfilled or rejected).
     * @returns A Promise for the completion of the callback.
     */
    finally(onfinally?: (() => void) | undefined | null): $Utils.JsPromise<T>
  }




  /**
   * Fields of the RefreshToken model
   */
  interface RefreshTokenFieldRefs {
    readonly id: FieldRef<"RefreshToken", 'String'>
    readonly tokenHash: FieldRef<"RefreshToken", 'String'>
    readonly userId: FieldRef<"RefreshToken", 'String'>
    readonly expiresAt: FieldRef<"RefreshToken", 'DateTime'>
    readonly revokedAt: FieldRef<"RefreshToken", 'DateTime'>
    readonly persistent: FieldRef<"RefreshToken", 'Boolean'>
    readonly createdAt: FieldRef<"RefreshToken", 'DateTime'>
  }
    

  // Custom InputTypes
  /**
   * RefreshToken findUnique
   */
  export type RefreshTokenFindUniqueArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the RefreshToken
     */
    select?: RefreshTokenSelect<ExtArgs> | null
    /**
     * Omit specific fields from the RefreshToken
     */
    omit?: RefreshTokenOmit<ExtArgs> | null
    /**
     * Filter, which RefreshToken to fetch.
     */
    where: RefreshTokenWhereUniqueInput
  }

  /**
   * RefreshToken findUniqueOrThrow
   */
  export type RefreshTokenFindUniqueOrThrowArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the RefreshToken
     */
    select?: RefreshTokenSelect<ExtArgs> | null
    /**
     * Omit specific fields from the RefreshToken
     */
    omit?: RefreshTokenOmit<ExtArgs> | null
    /**
     * Filter, which RefreshToken to fetch.
     */
    where: RefreshTokenWhereUniqueInput
  }

  /**
   * RefreshToken findFirst
   */
  export type RefreshTokenFindFirstArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the RefreshToken
     */
    select?: RefreshTokenSelect<ExtArgs> | null
    /**
     * Omit specific fields from the RefreshToken
     */
    omit?: RefreshTokenOmit<ExtArgs> | null
    /**
     * Filter, which RefreshToken to fetch.
     */
    where?: RefreshTokenWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of RefreshTokens to fetch.
     */
    orderBy?: RefreshTokenOrderByWithRelationInput | RefreshTokenOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for searching for RefreshTokens.
     */
    cursor?: RefreshTokenWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` RefreshTokens from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` RefreshTokens.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/distinct Distinct Docs}
     * 
     * Filter by unique combinations of RefreshTokens.
     */
    distinct?: RefreshTokenScalarFieldEnum | RefreshTokenScalarFieldEnum[]
  }

  /**
   * RefreshToken findFirstOrThrow
   */
  export type RefreshTokenFindFirstOrThrowArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the RefreshToken
     */
    select?: RefreshTokenSelect<ExtArgs> | null
    /**
     * Omit specific fields from the RefreshToken
     */
    omit?: RefreshTokenOmit<ExtArgs> | null
    /**
     * Filter, which RefreshToken to fetch.
     */
    where?: RefreshTokenWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of RefreshTokens to fetch.
     */
    orderBy?: RefreshTokenOrderByWithRelationInput | RefreshTokenOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for searching for RefreshTokens.
     */
    cursor?: RefreshTokenWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` RefreshTokens from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` RefreshTokens.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/distinct Distinct Docs}
     * 
     * Filter by unique combinations of RefreshTokens.
     */
    distinct?: RefreshTokenScalarFieldEnum | RefreshTokenScalarFieldEnum[]
  }

  /**
   * RefreshToken findMany
   */
  export type RefreshTokenFindManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the RefreshToken
     */
    select?: RefreshTokenSelect<ExtArgs> | null
    /**
     * Omit specific fields from the RefreshToken
     */
    omit?: RefreshTokenOmit<ExtArgs> | null
    /**
     * Filter, which RefreshTokens to fetch.
     */
    where?: RefreshTokenWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of RefreshTokens to fetch.
     */
    orderBy?: RefreshTokenOrderByWithRelationInput | RefreshTokenOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for listing RefreshTokens.
     */
    cursor?: RefreshTokenWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` RefreshTokens from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` RefreshTokens.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/distinct Distinct Docs}
     * 
     * Filter by unique combinations of RefreshTokens.
     */
    distinct?: RefreshTokenScalarFieldEnum | RefreshTokenScalarFieldEnum[]
  }

  /**
   * RefreshToken create
   */
  export type RefreshTokenCreateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the RefreshToken
     */
    select?: RefreshTokenSelect<ExtArgs> | null
    /**
     * Omit specific fields from the RefreshToken
     */
    omit?: RefreshTokenOmit<ExtArgs> | null
    /**
     * The data needed to create a RefreshToken.
     */
    data: XOR<RefreshTokenCreateInput, RefreshTokenUncheckedCreateInput>
  }

  /**
   * RefreshToken createMany
   */
  export type RefreshTokenCreateManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * The data used to create many RefreshTokens.
     */
    data: RefreshTokenCreateManyInput | RefreshTokenCreateManyInput[]
    skipDuplicates?: boolean
  }

  /**
   * RefreshToken createManyAndReturn
   */
  export type RefreshTokenCreateManyAndReturnArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the RefreshToken
     */
    select?: RefreshTokenSelectCreateManyAndReturn<ExtArgs> | null
    /**
     * Omit specific fields from the RefreshToken
     */
    omit?: RefreshTokenOmit<ExtArgs> | null
    /**
     * The data used to create many RefreshTokens.
     */
    data: RefreshTokenCreateManyInput | RefreshTokenCreateManyInput[]
    skipDuplicates?: boolean
  }

  /**
   * RefreshToken update
   */
  export type RefreshTokenUpdateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the RefreshToken
     */
    select?: RefreshTokenSelect<ExtArgs> | null
    /**
     * Omit specific fields from the RefreshToken
     */
    omit?: RefreshTokenOmit<ExtArgs> | null
    /**
     * The data needed to update a RefreshToken.
     */
    data: XOR<RefreshTokenUpdateInput, RefreshTokenUncheckedUpdateInput>
    /**
     * Choose, which RefreshToken to update.
     */
    where: RefreshTokenWhereUniqueInput
  }

  /**
   * RefreshToken updateMany
   */
  export type RefreshTokenUpdateManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * The data used to update RefreshTokens.
     */
    data: XOR<RefreshTokenUpdateManyMutationInput, RefreshTokenUncheckedUpdateManyInput>
    /**
     * Filter which RefreshTokens to update
     */
    where?: RefreshTokenWhereInput
    /**
     * Limit how many RefreshTokens to update.
     */
    limit?: number
  }

  /**
   * RefreshToken updateManyAndReturn
   */
  export type RefreshTokenUpdateManyAndReturnArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the RefreshToken
     */
    select?: RefreshTokenSelectUpdateManyAndReturn<ExtArgs> | null
    /**
     * Omit specific fields from the RefreshToken
     */
    omit?: RefreshTokenOmit<ExtArgs> | null
    /**
     * The data used to update RefreshTokens.
     */
    data: XOR<RefreshTokenUpdateManyMutationInput, RefreshTokenUncheckedUpdateManyInput>
    /**
     * Filter which RefreshTokens to update
     */
    where?: RefreshTokenWhereInput
    /**
     * Limit how many RefreshTokens to update.
     */
    limit?: number
  }

  /**
   * RefreshToken upsert
   */
  export type RefreshTokenUpsertArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the RefreshToken
     */
    select?: RefreshTokenSelect<ExtArgs> | null
    /**
     * Omit specific fields from the RefreshToken
     */
    omit?: RefreshTokenOmit<ExtArgs> | null
    /**
     * The filter to search for the RefreshToken to update in case it exists.
     */
    where: RefreshTokenWhereUniqueInput
    /**
     * In case the RefreshToken found by the `where` argument doesn't exist, create a new RefreshToken with this data.
     */
    create: XOR<RefreshTokenCreateInput, RefreshTokenUncheckedCreateInput>
    /**
     * In case the RefreshToken was found with the provided `where` argument, update it with this data.
     */
    update: XOR<RefreshTokenUpdateInput, RefreshTokenUncheckedUpdateInput>
  }

  /**
   * RefreshToken delete
   */
  export type RefreshTokenDeleteArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the RefreshToken
     */
    select?: RefreshTokenSelect<ExtArgs> | null
    /**
     * Omit specific fields from the RefreshToken
     */
    omit?: RefreshTokenOmit<ExtArgs> | null
    /**
     * Filter which RefreshToken to delete.
     */
    where: RefreshTokenWhereUniqueInput
  }

  /**
   * RefreshToken deleteMany
   */
  export type RefreshTokenDeleteManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Filter which RefreshTokens to delete
     */
    where?: RefreshTokenWhereInput
    /**
     * Limit how many RefreshTokens to delete.
     */
    limit?: number
  }

  /**
   * RefreshToken without action
   */
  export type RefreshTokenDefaultArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the RefreshToken
     */
    select?: RefreshTokenSelect<ExtArgs> | null
    /**
     * Omit specific fields from the RefreshToken
     */
    omit?: RefreshTokenOmit<ExtArgs> | null
  }


  /**
   * Model EmailCode
   */

  export type AggregateEmailCode = {
    _count: EmailCodeCountAggregateOutputType | null
    _avg: EmailCodeAvgAggregateOutputType | null
    _sum: EmailCodeSumAggregateOutputType | null
    _min: EmailCodeMinAggregateOutputType | null
    _max: EmailCodeMaxAggregateOutputType | null
  }

  export type EmailCodeAvgAggregateOutputType = {
    attempts: number | null
  }

  export type EmailCodeSumAggregateOutputType = {
    attempts: number | null
  }

  export type EmailCodeMinAggregateOutputType = {
    id: string | null
    userId: string | null
    purpose: string | null
    codeHash: string | null
    newEmail: string | null
    attempts: number | null
    expiresAt: Date | null
    consumedAt: Date | null
    sentVia: string | null
    createdAt: Date | null
  }

  export type EmailCodeMaxAggregateOutputType = {
    id: string | null
    userId: string | null
    purpose: string | null
    codeHash: string | null
    newEmail: string | null
    attempts: number | null
    expiresAt: Date | null
    consumedAt: Date | null
    sentVia: string | null
    createdAt: Date | null
  }

  export type EmailCodeCountAggregateOutputType = {
    id: number
    userId: number
    purpose: number
    codeHash: number
    newEmail: number
    attempts: number
    expiresAt: number
    consumedAt: number
    sentVia: number
    createdAt: number
    _all: number
  }


  export type EmailCodeAvgAggregateInputType = {
    attempts?: true
  }

  export type EmailCodeSumAggregateInputType = {
    attempts?: true
  }

  export type EmailCodeMinAggregateInputType = {
    id?: true
    userId?: true
    purpose?: true
    codeHash?: true
    newEmail?: true
    attempts?: true
    expiresAt?: true
    consumedAt?: true
    sentVia?: true
    createdAt?: true
  }

  export type EmailCodeMaxAggregateInputType = {
    id?: true
    userId?: true
    purpose?: true
    codeHash?: true
    newEmail?: true
    attempts?: true
    expiresAt?: true
    consumedAt?: true
    sentVia?: true
    createdAt?: true
  }

  export type EmailCodeCountAggregateInputType = {
    id?: true
    userId?: true
    purpose?: true
    codeHash?: true
    newEmail?: true
    attempts?: true
    expiresAt?: true
    consumedAt?: true
    sentVia?: true
    createdAt?: true
    _all?: true
  }

  export type EmailCodeAggregateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Filter which EmailCode to aggregate.
     */
    where?: EmailCodeWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of EmailCodes to fetch.
     */
    orderBy?: EmailCodeOrderByWithRelationInput | EmailCodeOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the start position
     */
    cursor?: EmailCodeWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` EmailCodes from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` EmailCodes.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Count returned EmailCodes
    **/
    _count?: true | EmailCodeCountAggregateInputType
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Select which fields to average
    **/
    _avg?: EmailCodeAvgAggregateInputType
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Select which fields to sum
    **/
    _sum?: EmailCodeSumAggregateInputType
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Select which fields to find the minimum value
    **/
    _min?: EmailCodeMinAggregateInputType
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Select which fields to find the maximum value
    **/
    _max?: EmailCodeMaxAggregateInputType
  }

  export type GetEmailCodeAggregateType<T extends EmailCodeAggregateArgs> = {
        [P in keyof T & keyof AggregateEmailCode]: P extends '_count' | 'count'
      ? T[P] extends true
        ? number
        : GetScalarType<T[P], AggregateEmailCode[P]>
      : GetScalarType<T[P], AggregateEmailCode[P]>
  }




  export type EmailCodeGroupByArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    where?: EmailCodeWhereInput
    orderBy?: EmailCodeOrderByWithAggregationInput | EmailCodeOrderByWithAggregationInput[]
    by: EmailCodeScalarFieldEnum[] | EmailCodeScalarFieldEnum
    having?: EmailCodeScalarWhereWithAggregatesInput
    take?: number
    skip?: number
    _count?: EmailCodeCountAggregateInputType | true
    _avg?: EmailCodeAvgAggregateInputType
    _sum?: EmailCodeSumAggregateInputType
    _min?: EmailCodeMinAggregateInputType
    _max?: EmailCodeMaxAggregateInputType
  }

  export type EmailCodeGroupByOutputType = {
    id: string
    userId: string
    purpose: string
    codeHash: string
    newEmail: string | null
    attempts: number
    expiresAt: Date
    consumedAt: Date | null
    sentVia: string
    createdAt: Date
    _count: EmailCodeCountAggregateOutputType | null
    _avg: EmailCodeAvgAggregateOutputType | null
    _sum: EmailCodeSumAggregateOutputType | null
    _min: EmailCodeMinAggregateOutputType | null
    _max: EmailCodeMaxAggregateOutputType | null
  }

  type GetEmailCodeGroupByPayload<T extends EmailCodeGroupByArgs> = Prisma.PrismaPromise<
    Array<
      PickEnumerable<EmailCodeGroupByOutputType, T['by']> &
        {
          [P in ((keyof T) & (keyof EmailCodeGroupByOutputType))]: P extends '_count'
            ? T[P] extends boolean
              ? number
              : GetScalarType<T[P], EmailCodeGroupByOutputType[P]>
            : GetScalarType<T[P], EmailCodeGroupByOutputType[P]>
        }
      >
    >


  export type EmailCodeSelect<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetSelect<{
    id?: boolean
    userId?: boolean
    purpose?: boolean
    codeHash?: boolean
    newEmail?: boolean
    attempts?: boolean
    expiresAt?: boolean
    consumedAt?: boolean
    sentVia?: boolean
    createdAt?: boolean
  }, ExtArgs["result"]["emailCode"]>

  export type EmailCodeSelectCreateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetSelect<{
    id?: boolean
    userId?: boolean
    purpose?: boolean
    codeHash?: boolean
    newEmail?: boolean
    attempts?: boolean
    expiresAt?: boolean
    consumedAt?: boolean
    sentVia?: boolean
    createdAt?: boolean
  }, ExtArgs["result"]["emailCode"]>

  export type EmailCodeSelectUpdateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetSelect<{
    id?: boolean
    userId?: boolean
    purpose?: boolean
    codeHash?: boolean
    newEmail?: boolean
    attempts?: boolean
    expiresAt?: boolean
    consumedAt?: boolean
    sentVia?: boolean
    createdAt?: boolean
  }, ExtArgs["result"]["emailCode"]>

  export type EmailCodeSelectScalar = {
    id?: boolean
    userId?: boolean
    purpose?: boolean
    codeHash?: boolean
    newEmail?: boolean
    attempts?: boolean
    expiresAt?: boolean
    consumedAt?: boolean
    sentVia?: boolean
    createdAt?: boolean
  }

  export type EmailCodeOmit<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetOmit<"id" | "userId" | "purpose" | "codeHash" | "newEmail" | "attempts" | "expiresAt" | "consumedAt" | "sentVia" | "createdAt", ExtArgs["result"]["emailCode"]>

  export type $EmailCodePayload<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    name: "EmailCode"
    objects: {}
    scalars: $Extensions.GetPayloadResult<{
      id: string
      userId: string
      /**
       * VERIFY_EMAIL, RESET_PASSWORD or CHANGE_EMAIL (see EmailCodePurpose in src/email-codes)
       */
      purpose: string
      /**
       * @DtoHide
       */
      codeHash: string
      /**
       * CHANGE_EMAIL only: where the code was sent, the email the account will get
       */
      newEmail: string | null
      /**
       * Wrong guesses so far; the code stops working at the limit
       */
      attempts: number
      expiresAt: Date
      consumedAt: Date | null
      /**
       * RESEND or OWN (see MailVia in src/mail): which server the code was sent through
       */
      sentVia: string
      createdAt: Date
    }, ExtArgs["result"]["emailCode"]>
    composites: {}
  }

  type EmailCodeGetPayload<S extends boolean | null | undefined | EmailCodeDefaultArgs> = $Result.GetResult<Prisma.$EmailCodePayload, S>

  type EmailCodeCountArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> =
    Omit<EmailCodeFindManyArgs, 'select' | 'include' | 'distinct' | 'omit'> & {
      select?: EmailCodeCountAggregateInputType | true
    }

  export interface EmailCodeDelegate<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs, GlobalOmitOptions = {}> {
    [K: symbol]: { types: Prisma.TypeMap<ExtArgs>['model']['EmailCode'], meta: { name: 'EmailCode' } }
    /**
     * Find zero or one EmailCode that matches the filter.
     * @param {EmailCodeFindUniqueArgs} args - Arguments to find a EmailCode
     * @example
     * // Get one EmailCode
     * const emailCode = await prisma.emailCode.findUnique({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findUnique<T extends EmailCodeFindUniqueArgs>(args: SelectSubset<T, EmailCodeFindUniqueArgs<ExtArgs>>): Prisma__EmailCodeClient<$Result.GetResult<Prisma.$EmailCodePayload<ExtArgs>, T, "findUnique", GlobalOmitOptions> | null, null, ExtArgs, GlobalOmitOptions>

    /**
     * Find one EmailCode that matches the filter or throw an error with `error.code='P2025'`
     * if no matches were found.
     * @param {EmailCodeFindUniqueOrThrowArgs} args - Arguments to find a EmailCode
     * @example
     * // Get one EmailCode
     * const emailCode = await prisma.emailCode.findUniqueOrThrow({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findUniqueOrThrow<T extends EmailCodeFindUniqueOrThrowArgs>(args: SelectSubset<T, EmailCodeFindUniqueOrThrowArgs<ExtArgs>>): Prisma__EmailCodeClient<$Result.GetResult<Prisma.$EmailCodePayload<ExtArgs>, T, "findUniqueOrThrow", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Find the first EmailCode that matches the filter.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {EmailCodeFindFirstArgs} args - Arguments to find a EmailCode
     * @example
     * // Get one EmailCode
     * const emailCode = await prisma.emailCode.findFirst({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findFirst<T extends EmailCodeFindFirstArgs>(args?: SelectSubset<T, EmailCodeFindFirstArgs<ExtArgs>>): Prisma__EmailCodeClient<$Result.GetResult<Prisma.$EmailCodePayload<ExtArgs>, T, "findFirst", GlobalOmitOptions> | null, null, ExtArgs, GlobalOmitOptions>

    /**
     * Find the first EmailCode that matches the filter or
     * throw `PrismaKnownClientError` with `P2025` code if no matches were found.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {EmailCodeFindFirstOrThrowArgs} args - Arguments to find a EmailCode
     * @example
     * // Get one EmailCode
     * const emailCode = await prisma.emailCode.findFirstOrThrow({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findFirstOrThrow<T extends EmailCodeFindFirstOrThrowArgs>(args?: SelectSubset<T, EmailCodeFindFirstOrThrowArgs<ExtArgs>>): Prisma__EmailCodeClient<$Result.GetResult<Prisma.$EmailCodePayload<ExtArgs>, T, "findFirstOrThrow", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Find zero or more EmailCodes that matches the filter.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {EmailCodeFindManyArgs} args - Arguments to filter and select certain fields only.
     * @example
     * // Get all EmailCodes
     * const emailCodes = await prisma.emailCode.findMany()
     * 
     * // Get first 10 EmailCodes
     * const emailCodes = await prisma.emailCode.findMany({ take: 10 })
     * 
     * // Only select the `id`
     * const emailCodeWithIdOnly = await prisma.emailCode.findMany({ select: { id: true } })
     * 
     */
    findMany<T extends EmailCodeFindManyArgs>(args?: SelectSubset<T, EmailCodeFindManyArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$EmailCodePayload<ExtArgs>, T, "findMany", GlobalOmitOptions>>

    /**
     * Create a EmailCode.
     * @param {EmailCodeCreateArgs} args - Arguments to create a EmailCode.
     * @example
     * // Create one EmailCode
     * const EmailCode = await prisma.emailCode.create({
     *   data: {
     *     // ... data to create a EmailCode
     *   }
     * })
     * 
     */
    create<T extends EmailCodeCreateArgs>(args: SelectSubset<T, EmailCodeCreateArgs<ExtArgs>>): Prisma__EmailCodeClient<$Result.GetResult<Prisma.$EmailCodePayload<ExtArgs>, T, "create", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Create many EmailCodes.
     * @param {EmailCodeCreateManyArgs} args - Arguments to create many EmailCodes.
     * @example
     * // Create many EmailCodes
     * const emailCode = await prisma.emailCode.createMany({
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     *     
     */
    createMany<T extends EmailCodeCreateManyArgs>(args?: SelectSubset<T, EmailCodeCreateManyArgs<ExtArgs>>): Prisma.PrismaPromise<BatchPayload>

    /**
     * Create many EmailCodes and returns the data saved in the database.
     * @param {EmailCodeCreateManyAndReturnArgs} args - Arguments to create many EmailCodes.
     * @example
     * // Create many EmailCodes
     * const emailCode = await prisma.emailCode.createManyAndReturn({
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * 
     * // Create many EmailCodes and only return the `id`
     * const emailCodeWithIdOnly = await prisma.emailCode.createManyAndReturn({
     *   select: { id: true },
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * 
     */
    createManyAndReturn<T extends EmailCodeCreateManyAndReturnArgs>(args?: SelectSubset<T, EmailCodeCreateManyAndReturnArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$EmailCodePayload<ExtArgs>, T, "createManyAndReturn", GlobalOmitOptions>>

    /**
     * Delete a EmailCode.
     * @param {EmailCodeDeleteArgs} args - Arguments to delete one EmailCode.
     * @example
     * // Delete one EmailCode
     * const EmailCode = await prisma.emailCode.delete({
     *   where: {
     *     // ... filter to delete one EmailCode
     *   }
     * })
     * 
     */
    delete<T extends EmailCodeDeleteArgs>(args: SelectSubset<T, EmailCodeDeleteArgs<ExtArgs>>): Prisma__EmailCodeClient<$Result.GetResult<Prisma.$EmailCodePayload<ExtArgs>, T, "delete", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Update one EmailCode.
     * @param {EmailCodeUpdateArgs} args - Arguments to update one EmailCode.
     * @example
     * // Update one EmailCode
     * const emailCode = await prisma.emailCode.update({
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: {
     *     // ... provide data here
     *   }
     * })
     * 
     */
    update<T extends EmailCodeUpdateArgs>(args: SelectSubset<T, EmailCodeUpdateArgs<ExtArgs>>): Prisma__EmailCodeClient<$Result.GetResult<Prisma.$EmailCodePayload<ExtArgs>, T, "update", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Delete zero or more EmailCodes.
     * @param {EmailCodeDeleteManyArgs} args - Arguments to filter EmailCodes to delete.
     * @example
     * // Delete a few EmailCodes
     * const { count } = await prisma.emailCode.deleteMany({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     * 
     */
    deleteMany<T extends EmailCodeDeleteManyArgs>(args?: SelectSubset<T, EmailCodeDeleteManyArgs<ExtArgs>>): Prisma.PrismaPromise<BatchPayload>

    /**
     * Update zero or more EmailCodes.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {EmailCodeUpdateManyArgs} args - Arguments to update one or more rows.
     * @example
     * // Update many EmailCodes
     * const emailCode = await prisma.emailCode.updateMany({
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: {
     *     // ... provide data here
     *   }
     * })
     * 
     */
    updateMany<T extends EmailCodeUpdateManyArgs>(args: SelectSubset<T, EmailCodeUpdateManyArgs<ExtArgs>>): Prisma.PrismaPromise<BatchPayload>

    /**
     * Update zero or more EmailCodes and returns the data updated in the database.
     * @param {EmailCodeUpdateManyAndReturnArgs} args - Arguments to update many EmailCodes.
     * @example
     * // Update many EmailCodes
     * const emailCode = await prisma.emailCode.updateManyAndReturn({
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * 
     * // Update zero or more EmailCodes and only return the `id`
     * const emailCodeWithIdOnly = await prisma.emailCode.updateManyAndReturn({
     *   select: { id: true },
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * 
     */
    updateManyAndReturn<T extends EmailCodeUpdateManyAndReturnArgs>(args: SelectSubset<T, EmailCodeUpdateManyAndReturnArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$EmailCodePayload<ExtArgs>, T, "updateManyAndReturn", GlobalOmitOptions>>

    /**
     * Create or update one EmailCode.
     * @param {EmailCodeUpsertArgs} args - Arguments to update or create a EmailCode.
     * @example
     * // Update or create a EmailCode
     * const emailCode = await prisma.emailCode.upsert({
     *   create: {
     *     // ... data to create a EmailCode
     *   },
     *   update: {
     *     // ... in case it already exists, update
     *   },
     *   where: {
     *     // ... the filter for the EmailCode we want to update
     *   }
     * })
     */
    upsert<T extends EmailCodeUpsertArgs>(args: SelectSubset<T, EmailCodeUpsertArgs<ExtArgs>>): Prisma__EmailCodeClient<$Result.GetResult<Prisma.$EmailCodePayload<ExtArgs>, T, "upsert", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>


    /**
     * Count the number of EmailCodes.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {EmailCodeCountArgs} args - Arguments to filter EmailCodes to count.
     * @example
     * // Count the number of EmailCodes
     * const count = await prisma.emailCode.count({
     *   where: {
     *     // ... the filter for the EmailCodes we want to count
     *   }
     * })
    **/
    count<T extends EmailCodeCountArgs>(
      args?: Subset<T, EmailCodeCountArgs>,
    ): Prisma.PrismaPromise<
      T extends $Utils.Record<'select', any>
        ? T['select'] extends true
          ? number
          : GetScalarType<T['select'], EmailCodeCountAggregateOutputType>
        : number
    >

    /**
     * Allows you to perform aggregations operations on a EmailCode.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {EmailCodeAggregateArgs} args - Select which aggregations you would like to apply and on what fields.
     * @example
     * // Ordered by age ascending
     * // Where email contains prisma.io
     * // Limited to the 10 users
     * const aggregations = await prisma.user.aggregate({
     *   _avg: {
     *     age: true,
     *   },
     *   where: {
     *     email: {
     *       contains: "prisma.io",
     *     },
     *   },
     *   orderBy: {
     *     age: "asc",
     *   },
     *   take: 10,
     * })
    **/
    aggregate<T extends EmailCodeAggregateArgs>(args: Subset<T, EmailCodeAggregateArgs>): Prisma.PrismaPromise<GetEmailCodeAggregateType<T>>

    /**
     * Group by EmailCode.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {EmailCodeGroupByArgs} args - Group by arguments.
     * @example
     * // Group by city, order by createdAt, get count
     * const result = await prisma.user.groupBy({
     *   by: ['city', 'createdAt'],
     *   orderBy: {
     *     createdAt: true
     *   },
     *   _count: {
     *     _all: true
     *   },
     * })
     * 
    **/
    groupBy<
      T extends EmailCodeGroupByArgs,
      HasSelectOrTake extends Or<
        Extends<'skip', Keys<T>>,
        Extends<'take', Keys<T>>
      >,
      OrderByArg extends True extends HasSelectOrTake
        ? { orderBy: EmailCodeGroupByArgs['orderBy'] }
        : { orderBy?: EmailCodeGroupByArgs['orderBy'] },
      OrderFields extends ExcludeUnderscoreKeys<Keys<MaybeTupleToUnion<T['orderBy']>>>,
      ByFields extends MaybeTupleToUnion<T['by']>,
      ByValid extends Has<ByFields, OrderFields>,
      HavingFields extends GetHavingFields<T['having']>,
      HavingValid extends Has<ByFields, HavingFields>,
      ByEmpty extends T['by'] extends never[] ? True : False,
      InputErrors extends ByEmpty extends True
      ? `Error: "by" must not be empty.`
      : HavingValid extends False
      ? {
          [P in HavingFields]: P extends ByFields
            ? never
            : P extends string
            ? `Error: Field "${P}" used in "having" needs to be provided in "by".`
            : [
                Error,
                'Field ',
                P,
                ` in "having" needs to be provided in "by"`,
              ]
        }[HavingFields]
      : 'take' extends Keys<T>
      ? 'orderBy' extends Keys<T>
        ? ByValid extends True
          ? {}
          : {
              [P in OrderFields]: P extends ByFields
                ? never
                : `Error: Field "${P}" in "orderBy" needs to be provided in "by"`
            }[OrderFields]
        : 'Error: If you provide "take", you also need to provide "orderBy"'
      : 'skip' extends Keys<T>
      ? 'orderBy' extends Keys<T>
        ? ByValid extends True
          ? {}
          : {
              [P in OrderFields]: P extends ByFields
                ? never
                : `Error: Field "${P}" in "orderBy" needs to be provided in "by"`
            }[OrderFields]
        : 'Error: If you provide "skip", you also need to provide "orderBy"'
      : ByValid extends True
      ? {}
      : {
          [P in OrderFields]: P extends ByFields
            ? never
            : `Error: Field "${P}" in "orderBy" needs to be provided in "by"`
        }[OrderFields]
    >(args: SubsetIntersection<T, EmailCodeGroupByArgs, OrderByArg> & InputErrors): {} extends InputErrors ? GetEmailCodeGroupByPayload<T> : Prisma.PrismaPromise<InputErrors>
  /**
   * Fields of the EmailCode model
   */
  readonly fields: EmailCodeFieldRefs;
  }

  /**
   * The delegate class that acts as a "Promise-like" for EmailCode.
   * Why is this prefixed with `Prisma__`?
   * Because we want to prevent naming conflicts as mentioned in
   * https://github.com/prisma/prisma-client-js/issues/707
   */
  export interface Prisma__EmailCodeClient<T, Null = never, ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs, GlobalOmitOptions = {}> extends Prisma.PrismaPromise<T> {
    readonly [Symbol.toStringTag]: "PrismaPromise"
    /**
     * Attaches callbacks for the resolution and/or rejection of the Promise.
     * @param onfulfilled The callback to execute when the Promise is resolved.
     * @param onrejected The callback to execute when the Promise is rejected.
     * @returns A Promise for the completion of which ever callback is executed.
     */
    then<TResult1 = T, TResult2 = never>(onfulfilled?: ((value: T) => TResult1 | PromiseLike<TResult1>) | undefined | null, onrejected?: ((reason: any) => TResult2 | PromiseLike<TResult2>) | undefined | null): $Utils.JsPromise<TResult1 | TResult2>
    /**
     * Attaches a callback for only the rejection of the Promise.
     * @param onrejected The callback to execute when the Promise is rejected.
     * @returns A Promise for the completion of the callback.
     */
    catch<TResult = never>(onrejected?: ((reason: any) => TResult | PromiseLike<TResult>) | undefined | null): $Utils.JsPromise<T | TResult>
    /**
     * Attaches a callback that is invoked when the Promise is settled (fulfilled or rejected). The
     * resolved value cannot be modified from the callback.
     * @param onfinally The callback to execute when the Promise is settled (fulfilled or rejected).
     * @returns A Promise for the completion of the callback.
     */
    finally(onfinally?: (() => void) | undefined | null): $Utils.JsPromise<T>
  }




  /**
   * Fields of the EmailCode model
   */
  interface EmailCodeFieldRefs {
    readonly id: FieldRef<"EmailCode", 'String'>
    readonly userId: FieldRef<"EmailCode", 'String'>
    readonly purpose: FieldRef<"EmailCode", 'String'>
    readonly codeHash: FieldRef<"EmailCode", 'String'>
    readonly newEmail: FieldRef<"EmailCode", 'String'>
    readonly attempts: FieldRef<"EmailCode", 'Int'>
    readonly expiresAt: FieldRef<"EmailCode", 'DateTime'>
    readonly consumedAt: FieldRef<"EmailCode", 'DateTime'>
    readonly sentVia: FieldRef<"EmailCode", 'String'>
    readonly createdAt: FieldRef<"EmailCode", 'DateTime'>
  }
    

  // Custom InputTypes
  /**
   * EmailCode findUnique
   */
  export type EmailCodeFindUniqueArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the EmailCode
     */
    select?: EmailCodeSelect<ExtArgs> | null
    /**
     * Omit specific fields from the EmailCode
     */
    omit?: EmailCodeOmit<ExtArgs> | null
    /**
     * Filter, which EmailCode to fetch.
     */
    where: EmailCodeWhereUniqueInput
  }

  /**
   * EmailCode findUniqueOrThrow
   */
  export type EmailCodeFindUniqueOrThrowArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the EmailCode
     */
    select?: EmailCodeSelect<ExtArgs> | null
    /**
     * Omit specific fields from the EmailCode
     */
    omit?: EmailCodeOmit<ExtArgs> | null
    /**
     * Filter, which EmailCode to fetch.
     */
    where: EmailCodeWhereUniqueInput
  }

  /**
   * EmailCode findFirst
   */
  export type EmailCodeFindFirstArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the EmailCode
     */
    select?: EmailCodeSelect<ExtArgs> | null
    /**
     * Omit specific fields from the EmailCode
     */
    omit?: EmailCodeOmit<ExtArgs> | null
    /**
     * Filter, which EmailCode to fetch.
     */
    where?: EmailCodeWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of EmailCodes to fetch.
     */
    orderBy?: EmailCodeOrderByWithRelationInput | EmailCodeOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for searching for EmailCodes.
     */
    cursor?: EmailCodeWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` EmailCodes from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` EmailCodes.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/distinct Distinct Docs}
     * 
     * Filter by unique combinations of EmailCodes.
     */
    distinct?: EmailCodeScalarFieldEnum | EmailCodeScalarFieldEnum[]
  }

  /**
   * EmailCode findFirstOrThrow
   */
  export type EmailCodeFindFirstOrThrowArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the EmailCode
     */
    select?: EmailCodeSelect<ExtArgs> | null
    /**
     * Omit specific fields from the EmailCode
     */
    omit?: EmailCodeOmit<ExtArgs> | null
    /**
     * Filter, which EmailCode to fetch.
     */
    where?: EmailCodeWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of EmailCodes to fetch.
     */
    orderBy?: EmailCodeOrderByWithRelationInput | EmailCodeOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for searching for EmailCodes.
     */
    cursor?: EmailCodeWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` EmailCodes from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` EmailCodes.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/distinct Distinct Docs}
     * 
     * Filter by unique combinations of EmailCodes.
     */
    distinct?: EmailCodeScalarFieldEnum | EmailCodeScalarFieldEnum[]
  }

  /**
   * EmailCode findMany
   */
  export type EmailCodeFindManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the EmailCode
     */
    select?: EmailCodeSelect<ExtArgs> | null
    /**
     * Omit specific fields from the EmailCode
     */
    omit?: EmailCodeOmit<ExtArgs> | null
    /**
     * Filter, which EmailCodes to fetch.
     */
    where?: EmailCodeWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of EmailCodes to fetch.
     */
    orderBy?: EmailCodeOrderByWithRelationInput | EmailCodeOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for listing EmailCodes.
     */
    cursor?: EmailCodeWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` EmailCodes from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` EmailCodes.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/distinct Distinct Docs}
     * 
     * Filter by unique combinations of EmailCodes.
     */
    distinct?: EmailCodeScalarFieldEnum | EmailCodeScalarFieldEnum[]
  }

  /**
   * EmailCode create
   */
  export type EmailCodeCreateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the EmailCode
     */
    select?: EmailCodeSelect<ExtArgs> | null
    /**
     * Omit specific fields from the EmailCode
     */
    omit?: EmailCodeOmit<ExtArgs> | null
    /**
     * The data needed to create a EmailCode.
     */
    data: XOR<EmailCodeCreateInput, EmailCodeUncheckedCreateInput>
  }

  /**
   * EmailCode createMany
   */
  export type EmailCodeCreateManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * The data used to create many EmailCodes.
     */
    data: EmailCodeCreateManyInput | EmailCodeCreateManyInput[]
    skipDuplicates?: boolean
  }

  /**
   * EmailCode createManyAndReturn
   */
  export type EmailCodeCreateManyAndReturnArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the EmailCode
     */
    select?: EmailCodeSelectCreateManyAndReturn<ExtArgs> | null
    /**
     * Omit specific fields from the EmailCode
     */
    omit?: EmailCodeOmit<ExtArgs> | null
    /**
     * The data used to create many EmailCodes.
     */
    data: EmailCodeCreateManyInput | EmailCodeCreateManyInput[]
    skipDuplicates?: boolean
  }

  /**
   * EmailCode update
   */
  export type EmailCodeUpdateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the EmailCode
     */
    select?: EmailCodeSelect<ExtArgs> | null
    /**
     * Omit specific fields from the EmailCode
     */
    omit?: EmailCodeOmit<ExtArgs> | null
    /**
     * The data needed to update a EmailCode.
     */
    data: XOR<EmailCodeUpdateInput, EmailCodeUncheckedUpdateInput>
    /**
     * Choose, which EmailCode to update.
     */
    where: EmailCodeWhereUniqueInput
  }

  /**
   * EmailCode updateMany
   */
  export type EmailCodeUpdateManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * The data used to update EmailCodes.
     */
    data: XOR<EmailCodeUpdateManyMutationInput, EmailCodeUncheckedUpdateManyInput>
    /**
     * Filter which EmailCodes to update
     */
    where?: EmailCodeWhereInput
    /**
     * Limit how many EmailCodes to update.
     */
    limit?: number
  }

  /**
   * EmailCode updateManyAndReturn
   */
  export type EmailCodeUpdateManyAndReturnArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the EmailCode
     */
    select?: EmailCodeSelectUpdateManyAndReturn<ExtArgs> | null
    /**
     * Omit specific fields from the EmailCode
     */
    omit?: EmailCodeOmit<ExtArgs> | null
    /**
     * The data used to update EmailCodes.
     */
    data: XOR<EmailCodeUpdateManyMutationInput, EmailCodeUncheckedUpdateManyInput>
    /**
     * Filter which EmailCodes to update
     */
    where?: EmailCodeWhereInput
    /**
     * Limit how many EmailCodes to update.
     */
    limit?: number
  }

  /**
   * EmailCode upsert
   */
  export type EmailCodeUpsertArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the EmailCode
     */
    select?: EmailCodeSelect<ExtArgs> | null
    /**
     * Omit specific fields from the EmailCode
     */
    omit?: EmailCodeOmit<ExtArgs> | null
    /**
     * The filter to search for the EmailCode to update in case it exists.
     */
    where: EmailCodeWhereUniqueInput
    /**
     * In case the EmailCode found by the `where` argument doesn't exist, create a new EmailCode with this data.
     */
    create: XOR<EmailCodeCreateInput, EmailCodeUncheckedCreateInput>
    /**
     * In case the EmailCode was found with the provided `where` argument, update it with this data.
     */
    update: XOR<EmailCodeUpdateInput, EmailCodeUncheckedUpdateInput>
  }

  /**
   * EmailCode delete
   */
  export type EmailCodeDeleteArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the EmailCode
     */
    select?: EmailCodeSelect<ExtArgs> | null
    /**
     * Omit specific fields from the EmailCode
     */
    omit?: EmailCodeOmit<ExtArgs> | null
    /**
     * Filter which EmailCode to delete.
     */
    where: EmailCodeWhereUniqueInput
  }

  /**
   * EmailCode deleteMany
   */
  export type EmailCodeDeleteManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Filter which EmailCodes to delete
     */
    where?: EmailCodeWhereInput
    /**
     * Limit how many EmailCodes to delete.
     */
    limit?: number
  }

  /**
   * EmailCode without action
   */
  export type EmailCodeDefaultArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the EmailCode
     */
    select?: EmailCodeSelect<ExtArgs> | null
    /**
     * Omit specific fields from the EmailCode
     */
    omit?: EmailCodeOmit<ExtArgs> | null
  }


  /**
   * Model AccountDeletion
   */

  export type AggregateAccountDeletion = {
    _count: AccountDeletionCountAggregateOutputType | null
    _min: AccountDeletionMinAggregateOutputType | null
    _max: AccountDeletionMaxAggregateOutputType | null
  }

  export type AccountDeletionMinAggregateOutputType = {
    userId: string | null
    requestedAt: Date | null
  }

  export type AccountDeletionMaxAggregateOutputType = {
    userId: string | null
    requestedAt: Date | null
  }

  export type AccountDeletionCountAggregateOutputType = {
    userId: number
    requestedAt: number
    _all: number
  }


  export type AccountDeletionMinAggregateInputType = {
    userId?: true
    requestedAt?: true
  }

  export type AccountDeletionMaxAggregateInputType = {
    userId?: true
    requestedAt?: true
  }

  export type AccountDeletionCountAggregateInputType = {
    userId?: true
    requestedAt?: true
    _all?: true
  }

  export type AccountDeletionAggregateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Filter which AccountDeletion to aggregate.
     */
    where?: AccountDeletionWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of AccountDeletions to fetch.
     */
    orderBy?: AccountDeletionOrderByWithRelationInput | AccountDeletionOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the start position
     */
    cursor?: AccountDeletionWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` AccountDeletions from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` AccountDeletions.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Count returned AccountDeletions
    **/
    _count?: true | AccountDeletionCountAggregateInputType
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Select which fields to find the minimum value
    **/
    _min?: AccountDeletionMinAggregateInputType
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Select which fields to find the maximum value
    **/
    _max?: AccountDeletionMaxAggregateInputType
  }

  export type GetAccountDeletionAggregateType<T extends AccountDeletionAggregateArgs> = {
        [P in keyof T & keyof AggregateAccountDeletion]: P extends '_count' | 'count'
      ? T[P] extends true
        ? number
        : GetScalarType<T[P], AggregateAccountDeletion[P]>
      : GetScalarType<T[P], AggregateAccountDeletion[P]>
  }




  export type AccountDeletionGroupByArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    where?: AccountDeletionWhereInput
    orderBy?: AccountDeletionOrderByWithAggregationInput | AccountDeletionOrderByWithAggregationInput[]
    by: AccountDeletionScalarFieldEnum[] | AccountDeletionScalarFieldEnum
    having?: AccountDeletionScalarWhereWithAggregatesInput
    take?: number
    skip?: number
    _count?: AccountDeletionCountAggregateInputType | true
    _min?: AccountDeletionMinAggregateInputType
    _max?: AccountDeletionMaxAggregateInputType
  }

  export type AccountDeletionGroupByOutputType = {
    userId: string
    requestedAt: Date
    _count: AccountDeletionCountAggregateOutputType | null
    _min: AccountDeletionMinAggregateOutputType | null
    _max: AccountDeletionMaxAggregateOutputType | null
  }

  type GetAccountDeletionGroupByPayload<T extends AccountDeletionGroupByArgs> = Prisma.PrismaPromise<
    Array<
      PickEnumerable<AccountDeletionGroupByOutputType, T['by']> &
        {
          [P in ((keyof T) & (keyof AccountDeletionGroupByOutputType))]: P extends '_count'
            ? T[P] extends boolean
              ? number
              : GetScalarType<T[P], AccountDeletionGroupByOutputType[P]>
            : GetScalarType<T[P], AccountDeletionGroupByOutputType[P]>
        }
      >
    >


  export type AccountDeletionSelect<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetSelect<{
    userId?: boolean
    requestedAt?: boolean
  }, ExtArgs["result"]["accountDeletion"]>

  export type AccountDeletionSelectCreateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetSelect<{
    userId?: boolean
    requestedAt?: boolean
  }, ExtArgs["result"]["accountDeletion"]>

  export type AccountDeletionSelectUpdateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetSelect<{
    userId?: boolean
    requestedAt?: boolean
  }, ExtArgs["result"]["accountDeletion"]>

  export type AccountDeletionSelectScalar = {
    userId?: boolean
    requestedAt?: boolean
  }

  export type AccountDeletionOmit<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetOmit<"userId" | "requestedAt", ExtArgs["result"]["accountDeletion"]>

  export type $AccountDeletionPayload<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    name: "AccountDeletion"
    objects: {}
    scalars: $Extensions.GetPayloadResult<{
      userId: string
      requestedAt: Date
    }, ExtArgs["result"]["accountDeletion"]>
    composites: {}
  }

  type AccountDeletionGetPayload<S extends boolean | null | undefined | AccountDeletionDefaultArgs> = $Result.GetResult<Prisma.$AccountDeletionPayload, S>

  type AccountDeletionCountArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> =
    Omit<AccountDeletionFindManyArgs, 'select' | 'include' | 'distinct' | 'omit'> & {
      select?: AccountDeletionCountAggregateInputType | true
    }

  export interface AccountDeletionDelegate<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs, GlobalOmitOptions = {}> {
    [K: symbol]: { types: Prisma.TypeMap<ExtArgs>['model']['AccountDeletion'], meta: { name: 'AccountDeletion' } }
    /**
     * Find zero or one AccountDeletion that matches the filter.
     * @param {AccountDeletionFindUniqueArgs} args - Arguments to find a AccountDeletion
     * @example
     * // Get one AccountDeletion
     * const accountDeletion = await prisma.accountDeletion.findUnique({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findUnique<T extends AccountDeletionFindUniqueArgs>(args: SelectSubset<T, AccountDeletionFindUniqueArgs<ExtArgs>>): Prisma__AccountDeletionClient<$Result.GetResult<Prisma.$AccountDeletionPayload<ExtArgs>, T, "findUnique", GlobalOmitOptions> | null, null, ExtArgs, GlobalOmitOptions>

    /**
     * Find one AccountDeletion that matches the filter or throw an error with `error.code='P2025'`
     * if no matches were found.
     * @param {AccountDeletionFindUniqueOrThrowArgs} args - Arguments to find a AccountDeletion
     * @example
     * // Get one AccountDeletion
     * const accountDeletion = await prisma.accountDeletion.findUniqueOrThrow({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findUniqueOrThrow<T extends AccountDeletionFindUniqueOrThrowArgs>(args: SelectSubset<T, AccountDeletionFindUniqueOrThrowArgs<ExtArgs>>): Prisma__AccountDeletionClient<$Result.GetResult<Prisma.$AccountDeletionPayload<ExtArgs>, T, "findUniqueOrThrow", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Find the first AccountDeletion that matches the filter.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {AccountDeletionFindFirstArgs} args - Arguments to find a AccountDeletion
     * @example
     * // Get one AccountDeletion
     * const accountDeletion = await prisma.accountDeletion.findFirst({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findFirst<T extends AccountDeletionFindFirstArgs>(args?: SelectSubset<T, AccountDeletionFindFirstArgs<ExtArgs>>): Prisma__AccountDeletionClient<$Result.GetResult<Prisma.$AccountDeletionPayload<ExtArgs>, T, "findFirst", GlobalOmitOptions> | null, null, ExtArgs, GlobalOmitOptions>

    /**
     * Find the first AccountDeletion that matches the filter or
     * throw `PrismaKnownClientError` with `P2025` code if no matches were found.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {AccountDeletionFindFirstOrThrowArgs} args - Arguments to find a AccountDeletion
     * @example
     * // Get one AccountDeletion
     * const accountDeletion = await prisma.accountDeletion.findFirstOrThrow({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findFirstOrThrow<T extends AccountDeletionFindFirstOrThrowArgs>(args?: SelectSubset<T, AccountDeletionFindFirstOrThrowArgs<ExtArgs>>): Prisma__AccountDeletionClient<$Result.GetResult<Prisma.$AccountDeletionPayload<ExtArgs>, T, "findFirstOrThrow", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Find zero or more AccountDeletions that matches the filter.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {AccountDeletionFindManyArgs} args - Arguments to filter and select certain fields only.
     * @example
     * // Get all AccountDeletions
     * const accountDeletions = await prisma.accountDeletion.findMany()
     * 
     * // Get first 10 AccountDeletions
     * const accountDeletions = await prisma.accountDeletion.findMany({ take: 10 })
     * 
     * // Only select the `userId`
     * const accountDeletionWithUserIdOnly = await prisma.accountDeletion.findMany({ select: { userId: true } })
     * 
     */
    findMany<T extends AccountDeletionFindManyArgs>(args?: SelectSubset<T, AccountDeletionFindManyArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$AccountDeletionPayload<ExtArgs>, T, "findMany", GlobalOmitOptions>>

    /**
     * Create a AccountDeletion.
     * @param {AccountDeletionCreateArgs} args - Arguments to create a AccountDeletion.
     * @example
     * // Create one AccountDeletion
     * const AccountDeletion = await prisma.accountDeletion.create({
     *   data: {
     *     // ... data to create a AccountDeletion
     *   }
     * })
     * 
     */
    create<T extends AccountDeletionCreateArgs>(args: SelectSubset<T, AccountDeletionCreateArgs<ExtArgs>>): Prisma__AccountDeletionClient<$Result.GetResult<Prisma.$AccountDeletionPayload<ExtArgs>, T, "create", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Create many AccountDeletions.
     * @param {AccountDeletionCreateManyArgs} args - Arguments to create many AccountDeletions.
     * @example
     * // Create many AccountDeletions
     * const accountDeletion = await prisma.accountDeletion.createMany({
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     *     
     */
    createMany<T extends AccountDeletionCreateManyArgs>(args?: SelectSubset<T, AccountDeletionCreateManyArgs<ExtArgs>>): Prisma.PrismaPromise<BatchPayload>

    /**
     * Create many AccountDeletions and returns the data saved in the database.
     * @param {AccountDeletionCreateManyAndReturnArgs} args - Arguments to create many AccountDeletions.
     * @example
     * // Create many AccountDeletions
     * const accountDeletion = await prisma.accountDeletion.createManyAndReturn({
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * 
     * // Create many AccountDeletions and only return the `userId`
     * const accountDeletionWithUserIdOnly = await prisma.accountDeletion.createManyAndReturn({
     *   select: { userId: true },
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * 
     */
    createManyAndReturn<T extends AccountDeletionCreateManyAndReturnArgs>(args?: SelectSubset<T, AccountDeletionCreateManyAndReturnArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$AccountDeletionPayload<ExtArgs>, T, "createManyAndReturn", GlobalOmitOptions>>

    /**
     * Delete a AccountDeletion.
     * @param {AccountDeletionDeleteArgs} args - Arguments to delete one AccountDeletion.
     * @example
     * // Delete one AccountDeletion
     * const AccountDeletion = await prisma.accountDeletion.delete({
     *   where: {
     *     // ... filter to delete one AccountDeletion
     *   }
     * })
     * 
     */
    delete<T extends AccountDeletionDeleteArgs>(args: SelectSubset<T, AccountDeletionDeleteArgs<ExtArgs>>): Prisma__AccountDeletionClient<$Result.GetResult<Prisma.$AccountDeletionPayload<ExtArgs>, T, "delete", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Update one AccountDeletion.
     * @param {AccountDeletionUpdateArgs} args - Arguments to update one AccountDeletion.
     * @example
     * // Update one AccountDeletion
     * const accountDeletion = await prisma.accountDeletion.update({
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: {
     *     // ... provide data here
     *   }
     * })
     * 
     */
    update<T extends AccountDeletionUpdateArgs>(args: SelectSubset<T, AccountDeletionUpdateArgs<ExtArgs>>): Prisma__AccountDeletionClient<$Result.GetResult<Prisma.$AccountDeletionPayload<ExtArgs>, T, "update", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Delete zero or more AccountDeletions.
     * @param {AccountDeletionDeleteManyArgs} args - Arguments to filter AccountDeletions to delete.
     * @example
     * // Delete a few AccountDeletions
     * const { count } = await prisma.accountDeletion.deleteMany({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     * 
     */
    deleteMany<T extends AccountDeletionDeleteManyArgs>(args?: SelectSubset<T, AccountDeletionDeleteManyArgs<ExtArgs>>): Prisma.PrismaPromise<BatchPayload>

    /**
     * Update zero or more AccountDeletions.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {AccountDeletionUpdateManyArgs} args - Arguments to update one or more rows.
     * @example
     * // Update many AccountDeletions
     * const accountDeletion = await prisma.accountDeletion.updateMany({
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: {
     *     // ... provide data here
     *   }
     * })
     * 
     */
    updateMany<T extends AccountDeletionUpdateManyArgs>(args: SelectSubset<T, AccountDeletionUpdateManyArgs<ExtArgs>>): Prisma.PrismaPromise<BatchPayload>

    /**
     * Update zero or more AccountDeletions and returns the data updated in the database.
     * @param {AccountDeletionUpdateManyAndReturnArgs} args - Arguments to update many AccountDeletions.
     * @example
     * // Update many AccountDeletions
     * const accountDeletion = await prisma.accountDeletion.updateManyAndReturn({
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * 
     * // Update zero or more AccountDeletions and only return the `userId`
     * const accountDeletionWithUserIdOnly = await prisma.accountDeletion.updateManyAndReturn({
     *   select: { userId: true },
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * 
     */
    updateManyAndReturn<T extends AccountDeletionUpdateManyAndReturnArgs>(args: SelectSubset<T, AccountDeletionUpdateManyAndReturnArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$AccountDeletionPayload<ExtArgs>, T, "updateManyAndReturn", GlobalOmitOptions>>

    /**
     * Create or update one AccountDeletion.
     * @param {AccountDeletionUpsertArgs} args - Arguments to update or create a AccountDeletion.
     * @example
     * // Update or create a AccountDeletion
     * const accountDeletion = await prisma.accountDeletion.upsert({
     *   create: {
     *     // ... data to create a AccountDeletion
     *   },
     *   update: {
     *     // ... in case it already exists, update
     *   },
     *   where: {
     *     // ... the filter for the AccountDeletion we want to update
     *   }
     * })
     */
    upsert<T extends AccountDeletionUpsertArgs>(args: SelectSubset<T, AccountDeletionUpsertArgs<ExtArgs>>): Prisma__AccountDeletionClient<$Result.GetResult<Prisma.$AccountDeletionPayload<ExtArgs>, T, "upsert", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>


    /**
     * Count the number of AccountDeletions.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {AccountDeletionCountArgs} args - Arguments to filter AccountDeletions to count.
     * @example
     * // Count the number of AccountDeletions
     * const count = await prisma.accountDeletion.count({
     *   where: {
     *     // ... the filter for the AccountDeletions we want to count
     *   }
     * })
    **/
    count<T extends AccountDeletionCountArgs>(
      args?: Subset<T, AccountDeletionCountArgs>,
    ): Prisma.PrismaPromise<
      T extends $Utils.Record<'select', any>
        ? T['select'] extends true
          ? number
          : GetScalarType<T['select'], AccountDeletionCountAggregateOutputType>
        : number
    >

    /**
     * Allows you to perform aggregations operations on a AccountDeletion.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {AccountDeletionAggregateArgs} args - Select which aggregations you would like to apply and on what fields.
     * @example
     * // Ordered by age ascending
     * // Where email contains prisma.io
     * // Limited to the 10 users
     * const aggregations = await prisma.user.aggregate({
     *   _avg: {
     *     age: true,
     *   },
     *   where: {
     *     email: {
     *       contains: "prisma.io",
     *     },
     *   },
     *   orderBy: {
     *     age: "asc",
     *   },
     *   take: 10,
     * })
    **/
    aggregate<T extends AccountDeletionAggregateArgs>(args: Subset<T, AccountDeletionAggregateArgs>): Prisma.PrismaPromise<GetAccountDeletionAggregateType<T>>

    /**
     * Group by AccountDeletion.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {AccountDeletionGroupByArgs} args - Group by arguments.
     * @example
     * // Group by city, order by createdAt, get count
     * const result = await prisma.user.groupBy({
     *   by: ['city', 'createdAt'],
     *   orderBy: {
     *     createdAt: true
     *   },
     *   _count: {
     *     _all: true
     *   },
     * })
     * 
    **/
    groupBy<
      T extends AccountDeletionGroupByArgs,
      HasSelectOrTake extends Or<
        Extends<'skip', Keys<T>>,
        Extends<'take', Keys<T>>
      >,
      OrderByArg extends True extends HasSelectOrTake
        ? { orderBy: AccountDeletionGroupByArgs['orderBy'] }
        : { orderBy?: AccountDeletionGroupByArgs['orderBy'] },
      OrderFields extends ExcludeUnderscoreKeys<Keys<MaybeTupleToUnion<T['orderBy']>>>,
      ByFields extends MaybeTupleToUnion<T['by']>,
      ByValid extends Has<ByFields, OrderFields>,
      HavingFields extends GetHavingFields<T['having']>,
      HavingValid extends Has<ByFields, HavingFields>,
      ByEmpty extends T['by'] extends never[] ? True : False,
      InputErrors extends ByEmpty extends True
      ? `Error: "by" must not be empty.`
      : HavingValid extends False
      ? {
          [P in HavingFields]: P extends ByFields
            ? never
            : P extends string
            ? `Error: Field "${P}" used in "having" needs to be provided in "by".`
            : [
                Error,
                'Field ',
                P,
                ` in "having" needs to be provided in "by"`,
              ]
        }[HavingFields]
      : 'take' extends Keys<T>
      ? 'orderBy' extends Keys<T>
        ? ByValid extends True
          ? {}
          : {
              [P in OrderFields]: P extends ByFields
                ? never
                : `Error: Field "${P}" in "orderBy" needs to be provided in "by"`
            }[OrderFields]
        : 'Error: If you provide "take", you also need to provide "orderBy"'
      : 'skip' extends Keys<T>
      ? 'orderBy' extends Keys<T>
        ? ByValid extends True
          ? {}
          : {
              [P in OrderFields]: P extends ByFields
                ? never
                : `Error: Field "${P}" in "orderBy" needs to be provided in "by"`
            }[OrderFields]
        : 'Error: If you provide "skip", you also need to provide "orderBy"'
      : ByValid extends True
      ? {}
      : {
          [P in OrderFields]: P extends ByFields
            ? never
            : `Error: Field "${P}" in "orderBy" needs to be provided in "by"`
        }[OrderFields]
    >(args: SubsetIntersection<T, AccountDeletionGroupByArgs, OrderByArg> & InputErrors): {} extends InputErrors ? GetAccountDeletionGroupByPayload<T> : Prisma.PrismaPromise<InputErrors>
  /**
   * Fields of the AccountDeletion model
   */
  readonly fields: AccountDeletionFieldRefs;
  }

  /**
   * The delegate class that acts as a "Promise-like" for AccountDeletion.
   * Why is this prefixed with `Prisma__`?
   * Because we want to prevent naming conflicts as mentioned in
   * https://github.com/prisma/prisma-client-js/issues/707
   */
  export interface Prisma__AccountDeletionClient<T, Null = never, ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs, GlobalOmitOptions = {}> extends Prisma.PrismaPromise<T> {
    readonly [Symbol.toStringTag]: "PrismaPromise"
    /**
     * Attaches callbacks for the resolution and/or rejection of the Promise.
     * @param onfulfilled The callback to execute when the Promise is resolved.
     * @param onrejected The callback to execute when the Promise is rejected.
     * @returns A Promise for the completion of which ever callback is executed.
     */
    then<TResult1 = T, TResult2 = never>(onfulfilled?: ((value: T) => TResult1 | PromiseLike<TResult1>) | undefined | null, onrejected?: ((reason: any) => TResult2 | PromiseLike<TResult2>) | undefined | null): $Utils.JsPromise<TResult1 | TResult2>
    /**
     * Attaches a callback for only the rejection of the Promise.
     * @param onrejected The callback to execute when the Promise is rejected.
     * @returns A Promise for the completion of the callback.
     */
    catch<TResult = never>(onrejected?: ((reason: any) => TResult | PromiseLike<TResult>) | undefined | null): $Utils.JsPromise<T | TResult>
    /**
     * Attaches a callback that is invoked when the Promise is settled (fulfilled or rejected). The
     * resolved value cannot be modified from the callback.
     * @param onfinally The callback to execute when the Promise is settled (fulfilled or rejected).
     * @returns A Promise for the completion of the callback.
     */
    finally(onfinally?: (() => void) | undefined | null): $Utils.JsPromise<T>
  }




  /**
   * Fields of the AccountDeletion model
   */
  interface AccountDeletionFieldRefs {
    readonly userId: FieldRef<"AccountDeletion", 'String'>
    readonly requestedAt: FieldRef<"AccountDeletion", 'DateTime'>
  }
    

  // Custom InputTypes
  /**
   * AccountDeletion findUnique
   */
  export type AccountDeletionFindUniqueArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the AccountDeletion
     */
    select?: AccountDeletionSelect<ExtArgs> | null
    /**
     * Omit specific fields from the AccountDeletion
     */
    omit?: AccountDeletionOmit<ExtArgs> | null
    /**
     * Filter, which AccountDeletion to fetch.
     */
    where: AccountDeletionWhereUniqueInput
  }

  /**
   * AccountDeletion findUniqueOrThrow
   */
  export type AccountDeletionFindUniqueOrThrowArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the AccountDeletion
     */
    select?: AccountDeletionSelect<ExtArgs> | null
    /**
     * Omit specific fields from the AccountDeletion
     */
    omit?: AccountDeletionOmit<ExtArgs> | null
    /**
     * Filter, which AccountDeletion to fetch.
     */
    where: AccountDeletionWhereUniqueInput
  }

  /**
   * AccountDeletion findFirst
   */
  export type AccountDeletionFindFirstArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the AccountDeletion
     */
    select?: AccountDeletionSelect<ExtArgs> | null
    /**
     * Omit specific fields from the AccountDeletion
     */
    omit?: AccountDeletionOmit<ExtArgs> | null
    /**
     * Filter, which AccountDeletion to fetch.
     */
    where?: AccountDeletionWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of AccountDeletions to fetch.
     */
    orderBy?: AccountDeletionOrderByWithRelationInput | AccountDeletionOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for searching for AccountDeletions.
     */
    cursor?: AccountDeletionWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` AccountDeletions from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` AccountDeletions.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/distinct Distinct Docs}
     * 
     * Filter by unique combinations of AccountDeletions.
     */
    distinct?: AccountDeletionScalarFieldEnum | AccountDeletionScalarFieldEnum[]
  }

  /**
   * AccountDeletion findFirstOrThrow
   */
  export type AccountDeletionFindFirstOrThrowArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the AccountDeletion
     */
    select?: AccountDeletionSelect<ExtArgs> | null
    /**
     * Omit specific fields from the AccountDeletion
     */
    omit?: AccountDeletionOmit<ExtArgs> | null
    /**
     * Filter, which AccountDeletion to fetch.
     */
    where?: AccountDeletionWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of AccountDeletions to fetch.
     */
    orderBy?: AccountDeletionOrderByWithRelationInput | AccountDeletionOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for searching for AccountDeletions.
     */
    cursor?: AccountDeletionWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` AccountDeletions from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` AccountDeletions.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/distinct Distinct Docs}
     * 
     * Filter by unique combinations of AccountDeletions.
     */
    distinct?: AccountDeletionScalarFieldEnum | AccountDeletionScalarFieldEnum[]
  }

  /**
   * AccountDeletion findMany
   */
  export type AccountDeletionFindManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the AccountDeletion
     */
    select?: AccountDeletionSelect<ExtArgs> | null
    /**
     * Omit specific fields from the AccountDeletion
     */
    omit?: AccountDeletionOmit<ExtArgs> | null
    /**
     * Filter, which AccountDeletions to fetch.
     */
    where?: AccountDeletionWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of AccountDeletions to fetch.
     */
    orderBy?: AccountDeletionOrderByWithRelationInput | AccountDeletionOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for listing AccountDeletions.
     */
    cursor?: AccountDeletionWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` AccountDeletions from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` AccountDeletions.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/distinct Distinct Docs}
     * 
     * Filter by unique combinations of AccountDeletions.
     */
    distinct?: AccountDeletionScalarFieldEnum | AccountDeletionScalarFieldEnum[]
  }

  /**
   * AccountDeletion create
   */
  export type AccountDeletionCreateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the AccountDeletion
     */
    select?: AccountDeletionSelect<ExtArgs> | null
    /**
     * Omit specific fields from the AccountDeletion
     */
    omit?: AccountDeletionOmit<ExtArgs> | null
    /**
     * The data needed to create a AccountDeletion.
     */
    data: XOR<AccountDeletionCreateInput, AccountDeletionUncheckedCreateInput>
  }

  /**
   * AccountDeletion createMany
   */
  export type AccountDeletionCreateManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * The data used to create many AccountDeletions.
     */
    data: AccountDeletionCreateManyInput | AccountDeletionCreateManyInput[]
    skipDuplicates?: boolean
  }

  /**
   * AccountDeletion createManyAndReturn
   */
  export type AccountDeletionCreateManyAndReturnArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the AccountDeletion
     */
    select?: AccountDeletionSelectCreateManyAndReturn<ExtArgs> | null
    /**
     * Omit specific fields from the AccountDeletion
     */
    omit?: AccountDeletionOmit<ExtArgs> | null
    /**
     * The data used to create many AccountDeletions.
     */
    data: AccountDeletionCreateManyInput | AccountDeletionCreateManyInput[]
    skipDuplicates?: boolean
  }

  /**
   * AccountDeletion update
   */
  export type AccountDeletionUpdateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the AccountDeletion
     */
    select?: AccountDeletionSelect<ExtArgs> | null
    /**
     * Omit specific fields from the AccountDeletion
     */
    omit?: AccountDeletionOmit<ExtArgs> | null
    /**
     * The data needed to update a AccountDeletion.
     */
    data: XOR<AccountDeletionUpdateInput, AccountDeletionUncheckedUpdateInput>
    /**
     * Choose, which AccountDeletion to update.
     */
    where: AccountDeletionWhereUniqueInput
  }

  /**
   * AccountDeletion updateMany
   */
  export type AccountDeletionUpdateManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * The data used to update AccountDeletions.
     */
    data: XOR<AccountDeletionUpdateManyMutationInput, AccountDeletionUncheckedUpdateManyInput>
    /**
     * Filter which AccountDeletions to update
     */
    where?: AccountDeletionWhereInput
    /**
     * Limit how many AccountDeletions to update.
     */
    limit?: number
  }

  /**
   * AccountDeletion updateManyAndReturn
   */
  export type AccountDeletionUpdateManyAndReturnArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the AccountDeletion
     */
    select?: AccountDeletionSelectUpdateManyAndReturn<ExtArgs> | null
    /**
     * Omit specific fields from the AccountDeletion
     */
    omit?: AccountDeletionOmit<ExtArgs> | null
    /**
     * The data used to update AccountDeletions.
     */
    data: XOR<AccountDeletionUpdateManyMutationInput, AccountDeletionUncheckedUpdateManyInput>
    /**
     * Filter which AccountDeletions to update
     */
    where?: AccountDeletionWhereInput
    /**
     * Limit how many AccountDeletions to update.
     */
    limit?: number
  }

  /**
   * AccountDeletion upsert
   */
  export type AccountDeletionUpsertArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the AccountDeletion
     */
    select?: AccountDeletionSelect<ExtArgs> | null
    /**
     * Omit specific fields from the AccountDeletion
     */
    omit?: AccountDeletionOmit<ExtArgs> | null
    /**
     * The filter to search for the AccountDeletion to update in case it exists.
     */
    where: AccountDeletionWhereUniqueInput
    /**
     * In case the AccountDeletion found by the `where` argument doesn't exist, create a new AccountDeletion with this data.
     */
    create: XOR<AccountDeletionCreateInput, AccountDeletionUncheckedCreateInput>
    /**
     * In case the AccountDeletion was found with the provided `where` argument, update it with this data.
     */
    update: XOR<AccountDeletionUpdateInput, AccountDeletionUncheckedUpdateInput>
  }

  /**
   * AccountDeletion delete
   */
  export type AccountDeletionDeleteArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the AccountDeletion
     */
    select?: AccountDeletionSelect<ExtArgs> | null
    /**
     * Omit specific fields from the AccountDeletion
     */
    omit?: AccountDeletionOmit<ExtArgs> | null
    /**
     * Filter which AccountDeletion to delete.
     */
    where: AccountDeletionWhereUniqueInput
  }

  /**
   * AccountDeletion deleteMany
   */
  export type AccountDeletionDeleteManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Filter which AccountDeletions to delete
     */
    where?: AccountDeletionWhereInput
    /**
     * Limit how many AccountDeletions to delete.
     */
    limit?: number
  }

  /**
   * AccountDeletion without action
   */
  export type AccountDeletionDefaultArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the AccountDeletion
     */
    select?: AccountDeletionSelect<ExtArgs> | null
    /**
     * Omit specific fields from the AccountDeletion
     */
    omit?: AccountDeletionOmit<ExtArgs> | null
  }


  /**
   * Model AccountPlan
   */

  export type AggregateAccountPlan = {
    _count: AccountPlanCountAggregateOutputType | null
    _min: AccountPlanMinAggregateOutputType | null
    _max: AccountPlanMaxAggregateOutputType | null
  }

  export type AccountPlanMinAggregateOutputType = {
    limitsId: string | null
    plan: $Enums.PlanCode | null
    endsAt: Date | null
    seenAt: Date | null
  }

  export type AccountPlanMaxAggregateOutputType = {
    limitsId: string | null
    plan: $Enums.PlanCode | null
    endsAt: Date | null
    seenAt: Date | null
  }

  export type AccountPlanCountAggregateOutputType = {
    limitsId: number
    plan: number
    endsAt: number
    seenAt: number
    _all: number
  }


  export type AccountPlanMinAggregateInputType = {
    limitsId?: true
    plan?: true
    endsAt?: true
    seenAt?: true
  }

  export type AccountPlanMaxAggregateInputType = {
    limitsId?: true
    plan?: true
    endsAt?: true
    seenAt?: true
  }

  export type AccountPlanCountAggregateInputType = {
    limitsId?: true
    plan?: true
    endsAt?: true
    seenAt?: true
    _all?: true
  }

  export type AccountPlanAggregateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Filter which AccountPlan to aggregate.
     */
    where?: AccountPlanWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of AccountPlans to fetch.
     */
    orderBy?: AccountPlanOrderByWithRelationInput | AccountPlanOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the start position
     */
    cursor?: AccountPlanWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` AccountPlans from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` AccountPlans.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Count returned AccountPlans
    **/
    _count?: true | AccountPlanCountAggregateInputType
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Select which fields to find the minimum value
    **/
    _min?: AccountPlanMinAggregateInputType
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Select which fields to find the maximum value
    **/
    _max?: AccountPlanMaxAggregateInputType
  }

  export type GetAccountPlanAggregateType<T extends AccountPlanAggregateArgs> = {
        [P in keyof T & keyof AggregateAccountPlan]: P extends '_count' | 'count'
      ? T[P] extends true
        ? number
        : GetScalarType<T[P], AggregateAccountPlan[P]>
      : GetScalarType<T[P], AggregateAccountPlan[P]>
  }




  export type AccountPlanGroupByArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    where?: AccountPlanWhereInput
    orderBy?: AccountPlanOrderByWithAggregationInput | AccountPlanOrderByWithAggregationInput[]
    by: AccountPlanScalarFieldEnum[] | AccountPlanScalarFieldEnum
    having?: AccountPlanScalarWhereWithAggregatesInput
    take?: number
    skip?: number
    _count?: AccountPlanCountAggregateInputType | true
    _min?: AccountPlanMinAggregateInputType
    _max?: AccountPlanMaxAggregateInputType
  }

  export type AccountPlanGroupByOutputType = {
    limitsId: string
    plan: $Enums.PlanCode
    endsAt: Date | null
    seenAt: Date | null
    _count: AccountPlanCountAggregateOutputType | null
    _min: AccountPlanMinAggregateOutputType | null
    _max: AccountPlanMaxAggregateOutputType | null
  }

  type GetAccountPlanGroupByPayload<T extends AccountPlanGroupByArgs> = Prisma.PrismaPromise<
    Array<
      PickEnumerable<AccountPlanGroupByOutputType, T['by']> &
        {
          [P in ((keyof T) & (keyof AccountPlanGroupByOutputType))]: P extends '_count'
            ? T[P] extends boolean
              ? number
              : GetScalarType<T[P], AccountPlanGroupByOutputType[P]>
            : GetScalarType<T[P], AccountPlanGroupByOutputType[P]>
        }
      >
    >


  export type AccountPlanSelect<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetSelect<{
    limitsId?: boolean
    plan?: boolean
    endsAt?: boolean
    seenAt?: boolean
  }, ExtArgs["result"]["accountPlan"]>

  export type AccountPlanSelectCreateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetSelect<{
    limitsId?: boolean
    plan?: boolean
    endsAt?: boolean
    seenAt?: boolean
  }, ExtArgs["result"]["accountPlan"]>

  export type AccountPlanSelectUpdateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetSelect<{
    limitsId?: boolean
    plan?: boolean
    endsAt?: boolean
    seenAt?: boolean
  }, ExtArgs["result"]["accountPlan"]>

  export type AccountPlanSelectScalar = {
    limitsId?: boolean
    plan?: boolean
    endsAt?: boolean
    seenAt?: boolean
  }

  export type AccountPlanOmit<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetOmit<"limitsId" | "plan" | "endsAt" | "seenAt", ExtArgs["result"]["accountPlan"]>

  export type $AccountPlanPayload<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    name: "AccountPlan"
    objects: {}
    scalars: $Extensions.GetPayloadResult<{
      /**
       * Whose it is: `limitsIdOf` the user, so a new account of the email of a
       * deleted one has it too.
       */
      limitsId: string
      plan: $Enums.PlanCode
      /**
       * Empty: without an end. The row stays after it.
       */
      endsAt: Date | null
      /**
       * When the person closed the window that tells about the plan. Empty: not yet.
       * A plan given or extended anew is a new row, so it is told about again.
       */
      seenAt: Date | null
    }, ExtArgs["result"]["accountPlan"]>
    composites: {}
  }

  type AccountPlanGetPayload<S extends boolean | null | undefined | AccountPlanDefaultArgs> = $Result.GetResult<Prisma.$AccountPlanPayload, S>

  type AccountPlanCountArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> =
    Omit<AccountPlanFindManyArgs, 'select' | 'include' | 'distinct' | 'omit'> & {
      select?: AccountPlanCountAggregateInputType | true
    }

  export interface AccountPlanDelegate<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs, GlobalOmitOptions = {}> {
    [K: symbol]: { types: Prisma.TypeMap<ExtArgs>['model']['AccountPlan'], meta: { name: 'AccountPlan' } }
    /**
     * Find zero or one AccountPlan that matches the filter.
     * @param {AccountPlanFindUniqueArgs} args - Arguments to find a AccountPlan
     * @example
     * // Get one AccountPlan
     * const accountPlan = await prisma.accountPlan.findUnique({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findUnique<T extends AccountPlanFindUniqueArgs>(args: SelectSubset<T, AccountPlanFindUniqueArgs<ExtArgs>>): Prisma__AccountPlanClient<$Result.GetResult<Prisma.$AccountPlanPayload<ExtArgs>, T, "findUnique", GlobalOmitOptions> | null, null, ExtArgs, GlobalOmitOptions>

    /**
     * Find one AccountPlan that matches the filter or throw an error with `error.code='P2025'`
     * if no matches were found.
     * @param {AccountPlanFindUniqueOrThrowArgs} args - Arguments to find a AccountPlan
     * @example
     * // Get one AccountPlan
     * const accountPlan = await prisma.accountPlan.findUniqueOrThrow({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findUniqueOrThrow<T extends AccountPlanFindUniqueOrThrowArgs>(args: SelectSubset<T, AccountPlanFindUniqueOrThrowArgs<ExtArgs>>): Prisma__AccountPlanClient<$Result.GetResult<Prisma.$AccountPlanPayload<ExtArgs>, T, "findUniqueOrThrow", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Find the first AccountPlan that matches the filter.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {AccountPlanFindFirstArgs} args - Arguments to find a AccountPlan
     * @example
     * // Get one AccountPlan
     * const accountPlan = await prisma.accountPlan.findFirst({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findFirst<T extends AccountPlanFindFirstArgs>(args?: SelectSubset<T, AccountPlanFindFirstArgs<ExtArgs>>): Prisma__AccountPlanClient<$Result.GetResult<Prisma.$AccountPlanPayload<ExtArgs>, T, "findFirst", GlobalOmitOptions> | null, null, ExtArgs, GlobalOmitOptions>

    /**
     * Find the first AccountPlan that matches the filter or
     * throw `PrismaKnownClientError` with `P2025` code if no matches were found.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {AccountPlanFindFirstOrThrowArgs} args - Arguments to find a AccountPlan
     * @example
     * // Get one AccountPlan
     * const accountPlan = await prisma.accountPlan.findFirstOrThrow({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findFirstOrThrow<T extends AccountPlanFindFirstOrThrowArgs>(args?: SelectSubset<T, AccountPlanFindFirstOrThrowArgs<ExtArgs>>): Prisma__AccountPlanClient<$Result.GetResult<Prisma.$AccountPlanPayload<ExtArgs>, T, "findFirstOrThrow", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Find zero or more AccountPlans that matches the filter.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {AccountPlanFindManyArgs} args - Arguments to filter and select certain fields only.
     * @example
     * // Get all AccountPlans
     * const accountPlans = await prisma.accountPlan.findMany()
     * 
     * // Get first 10 AccountPlans
     * const accountPlans = await prisma.accountPlan.findMany({ take: 10 })
     * 
     * // Only select the `limitsId`
     * const accountPlanWithLimitsIdOnly = await prisma.accountPlan.findMany({ select: { limitsId: true } })
     * 
     */
    findMany<T extends AccountPlanFindManyArgs>(args?: SelectSubset<T, AccountPlanFindManyArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$AccountPlanPayload<ExtArgs>, T, "findMany", GlobalOmitOptions>>

    /**
     * Create a AccountPlan.
     * @param {AccountPlanCreateArgs} args - Arguments to create a AccountPlan.
     * @example
     * // Create one AccountPlan
     * const AccountPlan = await prisma.accountPlan.create({
     *   data: {
     *     // ... data to create a AccountPlan
     *   }
     * })
     * 
     */
    create<T extends AccountPlanCreateArgs>(args: SelectSubset<T, AccountPlanCreateArgs<ExtArgs>>): Prisma__AccountPlanClient<$Result.GetResult<Prisma.$AccountPlanPayload<ExtArgs>, T, "create", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Create many AccountPlans.
     * @param {AccountPlanCreateManyArgs} args - Arguments to create many AccountPlans.
     * @example
     * // Create many AccountPlans
     * const accountPlan = await prisma.accountPlan.createMany({
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     *     
     */
    createMany<T extends AccountPlanCreateManyArgs>(args?: SelectSubset<T, AccountPlanCreateManyArgs<ExtArgs>>): Prisma.PrismaPromise<BatchPayload>

    /**
     * Create many AccountPlans and returns the data saved in the database.
     * @param {AccountPlanCreateManyAndReturnArgs} args - Arguments to create many AccountPlans.
     * @example
     * // Create many AccountPlans
     * const accountPlan = await prisma.accountPlan.createManyAndReturn({
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * 
     * // Create many AccountPlans and only return the `limitsId`
     * const accountPlanWithLimitsIdOnly = await prisma.accountPlan.createManyAndReturn({
     *   select: { limitsId: true },
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * 
     */
    createManyAndReturn<T extends AccountPlanCreateManyAndReturnArgs>(args?: SelectSubset<T, AccountPlanCreateManyAndReturnArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$AccountPlanPayload<ExtArgs>, T, "createManyAndReturn", GlobalOmitOptions>>

    /**
     * Delete a AccountPlan.
     * @param {AccountPlanDeleteArgs} args - Arguments to delete one AccountPlan.
     * @example
     * // Delete one AccountPlan
     * const AccountPlan = await prisma.accountPlan.delete({
     *   where: {
     *     // ... filter to delete one AccountPlan
     *   }
     * })
     * 
     */
    delete<T extends AccountPlanDeleteArgs>(args: SelectSubset<T, AccountPlanDeleteArgs<ExtArgs>>): Prisma__AccountPlanClient<$Result.GetResult<Prisma.$AccountPlanPayload<ExtArgs>, T, "delete", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Update one AccountPlan.
     * @param {AccountPlanUpdateArgs} args - Arguments to update one AccountPlan.
     * @example
     * // Update one AccountPlan
     * const accountPlan = await prisma.accountPlan.update({
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: {
     *     // ... provide data here
     *   }
     * })
     * 
     */
    update<T extends AccountPlanUpdateArgs>(args: SelectSubset<T, AccountPlanUpdateArgs<ExtArgs>>): Prisma__AccountPlanClient<$Result.GetResult<Prisma.$AccountPlanPayload<ExtArgs>, T, "update", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Delete zero or more AccountPlans.
     * @param {AccountPlanDeleteManyArgs} args - Arguments to filter AccountPlans to delete.
     * @example
     * // Delete a few AccountPlans
     * const { count } = await prisma.accountPlan.deleteMany({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     * 
     */
    deleteMany<T extends AccountPlanDeleteManyArgs>(args?: SelectSubset<T, AccountPlanDeleteManyArgs<ExtArgs>>): Prisma.PrismaPromise<BatchPayload>

    /**
     * Update zero or more AccountPlans.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {AccountPlanUpdateManyArgs} args - Arguments to update one or more rows.
     * @example
     * // Update many AccountPlans
     * const accountPlan = await prisma.accountPlan.updateMany({
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: {
     *     // ... provide data here
     *   }
     * })
     * 
     */
    updateMany<T extends AccountPlanUpdateManyArgs>(args: SelectSubset<T, AccountPlanUpdateManyArgs<ExtArgs>>): Prisma.PrismaPromise<BatchPayload>

    /**
     * Update zero or more AccountPlans and returns the data updated in the database.
     * @param {AccountPlanUpdateManyAndReturnArgs} args - Arguments to update many AccountPlans.
     * @example
     * // Update many AccountPlans
     * const accountPlan = await prisma.accountPlan.updateManyAndReturn({
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * 
     * // Update zero or more AccountPlans and only return the `limitsId`
     * const accountPlanWithLimitsIdOnly = await prisma.accountPlan.updateManyAndReturn({
     *   select: { limitsId: true },
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * 
     */
    updateManyAndReturn<T extends AccountPlanUpdateManyAndReturnArgs>(args: SelectSubset<T, AccountPlanUpdateManyAndReturnArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$AccountPlanPayload<ExtArgs>, T, "updateManyAndReturn", GlobalOmitOptions>>

    /**
     * Create or update one AccountPlan.
     * @param {AccountPlanUpsertArgs} args - Arguments to update or create a AccountPlan.
     * @example
     * // Update or create a AccountPlan
     * const accountPlan = await prisma.accountPlan.upsert({
     *   create: {
     *     // ... data to create a AccountPlan
     *   },
     *   update: {
     *     // ... in case it already exists, update
     *   },
     *   where: {
     *     // ... the filter for the AccountPlan we want to update
     *   }
     * })
     */
    upsert<T extends AccountPlanUpsertArgs>(args: SelectSubset<T, AccountPlanUpsertArgs<ExtArgs>>): Prisma__AccountPlanClient<$Result.GetResult<Prisma.$AccountPlanPayload<ExtArgs>, T, "upsert", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>


    /**
     * Count the number of AccountPlans.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {AccountPlanCountArgs} args - Arguments to filter AccountPlans to count.
     * @example
     * // Count the number of AccountPlans
     * const count = await prisma.accountPlan.count({
     *   where: {
     *     // ... the filter for the AccountPlans we want to count
     *   }
     * })
    **/
    count<T extends AccountPlanCountArgs>(
      args?: Subset<T, AccountPlanCountArgs>,
    ): Prisma.PrismaPromise<
      T extends $Utils.Record<'select', any>
        ? T['select'] extends true
          ? number
          : GetScalarType<T['select'], AccountPlanCountAggregateOutputType>
        : number
    >

    /**
     * Allows you to perform aggregations operations on a AccountPlan.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {AccountPlanAggregateArgs} args - Select which aggregations you would like to apply and on what fields.
     * @example
     * // Ordered by age ascending
     * // Where email contains prisma.io
     * // Limited to the 10 users
     * const aggregations = await prisma.user.aggregate({
     *   _avg: {
     *     age: true,
     *   },
     *   where: {
     *     email: {
     *       contains: "prisma.io",
     *     },
     *   },
     *   orderBy: {
     *     age: "asc",
     *   },
     *   take: 10,
     * })
    **/
    aggregate<T extends AccountPlanAggregateArgs>(args: Subset<T, AccountPlanAggregateArgs>): Prisma.PrismaPromise<GetAccountPlanAggregateType<T>>

    /**
     * Group by AccountPlan.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {AccountPlanGroupByArgs} args - Group by arguments.
     * @example
     * // Group by city, order by createdAt, get count
     * const result = await prisma.user.groupBy({
     *   by: ['city', 'createdAt'],
     *   orderBy: {
     *     createdAt: true
     *   },
     *   _count: {
     *     _all: true
     *   },
     * })
     * 
    **/
    groupBy<
      T extends AccountPlanGroupByArgs,
      HasSelectOrTake extends Or<
        Extends<'skip', Keys<T>>,
        Extends<'take', Keys<T>>
      >,
      OrderByArg extends True extends HasSelectOrTake
        ? { orderBy: AccountPlanGroupByArgs['orderBy'] }
        : { orderBy?: AccountPlanGroupByArgs['orderBy'] },
      OrderFields extends ExcludeUnderscoreKeys<Keys<MaybeTupleToUnion<T['orderBy']>>>,
      ByFields extends MaybeTupleToUnion<T['by']>,
      ByValid extends Has<ByFields, OrderFields>,
      HavingFields extends GetHavingFields<T['having']>,
      HavingValid extends Has<ByFields, HavingFields>,
      ByEmpty extends T['by'] extends never[] ? True : False,
      InputErrors extends ByEmpty extends True
      ? `Error: "by" must not be empty.`
      : HavingValid extends False
      ? {
          [P in HavingFields]: P extends ByFields
            ? never
            : P extends string
            ? `Error: Field "${P}" used in "having" needs to be provided in "by".`
            : [
                Error,
                'Field ',
                P,
                ` in "having" needs to be provided in "by"`,
              ]
        }[HavingFields]
      : 'take' extends Keys<T>
      ? 'orderBy' extends Keys<T>
        ? ByValid extends True
          ? {}
          : {
              [P in OrderFields]: P extends ByFields
                ? never
                : `Error: Field "${P}" in "orderBy" needs to be provided in "by"`
            }[OrderFields]
        : 'Error: If you provide "take", you also need to provide "orderBy"'
      : 'skip' extends Keys<T>
      ? 'orderBy' extends Keys<T>
        ? ByValid extends True
          ? {}
          : {
              [P in OrderFields]: P extends ByFields
                ? never
                : `Error: Field "${P}" in "orderBy" needs to be provided in "by"`
            }[OrderFields]
        : 'Error: If you provide "skip", you also need to provide "orderBy"'
      : ByValid extends True
      ? {}
      : {
          [P in OrderFields]: P extends ByFields
            ? never
            : `Error: Field "${P}" in "orderBy" needs to be provided in "by"`
        }[OrderFields]
    >(args: SubsetIntersection<T, AccountPlanGroupByArgs, OrderByArg> & InputErrors): {} extends InputErrors ? GetAccountPlanGroupByPayload<T> : Prisma.PrismaPromise<InputErrors>
  /**
   * Fields of the AccountPlan model
   */
  readonly fields: AccountPlanFieldRefs;
  }

  /**
   * The delegate class that acts as a "Promise-like" for AccountPlan.
   * Why is this prefixed with `Prisma__`?
   * Because we want to prevent naming conflicts as mentioned in
   * https://github.com/prisma/prisma-client-js/issues/707
   */
  export interface Prisma__AccountPlanClient<T, Null = never, ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs, GlobalOmitOptions = {}> extends Prisma.PrismaPromise<T> {
    readonly [Symbol.toStringTag]: "PrismaPromise"
    /**
     * Attaches callbacks for the resolution and/or rejection of the Promise.
     * @param onfulfilled The callback to execute when the Promise is resolved.
     * @param onrejected The callback to execute when the Promise is rejected.
     * @returns A Promise for the completion of which ever callback is executed.
     */
    then<TResult1 = T, TResult2 = never>(onfulfilled?: ((value: T) => TResult1 | PromiseLike<TResult1>) | undefined | null, onrejected?: ((reason: any) => TResult2 | PromiseLike<TResult2>) | undefined | null): $Utils.JsPromise<TResult1 | TResult2>
    /**
     * Attaches a callback for only the rejection of the Promise.
     * @param onrejected The callback to execute when the Promise is rejected.
     * @returns A Promise for the completion of the callback.
     */
    catch<TResult = never>(onrejected?: ((reason: any) => TResult | PromiseLike<TResult>) | undefined | null): $Utils.JsPromise<T | TResult>
    /**
     * Attaches a callback that is invoked when the Promise is settled (fulfilled or rejected). The
     * resolved value cannot be modified from the callback.
     * @param onfinally The callback to execute when the Promise is settled (fulfilled or rejected).
     * @returns A Promise for the completion of the callback.
     */
    finally(onfinally?: (() => void) | undefined | null): $Utils.JsPromise<T>
  }




  /**
   * Fields of the AccountPlan model
   */
  interface AccountPlanFieldRefs {
    readonly limitsId: FieldRef<"AccountPlan", 'String'>
    readonly plan: FieldRef<"AccountPlan", 'PlanCode'>
    readonly endsAt: FieldRef<"AccountPlan", 'DateTime'>
    readonly seenAt: FieldRef<"AccountPlan", 'DateTime'>
  }
    

  // Custom InputTypes
  /**
   * AccountPlan findUnique
   */
  export type AccountPlanFindUniqueArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the AccountPlan
     */
    select?: AccountPlanSelect<ExtArgs> | null
    /**
     * Omit specific fields from the AccountPlan
     */
    omit?: AccountPlanOmit<ExtArgs> | null
    /**
     * Filter, which AccountPlan to fetch.
     */
    where: AccountPlanWhereUniqueInput
  }

  /**
   * AccountPlan findUniqueOrThrow
   */
  export type AccountPlanFindUniqueOrThrowArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the AccountPlan
     */
    select?: AccountPlanSelect<ExtArgs> | null
    /**
     * Omit specific fields from the AccountPlan
     */
    omit?: AccountPlanOmit<ExtArgs> | null
    /**
     * Filter, which AccountPlan to fetch.
     */
    where: AccountPlanWhereUniqueInput
  }

  /**
   * AccountPlan findFirst
   */
  export type AccountPlanFindFirstArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the AccountPlan
     */
    select?: AccountPlanSelect<ExtArgs> | null
    /**
     * Omit specific fields from the AccountPlan
     */
    omit?: AccountPlanOmit<ExtArgs> | null
    /**
     * Filter, which AccountPlan to fetch.
     */
    where?: AccountPlanWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of AccountPlans to fetch.
     */
    orderBy?: AccountPlanOrderByWithRelationInput | AccountPlanOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for searching for AccountPlans.
     */
    cursor?: AccountPlanWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` AccountPlans from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` AccountPlans.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/distinct Distinct Docs}
     * 
     * Filter by unique combinations of AccountPlans.
     */
    distinct?: AccountPlanScalarFieldEnum | AccountPlanScalarFieldEnum[]
  }

  /**
   * AccountPlan findFirstOrThrow
   */
  export type AccountPlanFindFirstOrThrowArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the AccountPlan
     */
    select?: AccountPlanSelect<ExtArgs> | null
    /**
     * Omit specific fields from the AccountPlan
     */
    omit?: AccountPlanOmit<ExtArgs> | null
    /**
     * Filter, which AccountPlan to fetch.
     */
    where?: AccountPlanWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of AccountPlans to fetch.
     */
    orderBy?: AccountPlanOrderByWithRelationInput | AccountPlanOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for searching for AccountPlans.
     */
    cursor?: AccountPlanWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` AccountPlans from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` AccountPlans.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/distinct Distinct Docs}
     * 
     * Filter by unique combinations of AccountPlans.
     */
    distinct?: AccountPlanScalarFieldEnum | AccountPlanScalarFieldEnum[]
  }

  /**
   * AccountPlan findMany
   */
  export type AccountPlanFindManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the AccountPlan
     */
    select?: AccountPlanSelect<ExtArgs> | null
    /**
     * Omit specific fields from the AccountPlan
     */
    omit?: AccountPlanOmit<ExtArgs> | null
    /**
     * Filter, which AccountPlans to fetch.
     */
    where?: AccountPlanWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of AccountPlans to fetch.
     */
    orderBy?: AccountPlanOrderByWithRelationInput | AccountPlanOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for listing AccountPlans.
     */
    cursor?: AccountPlanWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` AccountPlans from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` AccountPlans.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/distinct Distinct Docs}
     * 
     * Filter by unique combinations of AccountPlans.
     */
    distinct?: AccountPlanScalarFieldEnum | AccountPlanScalarFieldEnum[]
  }

  /**
   * AccountPlan create
   */
  export type AccountPlanCreateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the AccountPlan
     */
    select?: AccountPlanSelect<ExtArgs> | null
    /**
     * Omit specific fields from the AccountPlan
     */
    omit?: AccountPlanOmit<ExtArgs> | null
    /**
     * The data needed to create a AccountPlan.
     */
    data: XOR<AccountPlanCreateInput, AccountPlanUncheckedCreateInput>
  }

  /**
   * AccountPlan createMany
   */
  export type AccountPlanCreateManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * The data used to create many AccountPlans.
     */
    data: AccountPlanCreateManyInput | AccountPlanCreateManyInput[]
    skipDuplicates?: boolean
  }

  /**
   * AccountPlan createManyAndReturn
   */
  export type AccountPlanCreateManyAndReturnArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the AccountPlan
     */
    select?: AccountPlanSelectCreateManyAndReturn<ExtArgs> | null
    /**
     * Omit specific fields from the AccountPlan
     */
    omit?: AccountPlanOmit<ExtArgs> | null
    /**
     * The data used to create many AccountPlans.
     */
    data: AccountPlanCreateManyInput | AccountPlanCreateManyInput[]
    skipDuplicates?: boolean
  }

  /**
   * AccountPlan update
   */
  export type AccountPlanUpdateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the AccountPlan
     */
    select?: AccountPlanSelect<ExtArgs> | null
    /**
     * Omit specific fields from the AccountPlan
     */
    omit?: AccountPlanOmit<ExtArgs> | null
    /**
     * The data needed to update a AccountPlan.
     */
    data: XOR<AccountPlanUpdateInput, AccountPlanUncheckedUpdateInput>
    /**
     * Choose, which AccountPlan to update.
     */
    where: AccountPlanWhereUniqueInput
  }

  /**
   * AccountPlan updateMany
   */
  export type AccountPlanUpdateManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * The data used to update AccountPlans.
     */
    data: XOR<AccountPlanUpdateManyMutationInput, AccountPlanUncheckedUpdateManyInput>
    /**
     * Filter which AccountPlans to update
     */
    where?: AccountPlanWhereInput
    /**
     * Limit how many AccountPlans to update.
     */
    limit?: number
  }

  /**
   * AccountPlan updateManyAndReturn
   */
  export type AccountPlanUpdateManyAndReturnArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the AccountPlan
     */
    select?: AccountPlanSelectUpdateManyAndReturn<ExtArgs> | null
    /**
     * Omit specific fields from the AccountPlan
     */
    omit?: AccountPlanOmit<ExtArgs> | null
    /**
     * The data used to update AccountPlans.
     */
    data: XOR<AccountPlanUpdateManyMutationInput, AccountPlanUncheckedUpdateManyInput>
    /**
     * Filter which AccountPlans to update
     */
    where?: AccountPlanWhereInput
    /**
     * Limit how many AccountPlans to update.
     */
    limit?: number
  }

  /**
   * AccountPlan upsert
   */
  export type AccountPlanUpsertArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the AccountPlan
     */
    select?: AccountPlanSelect<ExtArgs> | null
    /**
     * Omit specific fields from the AccountPlan
     */
    omit?: AccountPlanOmit<ExtArgs> | null
    /**
     * The filter to search for the AccountPlan to update in case it exists.
     */
    where: AccountPlanWhereUniqueInput
    /**
     * In case the AccountPlan found by the `where` argument doesn't exist, create a new AccountPlan with this data.
     */
    create: XOR<AccountPlanCreateInput, AccountPlanUncheckedCreateInput>
    /**
     * In case the AccountPlan was found with the provided `where` argument, update it with this data.
     */
    update: XOR<AccountPlanUpdateInput, AccountPlanUncheckedUpdateInput>
  }

  /**
   * AccountPlan delete
   */
  export type AccountPlanDeleteArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the AccountPlan
     */
    select?: AccountPlanSelect<ExtArgs> | null
    /**
     * Omit specific fields from the AccountPlan
     */
    omit?: AccountPlanOmit<ExtArgs> | null
    /**
     * Filter which AccountPlan to delete.
     */
    where: AccountPlanWhereUniqueInput
  }

  /**
   * AccountPlan deleteMany
   */
  export type AccountPlanDeleteManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Filter which AccountPlans to delete
     */
    where?: AccountPlanWhereInput
    /**
     * Limit how many AccountPlans to delete.
     */
    limit?: number
  }

  /**
   * AccountPlan without action
   */
  export type AccountPlanDefaultArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the AccountPlan
     */
    select?: AccountPlanSelect<ExtArgs> | null
    /**
     * Omit specific fields from the AccountPlan
     */
    omit?: AccountPlanOmit<ExtArgs> | null
  }


  /**
   * Model AccountPlansOrder
   */

  export type AggregateAccountPlansOrder = {
    _count: AccountPlansOrderCountAggregateOutputType | null
    _avg: AccountPlansOrderAvgAggregateOutputType | null
    _sum: AccountPlansOrderSumAggregateOutputType | null
    _min: AccountPlansOrderMinAggregateOutputType | null
    _max: AccountPlansOrderMaxAggregateOutputType | null
  }

  export type AccountPlansOrderAvgAggregateOutputType = {
    version: number | null
  }

  export type AccountPlansOrderSumAggregateOutputType = {
    version: number | null
  }

  export type AccountPlansOrderMinAggregateOutputType = {
    limitsId: string | null
    version: number | null
    confirmed: boolean | null
  }

  export type AccountPlansOrderMaxAggregateOutputType = {
    limitsId: string | null
    version: number | null
    confirmed: boolean | null
  }

  export type AccountPlansOrderCountAggregateOutputType = {
    limitsId: number
    version: number
    confirmed: number
    _all: number
  }


  export type AccountPlansOrderAvgAggregateInputType = {
    version?: true
  }

  export type AccountPlansOrderSumAggregateInputType = {
    version?: true
  }

  export type AccountPlansOrderMinAggregateInputType = {
    limitsId?: true
    version?: true
    confirmed?: true
  }

  export type AccountPlansOrderMaxAggregateInputType = {
    limitsId?: true
    version?: true
    confirmed?: true
  }

  export type AccountPlansOrderCountAggregateInputType = {
    limitsId?: true
    version?: true
    confirmed?: true
    _all?: true
  }

  export type AccountPlansOrderAggregateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Filter which AccountPlansOrder to aggregate.
     */
    where?: AccountPlansOrderWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of AccountPlansOrders to fetch.
     */
    orderBy?: AccountPlansOrderOrderByWithRelationInput | AccountPlansOrderOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the start position
     */
    cursor?: AccountPlansOrderWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` AccountPlansOrders from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` AccountPlansOrders.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Count returned AccountPlansOrders
    **/
    _count?: true | AccountPlansOrderCountAggregateInputType
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Select which fields to average
    **/
    _avg?: AccountPlansOrderAvgAggregateInputType
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Select which fields to sum
    **/
    _sum?: AccountPlansOrderSumAggregateInputType
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Select which fields to find the minimum value
    **/
    _min?: AccountPlansOrderMinAggregateInputType
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Select which fields to find the maximum value
    **/
    _max?: AccountPlansOrderMaxAggregateInputType
  }

  export type GetAccountPlansOrderAggregateType<T extends AccountPlansOrderAggregateArgs> = {
        [P in keyof T & keyof AggregateAccountPlansOrder]: P extends '_count' | 'count'
      ? T[P] extends true
        ? number
        : GetScalarType<T[P], AggregateAccountPlansOrder[P]>
      : GetScalarType<T[P], AggregateAccountPlansOrder[P]>
  }




  export type AccountPlansOrderGroupByArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    where?: AccountPlansOrderWhereInput
    orderBy?: AccountPlansOrderOrderByWithAggregationInput | AccountPlansOrderOrderByWithAggregationInput[]
    by: AccountPlansOrderScalarFieldEnum[] | AccountPlansOrderScalarFieldEnum
    having?: AccountPlansOrderScalarWhereWithAggregatesInput
    take?: number
    skip?: number
    _count?: AccountPlansOrderCountAggregateInputType | true
    _avg?: AccountPlansOrderAvgAggregateInputType
    _sum?: AccountPlansOrderSumAggregateInputType
    _min?: AccountPlansOrderMinAggregateInputType
    _max?: AccountPlansOrderMaxAggregateInputType
  }

  export type AccountPlansOrderGroupByOutputType = {
    limitsId: string
    version: number
    confirmed: boolean
    _count: AccountPlansOrderCountAggregateOutputType | null
    _avg: AccountPlansOrderAvgAggregateOutputType | null
    _sum: AccountPlansOrderSumAggregateOutputType | null
    _min: AccountPlansOrderMinAggregateOutputType | null
    _max: AccountPlansOrderMaxAggregateOutputType | null
  }

  type GetAccountPlansOrderGroupByPayload<T extends AccountPlansOrderGroupByArgs> = Prisma.PrismaPromise<
    Array<
      PickEnumerable<AccountPlansOrderGroupByOutputType, T['by']> &
        {
          [P in ((keyof T) & (keyof AccountPlansOrderGroupByOutputType))]: P extends '_count'
            ? T[P] extends boolean
              ? number
              : GetScalarType<T[P], AccountPlansOrderGroupByOutputType[P]>
            : GetScalarType<T[P], AccountPlansOrderGroupByOutputType[P]>
        }
      >
    >


  export type AccountPlansOrderSelect<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetSelect<{
    limitsId?: boolean
    version?: boolean
    confirmed?: boolean
  }, ExtArgs["result"]["accountPlansOrder"]>

  export type AccountPlansOrderSelectCreateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetSelect<{
    limitsId?: boolean
    version?: boolean
    confirmed?: boolean
  }, ExtArgs["result"]["accountPlansOrder"]>

  export type AccountPlansOrderSelectUpdateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetSelect<{
    limitsId?: boolean
    version?: boolean
    confirmed?: boolean
  }, ExtArgs["result"]["accountPlansOrder"]>

  export type AccountPlansOrderSelectScalar = {
    limitsId?: boolean
    version?: boolean
    confirmed?: boolean
  }

  export type AccountPlansOrderOmit<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetOmit<"limitsId" | "version" | "confirmed", ExtArgs["result"]["accountPlansOrder"]>

  export type $AccountPlansOrderPayload<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    name: "AccountPlansOrder"
    objects: {}
    scalars: $Extensions.GetPayloadResult<{
      limitsId: string
      /**
       * Grows with every change, so the api knows an order that comes late.
       */
      version: number
      confirmed: boolean
    }, ExtArgs["result"]["accountPlansOrder"]>
    composites: {}
  }

  type AccountPlansOrderGetPayload<S extends boolean | null | undefined | AccountPlansOrderDefaultArgs> = $Result.GetResult<Prisma.$AccountPlansOrderPayload, S>

  type AccountPlansOrderCountArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> =
    Omit<AccountPlansOrderFindManyArgs, 'select' | 'include' | 'distinct' | 'omit'> & {
      select?: AccountPlansOrderCountAggregateInputType | true
    }

  export interface AccountPlansOrderDelegate<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs, GlobalOmitOptions = {}> {
    [K: symbol]: { types: Prisma.TypeMap<ExtArgs>['model']['AccountPlansOrder'], meta: { name: 'AccountPlansOrder' } }
    /**
     * Find zero or one AccountPlansOrder that matches the filter.
     * @param {AccountPlansOrderFindUniqueArgs} args - Arguments to find a AccountPlansOrder
     * @example
     * // Get one AccountPlansOrder
     * const accountPlansOrder = await prisma.accountPlansOrder.findUnique({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findUnique<T extends AccountPlansOrderFindUniqueArgs>(args: SelectSubset<T, AccountPlansOrderFindUniqueArgs<ExtArgs>>): Prisma__AccountPlansOrderClient<$Result.GetResult<Prisma.$AccountPlansOrderPayload<ExtArgs>, T, "findUnique", GlobalOmitOptions> | null, null, ExtArgs, GlobalOmitOptions>

    /**
     * Find one AccountPlansOrder that matches the filter or throw an error with `error.code='P2025'`
     * if no matches were found.
     * @param {AccountPlansOrderFindUniqueOrThrowArgs} args - Arguments to find a AccountPlansOrder
     * @example
     * // Get one AccountPlansOrder
     * const accountPlansOrder = await prisma.accountPlansOrder.findUniqueOrThrow({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findUniqueOrThrow<T extends AccountPlansOrderFindUniqueOrThrowArgs>(args: SelectSubset<T, AccountPlansOrderFindUniqueOrThrowArgs<ExtArgs>>): Prisma__AccountPlansOrderClient<$Result.GetResult<Prisma.$AccountPlansOrderPayload<ExtArgs>, T, "findUniqueOrThrow", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Find the first AccountPlansOrder that matches the filter.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {AccountPlansOrderFindFirstArgs} args - Arguments to find a AccountPlansOrder
     * @example
     * // Get one AccountPlansOrder
     * const accountPlansOrder = await prisma.accountPlansOrder.findFirst({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findFirst<T extends AccountPlansOrderFindFirstArgs>(args?: SelectSubset<T, AccountPlansOrderFindFirstArgs<ExtArgs>>): Prisma__AccountPlansOrderClient<$Result.GetResult<Prisma.$AccountPlansOrderPayload<ExtArgs>, T, "findFirst", GlobalOmitOptions> | null, null, ExtArgs, GlobalOmitOptions>

    /**
     * Find the first AccountPlansOrder that matches the filter or
     * throw `PrismaKnownClientError` with `P2025` code if no matches were found.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {AccountPlansOrderFindFirstOrThrowArgs} args - Arguments to find a AccountPlansOrder
     * @example
     * // Get one AccountPlansOrder
     * const accountPlansOrder = await prisma.accountPlansOrder.findFirstOrThrow({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findFirstOrThrow<T extends AccountPlansOrderFindFirstOrThrowArgs>(args?: SelectSubset<T, AccountPlansOrderFindFirstOrThrowArgs<ExtArgs>>): Prisma__AccountPlansOrderClient<$Result.GetResult<Prisma.$AccountPlansOrderPayload<ExtArgs>, T, "findFirstOrThrow", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Find zero or more AccountPlansOrders that matches the filter.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {AccountPlansOrderFindManyArgs} args - Arguments to filter and select certain fields only.
     * @example
     * // Get all AccountPlansOrders
     * const accountPlansOrders = await prisma.accountPlansOrder.findMany()
     * 
     * // Get first 10 AccountPlansOrders
     * const accountPlansOrders = await prisma.accountPlansOrder.findMany({ take: 10 })
     * 
     * // Only select the `limitsId`
     * const accountPlansOrderWithLimitsIdOnly = await prisma.accountPlansOrder.findMany({ select: { limitsId: true } })
     * 
     */
    findMany<T extends AccountPlansOrderFindManyArgs>(args?: SelectSubset<T, AccountPlansOrderFindManyArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$AccountPlansOrderPayload<ExtArgs>, T, "findMany", GlobalOmitOptions>>

    /**
     * Create a AccountPlansOrder.
     * @param {AccountPlansOrderCreateArgs} args - Arguments to create a AccountPlansOrder.
     * @example
     * // Create one AccountPlansOrder
     * const AccountPlansOrder = await prisma.accountPlansOrder.create({
     *   data: {
     *     // ... data to create a AccountPlansOrder
     *   }
     * })
     * 
     */
    create<T extends AccountPlansOrderCreateArgs>(args: SelectSubset<T, AccountPlansOrderCreateArgs<ExtArgs>>): Prisma__AccountPlansOrderClient<$Result.GetResult<Prisma.$AccountPlansOrderPayload<ExtArgs>, T, "create", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Create many AccountPlansOrders.
     * @param {AccountPlansOrderCreateManyArgs} args - Arguments to create many AccountPlansOrders.
     * @example
     * // Create many AccountPlansOrders
     * const accountPlansOrder = await prisma.accountPlansOrder.createMany({
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     *     
     */
    createMany<T extends AccountPlansOrderCreateManyArgs>(args?: SelectSubset<T, AccountPlansOrderCreateManyArgs<ExtArgs>>): Prisma.PrismaPromise<BatchPayload>

    /**
     * Create many AccountPlansOrders and returns the data saved in the database.
     * @param {AccountPlansOrderCreateManyAndReturnArgs} args - Arguments to create many AccountPlansOrders.
     * @example
     * // Create many AccountPlansOrders
     * const accountPlansOrder = await prisma.accountPlansOrder.createManyAndReturn({
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * 
     * // Create many AccountPlansOrders and only return the `limitsId`
     * const accountPlansOrderWithLimitsIdOnly = await prisma.accountPlansOrder.createManyAndReturn({
     *   select: { limitsId: true },
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * 
     */
    createManyAndReturn<T extends AccountPlansOrderCreateManyAndReturnArgs>(args?: SelectSubset<T, AccountPlansOrderCreateManyAndReturnArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$AccountPlansOrderPayload<ExtArgs>, T, "createManyAndReturn", GlobalOmitOptions>>

    /**
     * Delete a AccountPlansOrder.
     * @param {AccountPlansOrderDeleteArgs} args - Arguments to delete one AccountPlansOrder.
     * @example
     * // Delete one AccountPlansOrder
     * const AccountPlansOrder = await prisma.accountPlansOrder.delete({
     *   where: {
     *     // ... filter to delete one AccountPlansOrder
     *   }
     * })
     * 
     */
    delete<T extends AccountPlansOrderDeleteArgs>(args: SelectSubset<T, AccountPlansOrderDeleteArgs<ExtArgs>>): Prisma__AccountPlansOrderClient<$Result.GetResult<Prisma.$AccountPlansOrderPayload<ExtArgs>, T, "delete", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Update one AccountPlansOrder.
     * @param {AccountPlansOrderUpdateArgs} args - Arguments to update one AccountPlansOrder.
     * @example
     * // Update one AccountPlansOrder
     * const accountPlansOrder = await prisma.accountPlansOrder.update({
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: {
     *     // ... provide data here
     *   }
     * })
     * 
     */
    update<T extends AccountPlansOrderUpdateArgs>(args: SelectSubset<T, AccountPlansOrderUpdateArgs<ExtArgs>>): Prisma__AccountPlansOrderClient<$Result.GetResult<Prisma.$AccountPlansOrderPayload<ExtArgs>, T, "update", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Delete zero or more AccountPlansOrders.
     * @param {AccountPlansOrderDeleteManyArgs} args - Arguments to filter AccountPlansOrders to delete.
     * @example
     * // Delete a few AccountPlansOrders
     * const { count } = await prisma.accountPlansOrder.deleteMany({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     * 
     */
    deleteMany<T extends AccountPlansOrderDeleteManyArgs>(args?: SelectSubset<T, AccountPlansOrderDeleteManyArgs<ExtArgs>>): Prisma.PrismaPromise<BatchPayload>

    /**
     * Update zero or more AccountPlansOrders.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {AccountPlansOrderUpdateManyArgs} args - Arguments to update one or more rows.
     * @example
     * // Update many AccountPlansOrders
     * const accountPlansOrder = await prisma.accountPlansOrder.updateMany({
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: {
     *     // ... provide data here
     *   }
     * })
     * 
     */
    updateMany<T extends AccountPlansOrderUpdateManyArgs>(args: SelectSubset<T, AccountPlansOrderUpdateManyArgs<ExtArgs>>): Prisma.PrismaPromise<BatchPayload>

    /**
     * Update zero or more AccountPlansOrders and returns the data updated in the database.
     * @param {AccountPlansOrderUpdateManyAndReturnArgs} args - Arguments to update many AccountPlansOrders.
     * @example
     * // Update many AccountPlansOrders
     * const accountPlansOrder = await prisma.accountPlansOrder.updateManyAndReturn({
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * 
     * // Update zero or more AccountPlansOrders and only return the `limitsId`
     * const accountPlansOrderWithLimitsIdOnly = await prisma.accountPlansOrder.updateManyAndReturn({
     *   select: { limitsId: true },
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * 
     */
    updateManyAndReturn<T extends AccountPlansOrderUpdateManyAndReturnArgs>(args: SelectSubset<T, AccountPlansOrderUpdateManyAndReturnArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$AccountPlansOrderPayload<ExtArgs>, T, "updateManyAndReturn", GlobalOmitOptions>>

    /**
     * Create or update one AccountPlansOrder.
     * @param {AccountPlansOrderUpsertArgs} args - Arguments to update or create a AccountPlansOrder.
     * @example
     * // Update or create a AccountPlansOrder
     * const accountPlansOrder = await prisma.accountPlansOrder.upsert({
     *   create: {
     *     // ... data to create a AccountPlansOrder
     *   },
     *   update: {
     *     // ... in case it already exists, update
     *   },
     *   where: {
     *     // ... the filter for the AccountPlansOrder we want to update
     *   }
     * })
     */
    upsert<T extends AccountPlansOrderUpsertArgs>(args: SelectSubset<T, AccountPlansOrderUpsertArgs<ExtArgs>>): Prisma__AccountPlansOrderClient<$Result.GetResult<Prisma.$AccountPlansOrderPayload<ExtArgs>, T, "upsert", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>


    /**
     * Count the number of AccountPlansOrders.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {AccountPlansOrderCountArgs} args - Arguments to filter AccountPlansOrders to count.
     * @example
     * // Count the number of AccountPlansOrders
     * const count = await prisma.accountPlansOrder.count({
     *   where: {
     *     // ... the filter for the AccountPlansOrders we want to count
     *   }
     * })
    **/
    count<T extends AccountPlansOrderCountArgs>(
      args?: Subset<T, AccountPlansOrderCountArgs>,
    ): Prisma.PrismaPromise<
      T extends $Utils.Record<'select', any>
        ? T['select'] extends true
          ? number
          : GetScalarType<T['select'], AccountPlansOrderCountAggregateOutputType>
        : number
    >

    /**
     * Allows you to perform aggregations operations on a AccountPlansOrder.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {AccountPlansOrderAggregateArgs} args - Select which aggregations you would like to apply and on what fields.
     * @example
     * // Ordered by age ascending
     * // Where email contains prisma.io
     * // Limited to the 10 users
     * const aggregations = await prisma.user.aggregate({
     *   _avg: {
     *     age: true,
     *   },
     *   where: {
     *     email: {
     *       contains: "prisma.io",
     *     },
     *   },
     *   orderBy: {
     *     age: "asc",
     *   },
     *   take: 10,
     * })
    **/
    aggregate<T extends AccountPlansOrderAggregateArgs>(args: Subset<T, AccountPlansOrderAggregateArgs>): Prisma.PrismaPromise<GetAccountPlansOrderAggregateType<T>>

    /**
     * Group by AccountPlansOrder.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {AccountPlansOrderGroupByArgs} args - Group by arguments.
     * @example
     * // Group by city, order by createdAt, get count
     * const result = await prisma.user.groupBy({
     *   by: ['city', 'createdAt'],
     *   orderBy: {
     *     createdAt: true
     *   },
     *   _count: {
     *     _all: true
     *   },
     * })
     * 
    **/
    groupBy<
      T extends AccountPlansOrderGroupByArgs,
      HasSelectOrTake extends Or<
        Extends<'skip', Keys<T>>,
        Extends<'take', Keys<T>>
      >,
      OrderByArg extends True extends HasSelectOrTake
        ? { orderBy: AccountPlansOrderGroupByArgs['orderBy'] }
        : { orderBy?: AccountPlansOrderGroupByArgs['orderBy'] },
      OrderFields extends ExcludeUnderscoreKeys<Keys<MaybeTupleToUnion<T['orderBy']>>>,
      ByFields extends MaybeTupleToUnion<T['by']>,
      ByValid extends Has<ByFields, OrderFields>,
      HavingFields extends GetHavingFields<T['having']>,
      HavingValid extends Has<ByFields, HavingFields>,
      ByEmpty extends T['by'] extends never[] ? True : False,
      InputErrors extends ByEmpty extends True
      ? `Error: "by" must not be empty.`
      : HavingValid extends False
      ? {
          [P in HavingFields]: P extends ByFields
            ? never
            : P extends string
            ? `Error: Field "${P}" used in "having" needs to be provided in "by".`
            : [
                Error,
                'Field ',
                P,
                ` in "having" needs to be provided in "by"`,
              ]
        }[HavingFields]
      : 'take' extends Keys<T>
      ? 'orderBy' extends Keys<T>
        ? ByValid extends True
          ? {}
          : {
              [P in OrderFields]: P extends ByFields
                ? never
                : `Error: Field "${P}" in "orderBy" needs to be provided in "by"`
            }[OrderFields]
        : 'Error: If you provide "take", you also need to provide "orderBy"'
      : 'skip' extends Keys<T>
      ? 'orderBy' extends Keys<T>
        ? ByValid extends True
          ? {}
          : {
              [P in OrderFields]: P extends ByFields
                ? never
                : `Error: Field "${P}" in "orderBy" needs to be provided in "by"`
            }[OrderFields]
        : 'Error: If you provide "skip", you also need to provide "orderBy"'
      : ByValid extends True
      ? {}
      : {
          [P in OrderFields]: P extends ByFields
            ? never
            : `Error: Field "${P}" in "orderBy" needs to be provided in "by"`
        }[OrderFields]
    >(args: SubsetIntersection<T, AccountPlansOrderGroupByArgs, OrderByArg> & InputErrors): {} extends InputErrors ? GetAccountPlansOrderGroupByPayload<T> : Prisma.PrismaPromise<InputErrors>
  /**
   * Fields of the AccountPlansOrder model
   */
  readonly fields: AccountPlansOrderFieldRefs;
  }

  /**
   * The delegate class that acts as a "Promise-like" for AccountPlansOrder.
   * Why is this prefixed with `Prisma__`?
   * Because we want to prevent naming conflicts as mentioned in
   * https://github.com/prisma/prisma-client-js/issues/707
   */
  export interface Prisma__AccountPlansOrderClient<T, Null = never, ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs, GlobalOmitOptions = {}> extends Prisma.PrismaPromise<T> {
    readonly [Symbol.toStringTag]: "PrismaPromise"
    /**
     * Attaches callbacks for the resolution and/or rejection of the Promise.
     * @param onfulfilled The callback to execute when the Promise is resolved.
     * @param onrejected The callback to execute when the Promise is rejected.
     * @returns A Promise for the completion of which ever callback is executed.
     */
    then<TResult1 = T, TResult2 = never>(onfulfilled?: ((value: T) => TResult1 | PromiseLike<TResult1>) | undefined | null, onrejected?: ((reason: any) => TResult2 | PromiseLike<TResult2>) | undefined | null): $Utils.JsPromise<TResult1 | TResult2>
    /**
     * Attaches a callback for only the rejection of the Promise.
     * @param onrejected The callback to execute when the Promise is rejected.
     * @returns A Promise for the completion of the callback.
     */
    catch<TResult = never>(onrejected?: ((reason: any) => TResult | PromiseLike<TResult>) | undefined | null): $Utils.JsPromise<T | TResult>
    /**
     * Attaches a callback that is invoked when the Promise is settled (fulfilled or rejected). The
     * resolved value cannot be modified from the callback.
     * @param onfinally The callback to execute when the Promise is settled (fulfilled or rejected).
     * @returns A Promise for the completion of the callback.
     */
    finally(onfinally?: (() => void) | undefined | null): $Utils.JsPromise<T>
  }




  /**
   * Fields of the AccountPlansOrder model
   */
  interface AccountPlansOrderFieldRefs {
    readonly limitsId: FieldRef<"AccountPlansOrder", 'String'>
    readonly version: FieldRef<"AccountPlansOrder", 'Int'>
    readonly confirmed: FieldRef<"AccountPlansOrder", 'Boolean'>
  }
    

  // Custom InputTypes
  /**
   * AccountPlansOrder findUnique
   */
  export type AccountPlansOrderFindUniqueArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the AccountPlansOrder
     */
    select?: AccountPlansOrderSelect<ExtArgs> | null
    /**
     * Omit specific fields from the AccountPlansOrder
     */
    omit?: AccountPlansOrderOmit<ExtArgs> | null
    /**
     * Filter, which AccountPlansOrder to fetch.
     */
    where: AccountPlansOrderWhereUniqueInput
  }

  /**
   * AccountPlansOrder findUniqueOrThrow
   */
  export type AccountPlansOrderFindUniqueOrThrowArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the AccountPlansOrder
     */
    select?: AccountPlansOrderSelect<ExtArgs> | null
    /**
     * Omit specific fields from the AccountPlansOrder
     */
    omit?: AccountPlansOrderOmit<ExtArgs> | null
    /**
     * Filter, which AccountPlansOrder to fetch.
     */
    where: AccountPlansOrderWhereUniqueInput
  }

  /**
   * AccountPlansOrder findFirst
   */
  export type AccountPlansOrderFindFirstArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the AccountPlansOrder
     */
    select?: AccountPlansOrderSelect<ExtArgs> | null
    /**
     * Omit specific fields from the AccountPlansOrder
     */
    omit?: AccountPlansOrderOmit<ExtArgs> | null
    /**
     * Filter, which AccountPlansOrder to fetch.
     */
    where?: AccountPlansOrderWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of AccountPlansOrders to fetch.
     */
    orderBy?: AccountPlansOrderOrderByWithRelationInput | AccountPlansOrderOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for searching for AccountPlansOrders.
     */
    cursor?: AccountPlansOrderWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` AccountPlansOrders from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` AccountPlansOrders.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/distinct Distinct Docs}
     * 
     * Filter by unique combinations of AccountPlansOrders.
     */
    distinct?: AccountPlansOrderScalarFieldEnum | AccountPlansOrderScalarFieldEnum[]
  }

  /**
   * AccountPlansOrder findFirstOrThrow
   */
  export type AccountPlansOrderFindFirstOrThrowArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the AccountPlansOrder
     */
    select?: AccountPlansOrderSelect<ExtArgs> | null
    /**
     * Omit specific fields from the AccountPlansOrder
     */
    omit?: AccountPlansOrderOmit<ExtArgs> | null
    /**
     * Filter, which AccountPlansOrder to fetch.
     */
    where?: AccountPlansOrderWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of AccountPlansOrders to fetch.
     */
    orderBy?: AccountPlansOrderOrderByWithRelationInput | AccountPlansOrderOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for searching for AccountPlansOrders.
     */
    cursor?: AccountPlansOrderWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` AccountPlansOrders from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` AccountPlansOrders.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/distinct Distinct Docs}
     * 
     * Filter by unique combinations of AccountPlansOrders.
     */
    distinct?: AccountPlansOrderScalarFieldEnum | AccountPlansOrderScalarFieldEnum[]
  }

  /**
   * AccountPlansOrder findMany
   */
  export type AccountPlansOrderFindManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the AccountPlansOrder
     */
    select?: AccountPlansOrderSelect<ExtArgs> | null
    /**
     * Omit specific fields from the AccountPlansOrder
     */
    omit?: AccountPlansOrderOmit<ExtArgs> | null
    /**
     * Filter, which AccountPlansOrders to fetch.
     */
    where?: AccountPlansOrderWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of AccountPlansOrders to fetch.
     */
    orderBy?: AccountPlansOrderOrderByWithRelationInput | AccountPlansOrderOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for listing AccountPlansOrders.
     */
    cursor?: AccountPlansOrderWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` AccountPlansOrders from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` AccountPlansOrders.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/distinct Distinct Docs}
     * 
     * Filter by unique combinations of AccountPlansOrders.
     */
    distinct?: AccountPlansOrderScalarFieldEnum | AccountPlansOrderScalarFieldEnum[]
  }

  /**
   * AccountPlansOrder create
   */
  export type AccountPlansOrderCreateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the AccountPlansOrder
     */
    select?: AccountPlansOrderSelect<ExtArgs> | null
    /**
     * Omit specific fields from the AccountPlansOrder
     */
    omit?: AccountPlansOrderOmit<ExtArgs> | null
    /**
     * The data needed to create a AccountPlansOrder.
     */
    data: XOR<AccountPlansOrderCreateInput, AccountPlansOrderUncheckedCreateInput>
  }

  /**
   * AccountPlansOrder createMany
   */
  export type AccountPlansOrderCreateManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * The data used to create many AccountPlansOrders.
     */
    data: AccountPlansOrderCreateManyInput | AccountPlansOrderCreateManyInput[]
    skipDuplicates?: boolean
  }

  /**
   * AccountPlansOrder createManyAndReturn
   */
  export type AccountPlansOrderCreateManyAndReturnArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the AccountPlansOrder
     */
    select?: AccountPlansOrderSelectCreateManyAndReturn<ExtArgs> | null
    /**
     * Omit specific fields from the AccountPlansOrder
     */
    omit?: AccountPlansOrderOmit<ExtArgs> | null
    /**
     * The data used to create many AccountPlansOrders.
     */
    data: AccountPlansOrderCreateManyInput | AccountPlansOrderCreateManyInput[]
    skipDuplicates?: boolean
  }

  /**
   * AccountPlansOrder update
   */
  export type AccountPlansOrderUpdateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the AccountPlansOrder
     */
    select?: AccountPlansOrderSelect<ExtArgs> | null
    /**
     * Omit specific fields from the AccountPlansOrder
     */
    omit?: AccountPlansOrderOmit<ExtArgs> | null
    /**
     * The data needed to update a AccountPlansOrder.
     */
    data: XOR<AccountPlansOrderUpdateInput, AccountPlansOrderUncheckedUpdateInput>
    /**
     * Choose, which AccountPlansOrder to update.
     */
    where: AccountPlansOrderWhereUniqueInput
  }

  /**
   * AccountPlansOrder updateMany
   */
  export type AccountPlansOrderUpdateManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * The data used to update AccountPlansOrders.
     */
    data: XOR<AccountPlansOrderUpdateManyMutationInput, AccountPlansOrderUncheckedUpdateManyInput>
    /**
     * Filter which AccountPlansOrders to update
     */
    where?: AccountPlansOrderWhereInput
    /**
     * Limit how many AccountPlansOrders to update.
     */
    limit?: number
  }

  /**
   * AccountPlansOrder updateManyAndReturn
   */
  export type AccountPlansOrderUpdateManyAndReturnArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the AccountPlansOrder
     */
    select?: AccountPlansOrderSelectUpdateManyAndReturn<ExtArgs> | null
    /**
     * Omit specific fields from the AccountPlansOrder
     */
    omit?: AccountPlansOrderOmit<ExtArgs> | null
    /**
     * The data used to update AccountPlansOrders.
     */
    data: XOR<AccountPlansOrderUpdateManyMutationInput, AccountPlansOrderUncheckedUpdateManyInput>
    /**
     * Filter which AccountPlansOrders to update
     */
    where?: AccountPlansOrderWhereInput
    /**
     * Limit how many AccountPlansOrders to update.
     */
    limit?: number
  }

  /**
   * AccountPlansOrder upsert
   */
  export type AccountPlansOrderUpsertArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the AccountPlansOrder
     */
    select?: AccountPlansOrderSelect<ExtArgs> | null
    /**
     * Omit specific fields from the AccountPlansOrder
     */
    omit?: AccountPlansOrderOmit<ExtArgs> | null
    /**
     * The filter to search for the AccountPlansOrder to update in case it exists.
     */
    where: AccountPlansOrderWhereUniqueInput
    /**
     * In case the AccountPlansOrder found by the `where` argument doesn't exist, create a new AccountPlansOrder with this data.
     */
    create: XOR<AccountPlansOrderCreateInput, AccountPlansOrderUncheckedCreateInput>
    /**
     * In case the AccountPlansOrder was found with the provided `where` argument, update it with this data.
     */
    update: XOR<AccountPlansOrderUpdateInput, AccountPlansOrderUncheckedUpdateInput>
  }

  /**
   * AccountPlansOrder delete
   */
  export type AccountPlansOrderDeleteArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the AccountPlansOrder
     */
    select?: AccountPlansOrderSelect<ExtArgs> | null
    /**
     * Omit specific fields from the AccountPlansOrder
     */
    omit?: AccountPlansOrderOmit<ExtArgs> | null
    /**
     * Filter which AccountPlansOrder to delete.
     */
    where: AccountPlansOrderWhereUniqueInput
  }

  /**
   * AccountPlansOrder deleteMany
   */
  export type AccountPlansOrderDeleteManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Filter which AccountPlansOrders to delete
     */
    where?: AccountPlansOrderWhereInput
    /**
     * Limit how many AccountPlansOrders to delete.
     */
    limit?: number
  }

  /**
   * AccountPlansOrder without action
   */
  export type AccountPlansOrderDefaultArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the AccountPlansOrder
     */
    select?: AccountPlansOrderSelect<ExtArgs> | null
    /**
     * Omit specific fields from the AccountPlansOrder
     */
    omit?: AccountPlansOrderOmit<ExtArgs> | null
  }


  /**
   * Model PlanInvitation
   */

  export type AggregatePlanInvitation = {
    _count: PlanInvitationCountAggregateOutputType | null
    _avg: PlanInvitationAvgAggregateOutputType | null
    _sum: PlanInvitationSumAggregateOutputType | null
    _min: PlanInvitationMinAggregateOutputType | null
    _max: PlanInvitationMaxAggregateOutputType | null
  }

  export type PlanInvitationAvgAggregateOutputType = {
    durationCount: number | null
    maxUses: number | null
    uses: number | null
  }

  export type PlanInvitationSumAggregateOutputType = {
    durationCount: number | null
    maxUses: number | null
    uses: number | null
  }

  export type PlanInvitationMinAggregateOutputType = {
    id: string | null
    code: string | null
    plan: $Enums.PlanCode | null
    durationCount: number | null
    durationUnit: $Enums.DurationUnit | null
    maxUses: number | null
    uses: number | null
    expiresAt: Date | null
    revokedAt: Date | null
    createdAt: Date | null
  }

  export type PlanInvitationMaxAggregateOutputType = {
    id: string | null
    code: string | null
    plan: $Enums.PlanCode | null
    durationCount: number | null
    durationUnit: $Enums.DurationUnit | null
    maxUses: number | null
    uses: number | null
    expiresAt: Date | null
    revokedAt: Date | null
    createdAt: Date | null
  }

  export type PlanInvitationCountAggregateOutputType = {
    id: number
    code: number
    plan: number
    durationCount: number
    durationUnit: number
    maxUses: number
    uses: number
    expiresAt: number
    revokedAt: number
    createdAt: number
    _all: number
  }


  export type PlanInvitationAvgAggregateInputType = {
    durationCount?: true
    maxUses?: true
    uses?: true
  }

  export type PlanInvitationSumAggregateInputType = {
    durationCount?: true
    maxUses?: true
    uses?: true
  }

  export type PlanInvitationMinAggregateInputType = {
    id?: true
    code?: true
    plan?: true
    durationCount?: true
    durationUnit?: true
    maxUses?: true
    uses?: true
    expiresAt?: true
    revokedAt?: true
    createdAt?: true
  }

  export type PlanInvitationMaxAggregateInputType = {
    id?: true
    code?: true
    plan?: true
    durationCount?: true
    durationUnit?: true
    maxUses?: true
    uses?: true
    expiresAt?: true
    revokedAt?: true
    createdAt?: true
  }

  export type PlanInvitationCountAggregateInputType = {
    id?: true
    code?: true
    plan?: true
    durationCount?: true
    durationUnit?: true
    maxUses?: true
    uses?: true
    expiresAt?: true
    revokedAt?: true
    createdAt?: true
    _all?: true
  }

  export type PlanInvitationAggregateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Filter which PlanInvitation to aggregate.
     */
    where?: PlanInvitationWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of PlanInvitations to fetch.
     */
    orderBy?: PlanInvitationOrderByWithRelationInput | PlanInvitationOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the start position
     */
    cursor?: PlanInvitationWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` PlanInvitations from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` PlanInvitations.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Count returned PlanInvitations
    **/
    _count?: true | PlanInvitationCountAggregateInputType
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Select which fields to average
    **/
    _avg?: PlanInvitationAvgAggregateInputType
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Select which fields to sum
    **/
    _sum?: PlanInvitationSumAggregateInputType
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Select which fields to find the minimum value
    **/
    _min?: PlanInvitationMinAggregateInputType
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Select which fields to find the maximum value
    **/
    _max?: PlanInvitationMaxAggregateInputType
  }

  export type GetPlanInvitationAggregateType<T extends PlanInvitationAggregateArgs> = {
        [P in keyof T & keyof AggregatePlanInvitation]: P extends '_count' | 'count'
      ? T[P] extends true
        ? number
        : GetScalarType<T[P], AggregatePlanInvitation[P]>
      : GetScalarType<T[P], AggregatePlanInvitation[P]>
  }




  export type PlanInvitationGroupByArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    where?: PlanInvitationWhereInput
    orderBy?: PlanInvitationOrderByWithAggregationInput | PlanInvitationOrderByWithAggregationInput[]
    by: PlanInvitationScalarFieldEnum[] | PlanInvitationScalarFieldEnum
    having?: PlanInvitationScalarWhereWithAggregatesInput
    take?: number
    skip?: number
    _count?: PlanInvitationCountAggregateInputType | true
    _avg?: PlanInvitationAvgAggregateInputType
    _sum?: PlanInvitationSumAggregateInputType
    _min?: PlanInvitationMinAggregateInputType
    _max?: PlanInvitationMaxAggregateInputType
  }

  export type PlanInvitationGroupByOutputType = {
    id: string
    code: string
    plan: $Enums.PlanCode
    durationCount: number
    durationUnit: $Enums.DurationUnit
    maxUses: number
    uses: number
    expiresAt: Date
    revokedAt: Date | null
    createdAt: Date
    _count: PlanInvitationCountAggregateOutputType | null
    _avg: PlanInvitationAvgAggregateOutputType | null
    _sum: PlanInvitationSumAggregateOutputType | null
    _min: PlanInvitationMinAggregateOutputType | null
    _max: PlanInvitationMaxAggregateOutputType | null
  }

  type GetPlanInvitationGroupByPayload<T extends PlanInvitationGroupByArgs> = Prisma.PrismaPromise<
    Array<
      PickEnumerable<PlanInvitationGroupByOutputType, T['by']> &
        {
          [P in ((keyof T) & (keyof PlanInvitationGroupByOutputType))]: P extends '_count'
            ? T[P] extends boolean
              ? number
              : GetScalarType<T[P], PlanInvitationGroupByOutputType[P]>
            : GetScalarType<T[P], PlanInvitationGroupByOutputType[P]>
        }
      >
    >


  export type PlanInvitationSelect<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetSelect<{
    id?: boolean
    code?: boolean
    plan?: boolean
    durationCount?: boolean
    durationUnit?: boolean
    maxUses?: boolean
    uses?: boolean
    expiresAt?: boolean
    revokedAt?: boolean
    createdAt?: boolean
  }, ExtArgs["result"]["planInvitation"]>

  export type PlanInvitationSelectCreateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetSelect<{
    id?: boolean
    code?: boolean
    plan?: boolean
    durationCount?: boolean
    durationUnit?: boolean
    maxUses?: boolean
    uses?: boolean
    expiresAt?: boolean
    revokedAt?: boolean
    createdAt?: boolean
  }, ExtArgs["result"]["planInvitation"]>

  export type PlanInvitationSelectUpdateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetSelect<{
    id?: boolean
    code?: boolean
    plan?: boolean
    durationCount?: boolean
    durationUnit?: boolean
    maxUses?: boolean
    uses?: boolean
    expiresAt?: boolean
    revokedAt?: boolean
    createdAt?: boolean
  }, ExtArgs["result"]["planInvitation"]>

  export type PlanInvitationSelectScalar = {
    id?: boolean
    code?: boolean
    plan?: boolean
    durationCount?: boolean
    durationUnit?: boolean
    maxUses?: boolean
    uses?: boolean
    expiresAt?: boolean
    revokedAt?: boolean
    createdAt?: boolean
  }

  export type PlanInvitationOmit<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetOmit<"id" | "code" | "plan" | "durationCount" | "durationUnit" | "maxUses" | "uses" | "expiresAt" | "revokedAt" | "createdAt", ExtArgs["result"]["planInvitation"]>

  export type $PlanInvitationPayload<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    name: "PlanInvitation"
    objects: {}
    scalars: $Extensions.GetPayloadResult<{
      id: string
      /**
       * The secret of the link.
       */
      code: string
      plan: $Enums.PlanCode
      durationCount: number
      durationUnit: $Enums.DurationUnit
      maxUses: number
      /**
       * How many people accepted: the rows of `PlanInvitationUse`.
       */
      uses: number
      /**
       * Until when it can be accepted; what it gave lasts on.
       */
      expiresAt: Date
      revokedAt: Date | null
      createdAt: Date
    }, ExtArgs["result"]["planInvitation"]>
    composites: {}
  }

  type PlanInvitationGetPayload<S extends boolean | null | undefined | PlanInvitationDefaultArgs> = $Result.GetResult<Prisma.$PlanInvitationPayload, S>

  type PlanInvitationCountArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> =
    Omit<PlanInvitationFindManyArgs, 'select' | 'include' | 'distinct' | 'omit'> & {
      select?: PlanInvitationCountAggregateInputType | true
    }

  export interface PlanInvitationDelegate<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs, GlobalOmitOptions = {}> {
    [K: symbol]: { types: Prisma.TypeMap<ExtArgs>['model']['PlanInvitation'], meta: { name: 'PlanInvitation' } }
    /**
     * Find zero or one PlanInvitation that matches the filter.
     * @param {PlanInvitationFindUniqueArgs} args - Arguments to find a PlanInvitation
     * @example
     * // Get one PlanInvitation
     * const planInvitation = await prisma.planInvitation.findUnique({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findUnique<T extends PlanInvitationFindUniqueArgs>(args: SelectSubset<T, PlanInvitationFindUniqueArgs<ExtArgs>>): Prisma__PlanInvitationClient<$Result.GetResult<Prisma.$PlanInvitationPayload<ExtArgs>, T, "findUnique", GlobalOmitOptions> | null, null, ExtArgs, GlobalOmitOptions>

    /**
     * Find one PlanInvitation that matches the filter or throw an error with `error.code='P2025'`
     * if no matches were found.
     * @param {PlanInvitationFindUniqueOrThrowArgs} args - Arguments to find a PlanInvitation
     * @example
     * // Get one PlanInvitation
     * const planInvitation = await prisma.planInvitation.findUniqueOrThrow({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findUniqueOrThrow<T extends PlanInvitationFindUniqueOrThrowArgs>(args: SelectSubset<T, PlanInvitationFindUniqueOrThrowArgs<ExtArgs>>): Prisma__PlanInvitationClient<$Result.GetResult<Prisma.$PlanInvitationPayload<ExtArgs>, T, "findUniqueOrThrow", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Find the first PlanInvitation that matches the filter.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {PlanInvitationFindFirstArgs} args - Arguments to find a PlanInvitation
     * @example
     * // Get one PlanInvitation
     * const planInvitation = await prisma.planInvitation.findFirst({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findFirst<T extends PlanInvitationFindFirstArgs>(args?: SelectSubset<T, PlanInvitationFindFirstArgs<ExtArgs>>): Prisma__PlanInvitationClient<$Result.GetResult<Prisma.$PlanInvitationPayload<ExtArgs>, T, "findFirst", GlobalOmitOptions> | null, null, ExtArgs, GlobalOmitOptions>

    /**
     * Find the first PlanInvitation that matches the filter or
     * throw `PrismaKnownClientError` with `P2025` code if no matches were found.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {PlanInvitationFindFirstOrThrowArgs} args - Arguments to find a PlanInvitation
     * @example
     * // Get one PlanInvitation
     * const planInvitation = await prisma.planInvitation.findFirstOrThrow({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findFirstOrThrow<T extends PlanInvitationFindFirstOrThrowArgs>(args?: SelectSubset<T, PlanInvitationFindFirstOrThrowArgs<ExtArgs>>): Prisma__PlanInvitationClient<$Result.GetResult<Prisma.$PlanInvitationPayload<ExtArgs>, T, "findFirstOrThrow", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Find zero or more PlanInvitations that matches the filter.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {PlanInvitationFindManyArgs} args - Arguments to filter and select certain fields only.
     * @example
     * // Get all PlanInvitations
     * const planInvitations = await prisma.planInvitation.findMany()
     * 
     * // Get first 10 PlanInvitations
     * const planInvitations = await prisma.planInvitation.findMany({ take: 10 })
     * 
     * // Only select the `id`
     * const planInvitationWithIdOnly = await prisma.planInvitation.findMany({ select: { id: true } })
     * 
     */
    findMany<T extends PlanInvitationFindManyArgs>(args?: SelectSubset<T, PlanInvitationFindManyArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$PlanInvitationPayload<ExtArgs>, T, "findMany", GlobalOmitOptions>>

    /**
     * Create a PlanInvitation.
     * @param {PlanInvitationCreateArgs} args - Arguments to create a PlanInvitation.
     * @example
     * // Create one PlanInvitation
     * const PlanInvitation = await prisma.planInvitation.create({
     *   data: {
     *     // ... data to create a PlanInvitation
     *   }
     * })
     * 
     */
    create<T extends PlanInvitationCreateArgs>(args: SelectSubset<T, PlanInvitationCreateArgs<ExtArgs>>): Prisma__PlanInvitationClient<$Result.GetResult<Prisma.$PlanInvitationPayload<ExtArgs>, T, "create", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Create many PlanInvitations.
     * @param {PlanInvitationCreateManyArgs} args - Arguments to create many PlanInvitations.
     * @example
     * // Create many PlanInvitations
     * const planInvitation = await prisma.planInvitation.createMany({
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     *     
     */
    createMany<T extends PlanInvitationCreateManyArgs>(args?: SelectSubset<T, PlanInvitationCreateManyArgs<ExtArgs>>): Prisma.PrismaPromise<BatchPayload>

    /**
     * Create many PlanInvitations and returns the data saved in the database.
     * @param {PlanInvitationCreateManyAndReturnArgs} args - Arguments to create many PlanInvitations.
     * @example
     * // Create many PlanInvitations
     * const planInvitation = await prisma.planInvitation.createManyAndReturn({
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * 
     * // Create many PlanInvitations and only return the `id`
     * const planInvitationWithIdOnly = await prisma.planInvitation.createManyAndReturn({
     *   select: { id: true },
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * 
     */
    createManyAndReturn<T extends PlanInvitationCreateManyAndReturnArgs>(args?: SelectSubset<T, PlanInvitationCreateManyAndReturnArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$PlanInvitationPayload<ExtArgs>, T, "createManyAndReturn", GlobalOmitOptions>>

    /**
     * Delete a PlanInvitation.
     * @param {PlanInvitationDeleteArgs} args - Arguments to delete one PlanInvitation.
     * @example
     * // Delete one PlanInvitation
     * const PlanInvitation = await prisma.planInvitation.delete({
     *   where: {
     *     // ... filter to delete one PlanInvitation
     *   }
     * })
     * 
     */
    delete<T extends PlanInvitationDeleteArgs>(args: SelectSubset<T, PlanInvitationDeleteArgs<ExtArgs>>): Prisma__PlanInvitationClient<$Result.GetResult<Prisma.$PlanInvitationPayload<ExtArgs>, T, "delete", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Update one PlanInvitation.
     * @param {PlanInvitationUpdateArgs} args - Arguments to update one PlanInvitation.
     * @example
     * // Update one PlanInvitation
     * const planInvitation = await prisma.planInvitation.update({
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: {
     *     // ... provide data here
     *   }
     * })
     * 
     */
    update<T extends PlanInvitationUpdateArgs>(args: SelectSubset<T, PlanInvitationUpdateArgs<ExtArgs>>): Prisma__PlanInvitationClient<$Result.GetResult<Prisma.$PlanInvitationPayload<ExtArgs>, T, "update", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Delete zero or more PlanInvitations.
     * @param {PlanInvitationDeleteManyArgs} args - Arguments to filter PlanInvitations to delete.
     * @example
     * // Delete a few PlanInvitations
     * const { count } = await prisma.planInvitation.deleteMany({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     * 
     */
    deleteMany<T extends PlanInvitationDeleteManyArgs>(args?: SelectSubset<T, PlanInvitationDeleteManyArgs<ExtArgs>>): Prisma.PrismaPromise<BatchPayload>

    /**
     * Update zero or more PlanInvitations.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {PlanInvitationUpdateManyArgs} args - Arguments to update one or more rows.
     * @example
     * // Update many PlanInvitations
     * const planInvitation = await prisma.planInvitation.updateMany({
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: {
     *     // ... provide data here
     *   }
     * })
     * 
     */
    updateMany<T extends PlanInvitationUpdateManyArgs>(args: SelectSubset<T, PlanInvitationUpdateManyArgs<ExtArgs>>): Prisma.PrismaPromise<BatchPayload>

    /**
     * Update zero or more PlanInvitations and returns the data updated in the database.
     * @param {PlanInvitationUpdateManyAndReturnArgs} args - Arguments to update many PlanInvitations.
     * @example
     * // Update many PlanInvitations
     * const planInvitation = await prisma.planInvitation.updateManyAndReturn({
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * 
     * // Update zero or more PlanInvitations and only return the `id`
     * const planInvitationWithIdOnly = await prisma.planInvitation.updateManyAndReturn({
     *   select: { id: true },
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * 
     */
    updateManyAndReturn<T extends PlanInvitationUpdateManyAndReturnArgs>(args: SelectSubset<T, PlanInvitationUpdateManyAndReturnArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$PlanInvitationPayload<ExtArgs>, T, "updateManyAndReturn", GlobalOmitOptions>>

    /**
     * Create or update one PlanInvitation.
     * @param {PlanInvitationUpsertArgs} args - Arguments to update or create a PlanInvitation.
     * @example
     * // Update or create a PlanInvitation
     * const planInvitation = await prisma.planInvitation.upsert({
     *   create: {
     *     // ... data to create a PlanInvitation
     *   },
     *   update: {
     *     // ... in case it already exists, update
     *   },
     *   where: {
     *     // ... the filter for the PlanInvitation we want to update
     *   }
     * })
     */
    upsert<T extends PlanInvitationUpsertArgs>(args: SelectSubset<T, PlanInvitationUpsertArgs<ExtArgs>>): Prisma__PlanInvitationClient<$Result.GetResult<Prisma.$PlanInvitationPayload<ExtArgs>, T, "upsert", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>


    /**
     * Count the number of PlanInvitations.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {PlanInvitationCountArgs} args - Arguments to filter PlanInvitations to count.
     * @example
     * // Count the number of PlanInvitations
     * const count = await prisma.planInvitation.count({
     *   where: {
     *     // ... the filter for the PlanInvitations we want to count
     *   }
     * })
    **/
    count<T extends PlanInvitationCountArgs>(
      args?: Subset<T, PlanInvitationCountArgs>,
    ): Prisma.PrismaPromise<
      T extends $Utils.Record<'select', any>
        ? T['select'] extends true
          ? number
          : GetScalarType<T['select'], PlanInvitationCountAggregateOutputType>
        : number
    >

    /**
     * Allows you to perform aggregations operations on a PlanInvitation.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {PlanInvitationAggregateArgs} args - Select which aggregations you would like to apply and on what fields.
     * @example
     * // Ordered by age ascending
     * // Where email contains prisma.io
     * // Limited to the 10 users
     * const aggregations = await prisma.user.aggregate({
     *   _avg: {
     *     age: true,
     *   },
     *   where: {
     *     email: {
     *       contains: "prisma.io",
     *     },
     *   },
     *   orderBy: {
     *     age: "asc",
     *   },
     *   take: 10,
     * })
    **/
    aggregate<T extends PlanInvitationAggregateArgs>(args: Subset<T, PlanInvitationAggregateArgs>): Prisma.PrismaPromise<GetPlanInvitationAggregateType<T>>

    /**
     * Group by PlanInvitation.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {PlanInvitationGroupByArgs} args - Group by arguments.
     * @example
     * // Group by city, order by createdAt, get count
     * const result = await prisma.user.groupBy({
     *   by: ['city', 'createdAt'],
     *   orderBy: {
     *     createdAt: true
     *   },
     *   _count: {
     *     _all: true
     *   },
     * })
     * 
    **/
    groupBy<
      T extends PlanInvitationGroupByArgs,
      HasSelectOrTake extends Or<
        Extends<'skip', Keys<T>>,
        Extends<'take', Keys<T>>
      >,
      OrderByArg extends True extends HasSelectOrTake
        ? { orderBy: PlanInvitationGroupByArgs['orderBy'] }
        : { orderBy?: PlanInvitationGroupByArgs['orderBy'] },
      OrderFields extends ExcludeUnderscoreKeys<Keys<MaybeTupleToUnion<T['orderBy']>>>,
      ByFields extends MaybeTupleToUnion<T['by']>,
      ByValid extends Has<ByFields, OrderFields>,
      HavingFields extends GetHavingFields<T['having']>,
      HavingValid extends Has<ByFields, HavingFields>,
      ByEmpty extends T['by'] extends never[] ? True : False,
      InputErrors extends ByEmpty extends True
      ? `Error: "by" must not be empty.`
      : HavingValid extends False
      ? {
          [P in HavingFields]: P extends ByFields
            ? never
            : P extends string
            ? `Error: Field "${P}" used in "having" needs to be provided in "by".`
            : [
                Error,
                'Field ',
                P,
                ` in "having" needs to be provided in "by"`,
              ]
        }[HavingFields]
      : 'take' extends Keys<T>
      ? 'orderBy' extends Keys<T>
        ? ByValid extends True
          ? {}
          : {
              [P in OrderFields]: P extends ByFields
                ? never
                : `Error: Field "${P}" in "orderBy" needs to be provided in "by"`
            }[OrderFields]
        : 'Error: If you provide "take", you also need to provide "orderBy"'
      : 'skip' extends Keys<T>
      ? 'orderBy' extends Keys<T>
        ? ByValid extends True
          ? {}
          : {
              [P in OrderFields]: P extends ByFields
                ? never
                : `Error: Field "${P}" in "orderBy" needs to be provided in "by"`
            }[OrderFields]
        : 'Error: If you provide "skip", you also need to provide "orderBy"'
      : ByValid extends True
      ? {}
      : {
          [P in OrderFields]: P extends ByFields
            ? never
            : `Error: Field "${P}" in "orderBy" needs to be provided in "by"`
        }[OrderFields]
    >(args: SubsetIntersection<T, PlanInvitationGroupByArgs, OrderByArg> & InputErrors): {} extends InputErrors ? GetPlanInvitationGroupByPayload<T> : Prisma.PrismaPromise<InputErrors>
  /**
   * Fields of the PlanInvitation model
   */
  readonly fields: PlanInvitationFieldRefs;
  }

  /**
   * The delegate class that acts as a "Promise-like" for PlanInvitation.
   * Why is this prefixed with `Prisma__`?
   * Because we want to prevent naming conflicts as mentioned in
   * https://github.com/prisma/prisma-client-js/issues/707
   */
  export interface Prisma__PlanInvitationClient<T, Null = never, ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs, GlobalOmitOptions = {}> extends Prisma.PrismaPromise<T> {
    readonly [Symbol.toStringTag]: "PrismaPromise"
    /**
     * Attaches callbacks for the resolution and/or rejection of the Promise.
     * @param onfulfilled The callback to execute when the Promise is resolved.
     * @param onrejected The callback to execute when the Promise is rejected.
     * @returns A Promise for the completion of which ever callback is executed.
     */
    then<TResult1 = T, TResult2 = never>(onfulfilled?: ((value: T) => TResult1 | PromiseLike<TResult1>) | undefined | null, onrejected?: ((reason: any) => TResult2 | PromiseLike<TResult2>) | undefined | null): $Utils.JsPromise<TResult1 | TResult2>
    /**
     * Attaches a callback for only the rejection of the Promise.
     * @param onrejected The callback to execute when the Promise is rejected.
     * @returns A Promise for the completion of the callback.
     */
    catch<TResult = never>(onrejected?: ((reason: any) => TResult | PromiseLike<TResult>) | undefined | null): $Utils.JsPromise<T | TResult>
    /**
     * Attaches a callback that is invoked when the Promise is settled (fulfilled or rejected). The
     * resolved value cannot be modified from the callback.
     * @param onfinally The callback to execute when the Promise is settled (fulfilled or rejected).
     * @returns A Promise for the completion of the callback.
     */
    finally(onfinally?: (() => void) | undefined | null): $Utils.JsPromise<T>
  }




  /**
   * Fields of the PlanInvitation model
   */
  interface PlanInvitationFieldRefs {
    readonly id: FieldRef<"PlanInvitation", 'String'>
    readonly code: FieldRef<"PlanInvitation", 'String'>
    readonly plan: FieldRef<"PlanInvitation", 'PlanCode'>
    readonly durationCount: FieldRef<"PlanInvitation", 'Int'>
    readonly durationUnit: FieldRef<"PlanInvitation", 'DurationUnit'>
    readonly maxUses: FieldRef<"PlanInvitation", 'Int'>
    readonly uses: FieldRef<"PlanInvitation", 'Int'>
    readonly expiresAt: FieldRef<"PlanInvitation", 'DateTime'>
    readonly revokedAt: FieldRef<"PlanInvitation", 'DateTime'>
    readonly createdAt: FieldRef<"PlanInvitation", 'DateTime'>
  }
    

  // Custom InputTypes
  /**
   * PlanInvitation findUnique
   */
  export type PlanInvitationFindUniqueArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the PlanInvitation
     */
    select?: PlanInvitationSelect<ExtArgs> | null
    /**
     * Omit specific fields from the PlanInvitation
     */
    omit?: PlanInvitationOmit<ExtArgs> | null
    /**
     * Filter, which PlanInvitation to fetch.
     */
    where: PlanInvitationWhereUniqueInput
  }

  /**
   * PlanInvitation findUniqueOrThrow
   */
  export type PlanInvitationFindUniqueOrThrowArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the PlanInvitation
     */
    select?: PlanInvitationSelect<ExtArgs> | null
    /**
     * Omit specific fields from the PlanInvitation
     */
    omit?: PlanInvitationOmit<ExtArgs> | null
    /**
     * Filter, which PlanInvitation to fetch.
     */
    where: PlanInvitationWhereUniqueInput
  }

  /**
   * PlanInvitation findFirst
   */
  export type PlanInvitationFindFirstArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the PlanInvitation
     */
    select?: PlanInvitationSelect<ExtArgs> | null
    /**
     * Omit specific fields from the PlanInvitation
     */
    omit?: PlanInvitationOmit<ExtArgs> | null
    /**
     * Filter, which PlanInvitation to fetch.
     */
    where?: PlanInvitationWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of PlanInvitations to fetch.
     */
    orderBy?: PlanInvitationOrderByWithRelationInput | PlanInvitationOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for searching for PlanInvitations.
     */
    cursor?: PlanInvitationWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` PlanInvitations from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` PlanInvitations.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/distinct Distinct Docs}
     * 
     * Filter by unique combinations of PlanInvitations.
     */
    distinct?: PlanInvitationScalarFieldEnum | PlanInvitationScalarFieldEnum[]
  }

  /**
   * PlanInvitation findFirstOrThrow
   */
  export type PlanInvitationFindFirstOrThrowArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the PlanInvitation
     */
    select?: PlanInvitationSelect<ExtArgs> | null
    /**
     * Omit specific fields from the PlanInvitation
     */
    omit?: PlanInvitationOmit<ExtArgs> | null
    /**
     * Filter, which PlanInvitation to fetch.
     */
    where?: PlanInvitationWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of PlanInvitations to fetch.
     */
    orderBy?: PlanInvitationOrderByWithRelationInput | PlanInvitationOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for searching for PlanInvitations.
     */
    cursor?: PlanInvitationWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` PlanInvitations from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` PlanInvitations.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/distinct Distinct Docs}
     * 
     * Filter by unique combinations of PlanInvitations.
     */
    distinct?: PlanInvitationScalarFieldEnum | PlanInvitationScalarFieldEnum[]
  }

  /**
   * PlanInvitation findMany
   */
  export type PlanInvitationFindManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the PlanInvitation
     */
    select?: PlanInvitationSelect<ExtArgs> | null
    /**
     * Omit specific fields from the PlanInvitation
     */
    omit?: PlanInvitationOmit<ExtArgs> | null
    /**
     * Filter, which PlanInvitations to fetch.
     */
    where?: PlanInvitationWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of PlanInvitations to fetch.
     */
    orderBy?: PlanInvitationOrderByWithRelationInput | PlanInvitationOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for listing PlanInvitations.
     */
    cursor?: PlanInvitationWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` PlanInvitations from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` PlanInvitations.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/distinct Distinct Docs}
     * 
     * Filter by unique combinations of PlanInvitations.
     */
    distinct?: PlanInvitationScalarFieldEnum | PlanInvitationScalarFieldEnum[]
  }

  /**
   * PlanInvitation create
   */
  export type PlanInvitationCreateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the PlanInvitation
     */
    select?: PlanInvitationSelect<ExtArgs> | null
    /**
     * Omit specific fields from the PlanInvitation
     */
    omit?: PlanInvitationOmit<ExtArgs> | null
    /**
     * The data needed to create a PlanInvitation.
     */
    data: XOR<PlanInvitationCreateInput, PlanInvitationUncheckedCreateInput>
  }

  /**
   * PlanInvitation createMany
   */
  export type PlanInvitationCreateManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * The data used to create many PlanInvitations.
     */
    data: PlanInvitationCreateManyInput | PlanInvitationCreateManyInput[]
    skipDuplicates?: boolean
  }

  /**
   * PlanInvitation createManyAndReturn
   */
  export type PlanInvitationCreateManyAndReturnArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the PlanInvitation
     */
    select?: PlanInvitationSelectCreateManyAndReturn<ExtArgs> | null
    /**
     * Omit specific fields from the PlanInvitation
     */
    omit?: PlanInvitationOmit<ExtArgs> | null
    /**
     * The data used to create many PlanInvitations.
     */
    data: PlanInvitationCreateManyInput | PlanInvitationCreateManyInput[]
    skipDuplicates?: boolean
  }

  /**
   * PlanInvitation update
   */
  export type PlanInvitationUpdateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the PlanInvitation
     */
    select?: PlanInvitationSelect<ExtArgs> | null
    /**
     * Omit specific fields from the PlanInvitation
     */
    omit?: PlanInvitationOmit<ExtArgs> | null
    /**
     * The data needed to update a PlanInvitation.
     */
    data: XOR<PlanInvitationUpdateInput, PlanInvitationUncheckedUpdateInput>
    /**
     * Choose, which PlanInvitation to update.
     */
    where: PlanInvitationWhereUniqueInput
  }

  /**
   * PlanInvitation updateMany
   */
  export type PlanInvitationUpdateManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * The data used to update PlanInvitations.
     */
    data: XOR<PlanInvitationUpdateManyMutationInput, PlanInvitationUncheckedUpdateManyInput>
    /**
     * Filter which PlanInvitations to update
     */
    where?: PlanInvitationWhereInput
    /**
     * Limit how many PlanInvitations to update.
     */
    limit?: number
  }

  /**
   * PlanInvitation updateManyAndReturn
   */
  export type PlanInvitationUpdateManyAndReturnArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the PlanInvitation
     */
    select?: PlanInvitationSelectUpdateManyAndReturn<ExtArgs> | null
    /**
     * Omit specific fields from the PlanInvitation
     */
    omit?: PlanInvitationOmit<ExtArgs> | null
    /**
     * The data used to update PlanInvitations.
     */
    data: XOR<PlanInvitationUpdateManyMutationInput, PlanInvitationUncheckedUpdateManyInput>
    /**
     * Filter which PlanInvitations to update
     */
    where?: PlanInvitationWhereInput
    /**
     * Limit how many PlanInvitations to update.
     */
    limit?: number
  }

  /**
   * PlanInvitation upsert
   */
  export type PlanInvitationUpsertArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the PlanInvitation
     */
    select?: PlanInvitationSelect<ExtArgs> | null
    /**
     * Omit specific fields from the PlanInvitation
     */
    omit?: PlanInvitationOmit<ExtArgs> | null
    /**
     * The filter to search for the PlanInvitation to update in case it exists.
     */
    where: PlanInvitationWhereUniqueInput
    /**
     * In case the PlanInvitation found by the `where` argument doesn't exist, create a new PlanInvitation with this data.
     */
    create: XOR<PlanInvitationCreateInput, PlanInvitationUncheckedCreateInput>
    /**
     * In case the PlanInvitation was found with the provided `where` argument, update it with this data.
     */
    update: XOR<PlanInvitationUpdateInput, PlanInvitationUncheckedUpdateInput>
  }

  /**
   * PlanInvitation delete
   */
  export type PlanInvitationDeleteArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the PlanInvitation
     */
    select?: PlanInvitationSelect<ExtArgs> | null
    /**
     * Omit specific fields from the PlanInvitation
     */
    omit?: PlanInvitationOmit<ExtArgs> | null
    /**
     * Filter which PlanInvitation to delete.
     */
    where: PlanInvitationWhereUniqueInput
  }

  /**
   * PlanInvitation deleteMany
   */
  export type PlanInvitationDeleteManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Filter which PlanInvitations to delete
     */
    where?: PlanInvitationWhereInput
    /**
     * Limit how many PlanInvitations to delete.
     */
    limit?: number
  }

  /**
   * PlanInvitation without action
   */
  export type PlanInvitationDefaultArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the PlanInvitation
     */
    select?: PlanInvitationSelect<ExtArgs> | null
    /**
     * Omit specific fields from the PlanInvitation
     */
    omit?: PlanInvitationOmit<ExtArgs> | null
  }


  /**
   * Model PlanInvitationUse
   */

  export type AggregatePlanInvitationUse = {
    _count: PlanInvitationUseCountAggregateOutputType | null
    _min: PlanInvitationUseMinAggregateOutputType | null
    _max: PlanInvitationUseMaxAggregateOutputType | null
  }

  export type PlanInvitationUseMinAggregateOutputType = {
    invitationId: string | null
    limitsId: string | null
    usedAt: Date | null
  }

  export type PlanInvitationUseMaxAggregateOutputType = {
    invitationId: string | null
    limitsId: string | null
    usedAt: Date | null
  }

  export type PlanInvitationUseCountAggregateOutputType = {
    invitationId: number
    limitsId: number
    usedAt: number
    _all: number
  }


  export type PlanInvitationUseMinAggregateInputType = {
    invitationId?: true
    limitsId?: true
    usedAt?: true
  }

  export type PlanInvitationUseMaxAggregateInputType = {
    invitationId?: true
    limitsId?: true
    usedAt?: true
  }

  export type PlanInvitationUseCountAggregateInputType = {
    invitationId?: true
    limitsId?: true
    usedAt?: true
    _all?: true
  }

  export type PlanInvitationUseAggregateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Filter which PlanInvitationUse to aggregate.
     */
    where?: PlanInvitationUseWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of PlanInvitationUses to fetch.
     */
    orderBy?: PlanInvitationUseOrderByWithRelationInput | PlanInvitationUseOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the start position
     */
    cursor?: PlanInvitationUseWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` PlanInvitationUses from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` PlanInvitationUses.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Count returned PlanInvitationUses
    **/
    _count?: true | PlanInvitationUseCountAggregateInputType
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Select which fields to find the minimum value
    **/
    _min?: PlanInvitationUseMinAggregateInputType
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Select which fields to find the maximum value
    **/
    _max?: PlanInvitationUseMaxAggregateInputType
  }

  export type GetPlanInvitationUseAggregateType<T extends PlanInvitationUseAggregateArgs> = {
        [P in keyof T & keyof AggregatePlanInvitationUse]: P extends '_count' | 'count'
      ? T[P] extends true
        ? number
        : GetScalarType<T[P], AggregatePlanInvitationUse[P]>
      : GetScalarType<T[P], AggregatePlanInvitationUse[P]>
  }




  export type PlanInvitationUseGroupByArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    where?: PlanInvitationUseWhereInput
    orderBy?: PlanInvitationUseOrderByWithAggregationInput | PlanInvitationUseOrderByWithAggregationInput[]
    by: PlanInvitationUseScalarFieldEnum[] | PlanInvitationUseScalarFieldEnum
    having?: PlanInvitationUseScalarWhereWithAggregatesInput
    take?: number
    skip?: number
    _count?: PlanInvitationUseCountAggregateInputType | true
    _min?: PlanInvitationUseMinAggregateInputType
    _max?: PlanInvitationUseMaxAggregateInputType
  }

  export type PlanInvitationUseGroupByOutputType = {
    invitationId: string
    limitsId: string
    usedAt: Date
    _count: PlanInvitationUseCountAggregateOutputType | null
    _min: PlanInvitationUseMinAggregateOutputType | null
    _max: PlanInvitationUseMaxAggregateOutputType | null
  }

  type GetPlanInvitationUseGroupByPayload<T extends PlanInvitationUseGroupByArgs> = Prisma.PrismaPromise<
    Array<
      PickEnumerable<PlanInvitationUseGroupByOutputType, T['by']> &
        {
          [P in ((keyof T) & (keyof PlanInvitationUseGroupByOutputType))]: P extends '_count'
            ? T[P] extends boolean
              ? number
              : GetScalarType<T[P], PlanInvitationUseGroupByOutputType[P]>
            : GetScalarType<T[P], PlanInvitationUseGroupByOutputType[P]>
        }
      >
    >


  export type PlanInvitationUseSelect<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetSelect<{
    invitationId?: boolean
    limitsId?: boolean
    usedAt?: boolean
  }, ExtArgs["result"]["planInvitationUse"]>

  export type PlanInvitationUseSelectCreateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetSelect<{
    invitationId?: boolean
    limitsId?: boolean
    usedAt?: boolean
  }, ExtArgs["result"]["planInvitationUse"]>

  export type PlanInvitationUseSelectUpdateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetSelect<{
    invitationId?: boolean
    limitsId?: boolean
    usedAt?: boolean
  }, ExtArgs["result"]["planInvitationUse"]>

  export type PlanInvitationUseSelectScalar = {
    invitationId?: boolean
    limitsId?: boolean
    usedAt?: boolean
  }

  export type PlanInvitationUseOmit<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetOmit<"invitationId" | "limitsId" | "usedAt", ExtArgs["result"]["planInvitationUse"]>

  export type $PlanInvitationUsePayload<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    name: "PlanInvitationUse"
    objects: {}
    scalars: $Extensions.GetPayloadResult<{
      invitationId: string
      limitsId: string
      usedAt: Date
    }, ExtArgs["result"]["planInvitationUse"]>
    composites: {}
  }

  type PlanInvitationUseGetPayload<S extends boolean | null | undefined | PlanInvitationUseDefaultArgs> = $Result.GetResult<Prisma.$PlanInvitationUsePayload, S>

  type PlanInvitationUseCountArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> =
    Omit<PlanInvitationUseFindManyArgs, 'select' | 'include' | 'distinct' | 'omit'> & {
      select?: PlanInvitationUseCountAggregateInputType | true
    }

  export interface PlanInvitationUseDelegate<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs, GlobalOmitOptions = {}> {
    [K: symbol]: { types: Prisma.TypeMap<ExtArgs>['model']['PlanInvitationUse'], meta: { name: 'PlanInvitationUse' } }
    /**
     * Find zero or one PlanInvitationUse that matches the filter.
     * @param {PlanInvitationUseFindUniqueArgs} args - Arguments to find a PlanInvitationUse
     * @example
     * // Get one PlanInvitationUse
     * const planInvitationUse = await prisma.planInvitationUse.findUnique({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findUnique<T extends PlanInvitationUseFindUniqueArgs>(args: SelectSubset<T, PlanInvitationUseFindUniqueArgs<ExtArgs>>): Prisma__PlanInvitationUseClient<$Result.GetResult<Prisma.$PlanInvitationUsePayload<ExtArgs>, T, "findUnique", GlobalOmitOptions> | null, null, ExtArgs, GlobalOmitOptions>

    /**
     * Find one PlanInvitationUse that matches the filter or throw an error with `error.code='P2025'`
     * if no matches were found.
     * @param {PlanInvitationUseFindUniqueOrThrowArgs} args - Arguments to find a PlanInvitationUse
     * @example
     * // Get one PlanInvitationUse
     * const planInvitationUse = await prisma.planInvitationUse.findUniqueOrThrow({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findUniqueOrThrow<T extends PlanInvitationUseFindUniqueOrThrowArgs>(args: SelectSubset<T, PlanInvitationUseFindUniqueOrThrowArgs<ExtArgs>>): Prisma__PlanInvitationUseClient<$Result.GetResult<Prisma.$PlanInvitationUsePayload<ExtArgs>, T, "findUniqueOrThrow", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Find the first PlanInvitationUse that matches the filter.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {PlanInvitationUseFindFirstArgs} args - Arguments to find a PlanInvitationUse
     * @example
     * // Get one PlanInvitationUse
     * const planInvitationUse = await prisma.planInvitationUse.findFirst({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findFirst<T extends PlanInvitationUseFindFirstArgs>(args?: SelectSubset<T, PlanInvitationUseFindFirstArgs<ExtArgs>>): Prisma__PlanInvitationUseClient<$Result.GetResult<Prisma.$PlanInvitationUsePayload<ExtArgs>, T, "findFirst", GlobalOmitOptions> | null, null, ExtArgs, GlobalOmitOptions>

    /**
     * Find the first PlanInvitationUse that matches the filter or
     * throw `PrismaKnownClientError` with `P2025` code if no matches were found.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {PlanInvitationUseFindFirstOrThrowArgs} args - Arguments to find a PlanInvitationUse
     * @example
     * // Get one PlanInvitationUse
     * const planInvitationUse = await prisma.planInvitationUse.findFirstOrThrow({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findFirstOrThrow<T extends PlanInvitationUseFindFirstOrThrowArgs>(args?: SelectSubset<T, PlanInvitationUseFindFirstOrThrowArgs<ExtArgs>>): Prisma__PlanInvitationUseClient<$Result.GetResult<Prisma.$PlanInvitationUsePayload<ExtArgs>, T, "findFirstOrThrow", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Find zero or more PlanInvitationUses that matches the filter.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {PlanInvitationUseFindManyArgs} args - Arguments to filter and select certain fields only.
     * @example
     * // Get all PlanInvitationUses
     * const planInvitationUses = await prisma.planInvitationUse.findMany()
     * 
     * // Get first 10 PlanInvitationUses
     * const planInvitationUses = await prisma.planInvitationUse.findMany({ take: 10 })
     * 
     * // Only select the `invitationId`
     * const planInvitationUseWithInvitationIdOnly = await prisma.planInvitationUse.findMany({ select: { invitationId: true } })
     * 
     */
    findMany<T extends PlanInvitationUseFindManyArgs>(args?: SelectSubset<T, PlanInvitationUseFindManyArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$PlanInvitationUsePayload<ExtArgs>, T, "findMany", GlobalOmitOptions>>

    /**
     * Create a PlanInvitationUse.
     * @param {PlanInvitationUseCreateArgs} args - Arguments to create a PlanInvitationUse.
     * @example
     * // Create one PlanInvitationUse
     * const PlanInvitationUse = await prisma.planInvitationUse.create({
     *   data: {
     *     // ... data to create a PlanInvitationUse
     *   }
     * })
     * 
     */
    create<T extends PlanInvitationUseCreateArgs>(args: SelectSubset<T, PlanInvitationUseCreateArgs<ExtArgs>>): Prisma__PlanInvitationUseClient<$Result.GetResult<Prisma.$PlanInvitationUsePayload<ExtArgs>, T, "create", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Create many PlanInvitationUses.
     * @param {PlanInvitationUseCreateManyArgs} args - Arguments to create many PlanInvitationUses.
     * @example
     * // Create many PlanInvitationUses
     * const planInvitationUse = await prisma.planInvitationUse.createMany({
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     *     
     */
    createMany<T extends PlanInvitationUseCreateManyArgs>(args?: SelectSubset<T, PlanInvitationUseCreateManyArgs<ExtArgs>>): Prisma.PrismaPromise<BatchPayload>

    /**
     * Create many PlanInvitationUses and returns the data saved in the database.
     * @param {PlanInvitationUseCreateManyAndReturnArgs} args - Arguments to create many PlanInvitationUses.
     * @example
     * // Create many PlanInvitationUses
     * const planInvitationUse = await prisma.planInvitationUse.createManyAndReturn({
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * 
     * // Create many PlanInvitationUses and only return the `invitationId`
     * const planInvitationUseWithInvitationIdOnly = await prisma.planInvitationUse.createManyAndReturn({
     *   select: { invitationId: true },
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * 
     */
    createManyAndReturn<T extends PlanInvitationUseCreateManyAndReturnArgs>(args?: SelectSubset<T, PlanInvitationUseCreateManyAndReturnArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$PlanInvitationUsePayload<ExtArgs>, T, "createManyAndReturn", GlobalOmitOptions>>

    /**
     * Delete a PlanInvitationUse.
     * @param {PlanInvitationUseDeleteArgs} args - Arguments to delete one PlanInvitationUse.
     * @example
     * // Delete one PlanInvitationUse
     * const PlanInvitationUse = await prisma.planInvitationUse.delete({
     *   where: {
     *     // ... filter to delete one PlanInvitationUse
     *   }
     * })
     * 
     */
    delete<T extends PlanInvitationUseDeleteArgs>(args: SelectSubset<T, PlanInvitationUseDeleteArgs<ExtArgs>>): Prisma__PlanInvitationUseClient<$Result.GetResult<Prisma.$PlanInvitationUsePayload<ExtArgs>, T, "delete", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Update one PlanInvitationUse.
     * @param {PlanInvitationUseUpdateArgs} args - Arguments to update one PlanInvitationUse.
     * @example
     * // Update one PlanInvitationUse
     * const planInvitationUse = await prisma.planInvitationUse.update({
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: {
     *     // ... provide data here
     *   }
     * })
     * 
     */
    update<T extends PlanInvitationUseUpdateArgs>(args: SelectSubset<T, PlanInvitationUseUpdateArgs<ExtArgs>>): Prisma__PlanInvitationUseClient<$Result.GetResult<Prisma.$PlanInvitationUsePayload<ExtArgs>, T, "update", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Delete zero or more PlanInvitationUses.
     * @param {PlanInvitationUseDeleteManyArgs} args - Arguments to filter PlanInvitationUses to delete.
     * @example
     * // Delete a few PlanInvitationUses
     * const { count } = await prisma.planInvitationUse.deleteMany({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     * 
     */
    deleteMany<T extends PlanInvitationUseDeleteManyArgs>(args?: SelectSubset<T, PlanInvitationUseDeleteManyArgs<ExtArgs>>): Prisma.PrismaPromise<BatchPayload>

    /**
     * Update zero or more PlanInvitationUses.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {PlanInvitationUseUpdateManyArgs} args - Arguments to update one or more rows.
     * @example
     * // Update many PlanInvitationUses
     * const planInvitationUse = await prisma.planInvitationUse.updateMany({
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: {
     *     // ... provide data here
     *   }
     * })
     * 
     */
    updateMany<T extends PlanInvitationUseUpdateManyArgs>(args: SelectSubset<T, PlanInvitationUseUpdateManyArgs<ExtArgs>>): Prisma.PrismaPromise<BatchPayload>

    /**
     * Update zero or more PlanInvitationUses and returns the data updated in the database.
     * @param {PlanInvitationUseUpdateManyAndReturnArgs} args - Arguments to update many PlanInvitationUses.
     * @example
     * // Update many PlanInvitationUses
     * const planInvitationUse = await prisma.planInvitationUse.updateManyAndReturn({
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * 
     * // Update zero or more PlanInvitationUses and only return the `invitationId`
     * const planInvitationUseWithInvitationIdOnly = await prisma.planInvitationUse.updateManyAndReturn({
     *   select: { invitationId: true },
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * 
     */
    updateManyAndReturn<T extends PlanInvitationUseUpdateManyAndReturnArgs>(args: SelectSubset<T, PlanInvitationUseUpdateManyAndReturnArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$PlanInvitationUsePayload<ExtArgs>, T, "updateManyAndReturn", GlobalOmitOptions>>

    /**
     * Create or update one PlanInvitationUse.
     * @param {PlanInvitationUseUpsertArgs} args - Arguments to update or create a PlanInvitationUse.
     * @example
     * // Update or create a PlanInvitationUse
     * const planInvitationUse = await prisma.planInvitationUse.upsert({
     *   create: {
     *     // ... data to create a PlanInvitationUse
     *   },
     *   update: {
     *     // ... in case it already exists, update
     *   },
     *   where: {
     *     // ... the filter for the PlanInvitationUse we want to update
     *   }
     * })
     */
    upsert<T extends PlanInvitationUseUpsertArgs>(args: SelectSubset<T, PlanInvitationUseUpsertArgs<ExtArgs>>): Prisma__PlanInvitationUseClient<$Result.GetResult<Prisma.$PlanInvitationUsePayload<ExtArgs>, T, "upsert", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>


    /**
     * Count the number of PlanInvitationUses.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {PlanInvitationUseCountArgs} args - Arguments to filter PlanInvitationUses to count.
     * @example
     * // Count the number of PlanInvitationUses
     * const count = await prisma.planInvitationUse.count({
     *   where: {
     *     // ... the filter for the PlanInvitationUses we want to count
     *   }
     * })
    **/
    count<T extends PlanInvitationUseCountArgs>(
      args?: Subset<T, PlanInvitationUseCountArgs>,
    ): Prisma.PrismaPromise<
      T extends $Utils.Record<'select', any>
        ? T['select'] extends true
          ? number
          : GetScalarType<T['select'], PlanInvitationUseCountAggregateOutputType>
        : number
    >

    /**
     * Allows you to perform aggregations operations on a PlanInvitationUse.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {PlanInvitationUseAggregateArgs} args - Select which aggregations you would like to apply and on what fields.
     * @example
     * // Ordered by age ascending
     * // Where email contains prisma.io
     * // Limited to the 10 users
     * const aggregations = await prisma.user.aggregate({
     *   _avg: {
     *     age: true,
     *   },
     *   where: {
     *     email: {
     *       contains: "prisma.io",
     *     },
     *   },
     *   orderBy: {
     *     age: "asc",
     *   },
     *   take: 10,
     * })
    **/
    aggregate<T extends PlanInvitationUseAggregateArgs>(args: Subset<T, PlanInvitationUseAggregateArgs>): Prisma.PrismaPromise<GetPlanInvitationUseAggregateType<T>>

    /**
     * Group by PlanInvitationUse.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {PlanInvitationUseGroupByArgs} args - Group by arguments.
     * @example
     * // Group by city, order by createdAt, get count
     * const result = await prisma.user.groupBy({
     *   by: ['city', 'createdAt'],
     *   orderBy: {
     *     createdAt: true
     *   },
     *   _count: {
     *     _all: true
     *   },
     * })
     * 
    **/
    groupBy<
      T extends PlanInvitationUseGroupByArgs,
      HasSelectOrTake extends Or<
        Extends<'skip', Keys<T>>,
        Extends<'take', Keys<T>>
      >,
      OrderByArg extends True extends HasSelectOrTake
        ? { orderBy: PlanInvitationUseGroupByArgs['orderBy'] }
        : { orderBy?: PlanInvitationUseGroupByArgs['orderBy'] },
      OrderFields extends ExcludeUnderscoreKeys<Keys<MaybeTupleToUnion<T['orderBy']>>>,
      ByFields extends MaybeTupleToUnion<T['by']>,
      ByValid extends Has<ByFields, OrderFields>,
      HavingFields extends GetHavingFields<T['having']>,
      HavingValid extends Has<ByFields, HavingFields>,
      ByEmpty extends T['by'] extends never[] ? True : False,
      InputErrors extends ByEmpty extends True
      ? `Error: "by" must not be empty.`
      : HavingValid extends False
      ? {
          [P in HavingFields]: P extends ByFields
            ? never
            : P extends string
            ? `Error: Field "${P}" used in "having" needs to be provided in "by".`
            : [
                Error,
                'Field ',
                P,
                ` in "having" needs to be provided in "by"`,
              ]
        }[HavingFields]
      : 'take' extends Keys<T>
      ? 'orderBy' extends Keys<T>
        ? ByValid extends True
          ? {}
          : {
              [P in OrderFields]: P extends ByFields
                ? never
                : `Error: Field "${P}" in "orderBy" needs to be provided in "by"`
            }[OrderFields]
        : 'Error: If you provide "take", you also need to provide "orderBy"'
      : 'skip' extends Keys<T>
      ? 'orderBy' extends Keys<T>
        ? ByValid extends True
          ? {}
          : {
              [P in OrderFields]: P extends ByFields
                ? never
                : `Error: Field "${P}" in "orderBy" needs to be provided in "by"`
            }[OrderFields]
        : 'Error: If you provide "skip", you also need to provide "orderBy"'
      : ByValid extends True
      ? {}
      : {
          [P in OrderFields]: P extends ByFields
            ? never
            : `Error: Field "${P}" in "orderBy" needs to be provided in "by"`
        }[OrderFields]
    >(args: SubsetIntersection<T, PlanInvitationUseGroupByArgs, OrderByArg> & InputErrors): {} extends InputErrors ? GetPlanInvitationUseGroupByPayload<T> : Prisma.PrismaPromise<InputErrors>
  /**
   * Fields of the PlanInvitationUse model
   */
  readonly fields: PlanInvitationUseFieldRefs;
  }

  /**
   * The delegate class that acts as a "Promise-like" for PlanInvitationUse.
   * Why is this prefixed with `Prisma__`?
   * Because we want to prevent naming conflicts as mentioned in
   * https://github.com/prisma/prisma-client-js/issues/707
   */
  export interface Prisma__PlanInvitationUseClient<T, Null = never, ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs, GlobalOmitOptions = {}> extends Prisma.PrismaPromise<T> {
    readonly [Symbol.toStringTag]: "PrismaPromise"
    /**
     * Attaches callbacks for the resolution and/or rejection of the Promise.
     * @param onfulfilled The callback to execute when the Promise is resolved.
     * @param onrejected The callback to execute when the Promise is rejected.
     * @returns A Promise for the completion of which ever callback is executed.
     */
    then<TResult1 = T, TResult2 = never>(onfulfilled?: ((value: T) => TResult1 | PromiseLike<TResult1>) | undefined | null, onrejected?: ((reason: any) => TResult2 | PromiseLike<TResult2>) | undefined | null): $Utils.JsPromise<TResult1 | TResult2>
    /**
     * Attaches a callback for only the rejection of the Promise.
     * @param onrejected The callback to execute when the Promise is rejected.
     * @returns A Promise for the completion of the callback.
     */
    catch<TResult = never>(onrejected?: ((reason: any) => TResult | PromiseLike<TResult>) | undefined | null): $Utils.JsPromise<T | TResult>
    /**
     * Attaches a callback that is invoked when the Promise is settled (fulfilled or rejected). The
     * resolved value cannot be modified from the callback.
     * @param onfinally The callback to execute when the Promise is settled (fulfilled or rejected).
     * @returns A Promise for the completion of the callback.
     */
    finally(onfinally?: (() => void) | undefined | null): $Utils.JsPromise<T>
  }




  /**
   * Fields of the PlanInvitationUse model
   */
  interface PlanInvitationUseFieldRefs {
    readonly invitationId: FieldRef<"PlanInvitationUse", 'String'>
    readonly limitsId: FieldRef<"PlanInvitationUse", 'String'>
    readonly usedAt: FieldRef<"PlanInvitationUse", 'DateTime'>
  }
    

  // Custom InputTypes
  /**
   * PlanInvitationUse findUnique
   */
  export type PlanInvitationUseFindUniqueArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the PlanInvitationUse
     */
    select?: PlanInvitationUseSelect<ExtArgs> | null
    /**
     * Omit specific fields from the PlanInvitationUse
     */
    omit?: PlanInvitationUseOmit<ExtArgs> | null
    /**
     * Filter, which PlanInvitationUse to fetch.
     */
    where: PlanInvitationUseWhereUniqueInput
  }

  /**
   * PlanInvitationUse findUniqueOrThrow
   */
  export type PlanInvitationUseFindUniqueOrThrowArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the PlanInvitationUse
     */
    select?: PlanInvitationUseSelect<ExtArgs> | null
    /**
     * Omit specific fields from the PlanInvitationUse
     */
    omit?: PlanInvitationUseOmit<ExtArgs> | null
    /**
     * Filter, which PlanInvitationUse to fetch.
     */
    where: PlanInvitationUseWhereUniqueInput
  }

  /**
   * PlanInvitationUse findFirst
   */
  export type PlanInvitationUseFindFirstArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the PlanInvitationUse
     */
    select?: PlanInvitationUseSelect<ExtArgs> | null
    /**
     * Omit specific fields from the PlanInvitationUse
     */
    omit?: PlanInvitationUseOmit<ExtArgs> | null
    /**
     * Filter, which PlanInvitationUse to fetch.
     */
    where?: PlanInvitationUseWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of PlanInvitationUses to fetch.
     */
    orderBy?: PlanInvitationUseOrderByWithRelationInput | PlanInvitationUseOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for searching for PlanInvitationUses.
     */
    cursor?: PlanInvitationUseWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` PlanInvitationUses from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` PlanInvitationUses.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/distinct Distinct Docs}
     * 
     * Filter by unique combinations of PlanInvitationUses.
     */
    distinct?: PlanInvitationUseScalarFieldEnum | PlanInvitationUseScalarFieldEnum[]
  }

  /**
   * PlanInvitationUse findFirstOrThrow
   */
  export type PlanInvitationUseFindFirstOrThrowArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the PlanInvitationUse
     */
    select?: PlanInvitationUseSelect<ExtArgs> | null
    /**
     * Omit specific fields from the PlanInvitationUse
     */
    omit?: PlanInvitationUseOmit<ExtArgs> | null
    /**
     * Filter, which PlanInvitationUse to fetch.
     */
    where?: PlanInvitationUseWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of PlanInvitationUses to fetch.
     */
    orderBy?: PlanInvitationUseOrderByWithRelationInput | PlanInvitationUseOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for searching for PlanInvitationUses.
     */
    cursor?: PlanInvitationUseWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` PlanInvitationUses from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` PlanInvitationUses.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/distinct Distinct Docs}
     * 
     * Filter by unique combinations of PlanInvitationUses.
     */
    distinct?: PlanInvitationUseScalarFieldEnum | PlanInvitationUseScalarFieldEnum[]
  }

  /**
   * PlanInvitationUse findMany
   */
  export type PlanInvitationUseFindManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the PlanInvitationUse
     */
    select?: PlanInvitationUseSelect<ExtArgs> | null
    /**
     * Omit specific fields from the PlanInvitationUse
     */
    omit?: PlanInvitationUseOmit<ExtArgs> | null
    /**
     * Filter, which PlanInvitationUses to fetch.
     */
    where?: PlanInvitationUseWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of PlanInvitationUses to fetch.
     */
    orderBy?: PlanInvitationUseOrderByWithRelationInput | PlanInvitationUseOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for listing PlanInvitationUses.
     */
    cursor?: PlanInvitationUseWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` PlanInvitationUses from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` PlanInvitationUses.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/distinct Distinct Docs}
     * 
     * Filter by unique combinations of PlanInvitationUses.
     */
    distinct?: PlanInvitationUseScalarFieldEnum | PlanInvitationUseScalarFieldEnum[]
  }

  /**
   * PlanInvitationUse create
   */
  export type PlanInvitationUseCreateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the PlanInvitationUse
     */
    select?: PlanInvitationUseSelect<ExtArgs> | null
    /**
     * Omit specific fields from the PlanInvitationUse
     */
    omit?: PlanInvitationUseOmit<ExtArgs> | null
    /**
     * The data needed to create a PlanInvitationUse.
     */
    data: XOR<PlanInvitationUseCreateInput, PlanInvitationUseUncheckedCreateInput>
  }

  /**
   * PlanInvitationUse createMany
   */
  export type PlanInvitationUseCreateManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * The data used to create many PlanInvitationUses.
     */
    data: PlanInvitationUseCreateManyInput | PlanInvitationUseCreateManyInput[]
    skipDuplicates?: boolean
  }

  /**
   * PlanInvitationUse createManyAndReturn
   */
  export type PlanInvitationUseCreateManyAndReturnArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the PlanInvitationUse
     */
    select?: PlanInvitationUseSelectCreateManyAndReturn<ExtArgs> | null
    /**
     * Omit specific fields from the PlanInvitationUse
     */
    omit?: PlanInvitationUseOmit<ExtArgs> | null
    /**
     * The data used to create many PlanInvitationUses.
     */
    data: PlanInvitationUseCreateManyInput | PlanInvitationUseCreateManyInput[]
    skipDuplicates?: boolean
  }

  /**
   * PlanInvitationUse update
   */
  export type PlanInvitationUseUpdateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the PlanInvitationUse
     */
    select?: PlanInvitationUseSelect<ExtArgs> | null
    /**
     * Omit specific fields from the PlanInvitationUse
     */
    omit?: PlanInvitationUseOmit<ExtArgs> | null
    /**
     * The data needed to update a PlanInvitationUse.
     */
    data: XOR<PlanInvitationUseUpdateInput, PlanInvitationUseUncheckedUpdateInput>
    /**
     * Choose, which PlanInvitationUse to update.
     */
    where: PlanInvitationUseWhereUniqueInput
  }

  /**
   * PlanInvitationUse updateMany
   */
  export type PlanInvitationUseUpdateManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * The data used to update PlanInvitationUses.
     */
    data: XOR<PlanInvitationUseUpdateManyMutationInput, PlanInvitationUseUncheckedUpdateManyInput>
    /**
     * Filter which PlanInvitationUses to update
     */
    where?: PlanInvitationUseWhereInput
    /**
     * Limit how many PlanInvitationUses to update.
     */
    limit?: number
  }

  /**
   * PlanInvitationUse updateManyAndReturn
   */
  export type PlanInvitationUseUpdateManyAndReturnArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the PlanInvitationUse
     */
    select?: PlanInvitationUseSelectUpdateManyAndReturn<ExtArgs> | null
    /**
     * Omit specific fields from the PlanInvitationUse
     */
    omit?: PlanInvitationUseOmit<ExtArgs> | null
    /**
     * The data used to update PlanInvitationUses.
     */
    data: XOR<PlanInvitationUseUpdateManyMutationInput, PlanInvitationUseUncheckedUpdateManyInput>
    /**
     * Filter which PlanInvitationUses to update
     */
    where?: PlanInvitationUseWhereInput
    /**
     * Limit how many PlanInvitationUses to update.
     */
    limit?: number
  }

  /**
   * PlanInvitationUse upsert
   */
  export type PlanInvitationUseUpsertArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the PlanInvitationUse
     */
    select?: PlanInvitationUseSelect<ExtArgs> | null
    /**
     * Omit specific fields from the PlanInvitationUse
     */
    omit?: PlanInvitationUseOmit<ExtArgs> | null
    /**
     * The filter to search for the PlanInvitationUse to update in case it exists.
     */
    where: PlanInvitationUseWhereUniqueInput
    /**
     * In case the PlanInvitationUse found by the `where` argument doesn't exist, create a new PlanInvitationUse with this data.
     */
    create: XOR<PlanInvitationUseCreateInput, PlanInvitationUseUncheckedCreateInput>
    /**
     * In case the PlanInvitationUse was found with the provided `where` argument, update it with this data.
     */
    update: XOR<PlanInvitationUseUpdateInput, PlanInvitationUseUncheckedUpdateInput>
  }

  /**
   * PlanInvitationUse delete
   */
  export type PlanInvitationUseDeleteArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the PlanInvitationUse
     */
    select?: PlanInvitationUseSelect<ExtArgs> | null
    /**
     * Omit specific fields from the PlanInvitationUse
     */
    omit?: PlanInvitationUseOmit<ExtArgs> | null
    /**
     * Filter which PlanInvitationUse to delete.
     */
    where: PlanInvitationUseWhereUniqueInput
  }

  /**
   * PlanInvitationUse deleteMany
   */
  export type PlanInvitationUseDeleteManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Filter which PlanInvitationUses to delete
     */
    where?: PlanInvitationUseWhereInput
    /**
     * Limit how many PlanInvitationUses to delete.
     */
    limit?: number
  }

  /**
   * PlanInvitationUse without action
   */
  export type PlanInvitationUseDefaultArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the PlanInvitationUse
     */
    select?: PlanInvitationUseSelect<ExtArgs> | null
    /**
     * Omit specific fields from the PlanInvitationUse
     */
    omit?: PlanInvitationUseOmit<ExtArgs> | null
  }


  /**
   * Model PlanRequest
   */

  export type AggregatePlanRequest = {
    _count: PlanRequestCountAggregateOutputType | null
    _avg: PlanRequestAvgAggregateOutputType | null
    _sum: PlanRequestSumAggregateOutputType | null
    _min: PlanRequestMinAggregateOutputType | null
    _max: PlanRequestMaxAggregateOutputType | null
  }

  export type PlanRequestAvgAggregateOutputType = {
    priceCents: number | null
  }

  export type PlanRequestSumAggregateOutputType = {
    priceCents: number | null
  }

  export type PlanRequestMinAggregateOutputType = {
    id: string | null
    userId: string | null
    plan: $Enums.PlanCode | null
    priceCents: number | null
    source: $Enums.PlanRequestSource | null
    createdAt: Date | null
    closedAt: Date | null
  }

  export type PlanRequestMaxAggregateOutputType = {
    id: string | null
    userId: string | null
    plan: $Enums.PlanCode | null
    priceCents: number | null
    source: $Enums.PlanRequestSource | null
    createdAt: Date | null
    closedAt: Date | null
  }

  export type PlanRequestCountAggregateOutputType = {
    id: number
    userId: number
    plan: number
    priceCents: number
    source: number
    createdAt: number
    closedAt: number
    _all: number
  }


  export type PlanRequestAvgAggregateInputType = {
    priceCents?: true
  }

  export type PlanRequestSumAggregateInputType = {
    priceCents?: true
  }

  export type PlanRequestMinAggregateInputType = {
    id?: true
    userId?: true
    plan?: true
    priceCents?: true
    source?: true
    createdAt?: true
    closedAt?: true
  }

  export type PlanRequestMaxAggregateInputType = {
    id?: true
    userId?: true
    plan?: true
    priceCents?: true
    source?: true
    createdAt?: true
    closedAt?: true
  }

  export type PlanRequestCountAggregateInputType = {
    id?: true
    userId?: true
    plan?: true
    priceCents?: true
    source?: true
    createdAt?: true
    closedAt?: true
    _all?: true
  }

  export type PlanRequestAggregateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Filter which PlanRequest to aggregate.
     */
    where?: PlanRequestWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of PlanRequests to fetch.
     */
    orderBy?: PlanRequestOrderByWithRelationInput | PlanRequestOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the start position
     */
    cursor?: PlanRequestWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` PlanRequests from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` PlanRequests.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Count returned PlanRequests
    **/
    _count?: true | PlanRequestCountAggregateInputType
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Select which fields to average
    **/
    _avg?: PlanRequestAvgAggregateInputType
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Select which fields to sum
    **/
    _sum?: PlanRequestSumAggregateInputType
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Select which fields to find the minimum value
    **/
    _min?: PlanRequestMinAggregateInputType
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Select which fields to find the maximum value
    **/
    _max?: PlanRequestMaxAggregateInputType
  }

  export type GetPlanRequestAggregateType<T extends PlanRequestAggregateArgs> = {
        [P in keyof T & keyof AggregatePlanRequest]: P extends '_count' | 'count'
      ? T[P] extends true
        ? number
        : GetScalarType<T[P], AggregatePlanRequest[P]>
      : GetScalarType<T[P], AggregatePlanRequest[P]>
  }




  export type PlanRequestGroupByArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    where?: PlanRequestWhereInput
    orderBy?: PlanRequestOrderByWithAggregationInput | PlanRequestOrderByWithAggregationInput[]
    by: PlanRequestScalarFieldEnum[] | PlanRequestScalarFieldEnum
    having?: PlanRequestScalarWhereWithAggregatesInput
    take?: number
    skip?: number
    _count?: PlanRequestCountAggregateInputType | true
    _avg?: PlanRequestAvgAggregateInputType
    _sum?: PlanRequestSumAggregateInputType
    _min?: PlanRequestMinAggregateInputType
    _max?: PlanRequestMaxAggregateInputType
  }

  export type PlanRequestGroupByOutputType = {
    id: string
    userId: string
    plan: $Enums.PlanCode
    priceCents: number
    source: $Enums.PlanRequestSource
    createdAt: Date
    closedAt: Date | null
    _count: PlanRequestCountAggregateOutputType | null
    _avg: PlanRequestAvgAggregateOutputType | null
    _sum: PlanRequestSumAggregateOutputType | null
    _min: PlanRequestMinAggregateOutputType | null
    _max: PlanRequestMaxAggregateOutputType | null
  }

  type GetPlanRequestGroupByPayload<T extends PlanRequestGroupByArgs> = Prisma.PrismaPromise<
    Array<
      PickEnumerable<PlanRequestGroupByOutputType, T['by']> &
        {
          [P in ((keyof T) & (keyof PlanRequestGroupByOutputType))]: P extends '_count'
            ? T[P] extends boolean
              ? number
              : GetScalarType<T[P], PlanRequestGroupByOutputType[P]>
            : GetScalarType<T[P], PlanRequestGroupByOutputType[P]>
        }
      >
    >


  export type PlanRequestSelect<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetSelect<{
    id?: boolean
    userId?: boolean
    plan?: boolean
    priceCents?: boolean
    source?: boolean
    createdAt?: boolean
    closedAt?: boolean
  }, ExtArgs["result"]["planRequest"]>

  export type PlanRequestSelectCreateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetSelect<{
    id?: boolean
    userId?: boolean
    plan?: boolean
    priceCents?: boolean
    source?: boolean
    createdAt?: boolean
    closedAt?: boolean
  }, ExtArgs["result"]["planRequest"]>

  export type PlanRequestSelectUpdateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetSelect<{
    id?: boolean
    userId?: boolean
    plan?: boolean
    priceCents?: boolean
    source?: boolean
    createdAt?: boolean
    closedAt?: boolean
  }, ExtArgs["result"]["planRequest"]>

  export type PlanRequestSelectScalar = {
    id?: boolean
    userId?: boolean
    plan?: boolean
    priceCents?: boolean
    source?: boolean
    createdAt?: boolean
    closedAt?: boolean
  }

  export type PlanRequestOmit<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetOmit<"id" | "userId" | "plan" | "priceCents" | "source" | "createdAt" | "closedAt", ExtArgs["result"]["planRequest"]>

  export type $PlanRequestPayload<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    name: "PlanRequest"
    objects: {}
    scalars: $Extensions.GetPayloadResult<{
      id: string
      userId: string
      plan: $Enums.PlanCode
      /**
       * A month in euro cents, as shown when the person asked: with VAT for a plan
       * of a person, without it for one of a company.
       */
      priceCents: number
      source: $Enums.PlanRequestSource
      createdAt: Date
      /**
       * When the account, or its company, got a plan by any way: the admin has
       * nothing left to do. Empty again when the person asks once more.
       */
      closedAt: Date | null
    }, ExtArgs["result"]["planRequest"]>
    composites: {}
  }

  type PlanRequestGetPayload<S extends boolean | null | undefined | PlanRequestDefaultArgs> = $Result.GetResult<Prisma.$PlanRequestPayload, S>

  type PlanRequestCountArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> =
    Omit<PlanRequestFindManyArgs, 'select' | 'include' | 'distinct' | 'omit'> & {
      select?: PlanRequestCountAggregateInputType | true
    }

  export interface PlanRequestDelegate<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs, GlobalOmitOptions = {}> {
    [K: symbol]: { types: Prisma.TypeMap<ExtArgs>['model']['PlanRequest'], meta: { name: 'PlanRequest' } }
    /**
     * Find zero or one PlanRequest that matches the filter.
     * @param {PlanRequestFindUniqueArgs} args - Arguments to find a PlanRequest
     * @example
     * // Get one PlanRequest
     * const planRequest = await prisma.planRequest.findUnique({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findUnique<T extends PlanRequestFindUniqueArgs>(args: SelectSubset<T, PlanRequestFindUniqueArgs<ExtArgs>>): Prisma__PlanRequestClient<$Result.GetResult<Prisma.$PlanRequestPayload<ExtArgs>, T, "findUnique", GlobalOmitOptions> | null, null, ExtArgs, GlobalOmitOptions>

    /**
     * Find one PlanRequest that matches the filter or throw an error with `error.code='P2025'`
     * if no matches were found.
     * @param {PlanRequestFindUniqueOrThrowArgs} args - Arguments to find a PlanRequest
     * @example
     * // Get one PlanRequest
     * const planRequest = await prisma.planRequest.findUniqueOrThrow({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findUniqueOrThrow<T extends PlanRequestFindUniqueOrThrowArgs>(args: SelectSubset<T, PlanRequestFindUniqueOrThrowArgs<ExtArgs>>): Prisma__PlanRequestClient<$Result.GetResult<Prisma.$PlanRequestPayload<ExtArgs>, T, "findUniqueOrThrow", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Find the first PlanRequest that matches the filter.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {PlanRequestFindFirstArgs} args - Arguments to find a PlanRequest
     * @example
     * // Get one PlanRequest
     * const planRequest = await prisma.planRequest.findFirst({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findFirst<T extends PlanRequestFindFirstArgs>(args?: SelectSubset<T, PlanRequestFindFirstArgs<ExtArgs>>): Prisma__PlanRequestClient<$Result.GetResult<Prisma.$PlanRequestPayload<ExtArgs>, T, "findFirst", GlobalOmitOptions> | null, null, ExtArgs, GlobalOmitOptions>

    /**
     * Find the first PlanRequest that matches the filter or
     * throw `PrismaKnownClientError` with `P2025` code if no matches were found.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {PlanRequestFindFirstOrThrowArgs} args - Arguments to find a PlanRequest
     * @example
     * // Get one PlanRequest
     * const planRequest = await prisma.planRequest.findFirstOrThrow({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findFirstOrThrow<T extends PlanRequestFindFirstOrThrowArgs>(args?: SelectSubset<T, PlanRequestFindFirstOrThrowArgs<ExtArgs>>): Prisma__PlanRequestClient<$Result.GetResult<Prisma.$PlanRequestPayload<ExtArgs>, T, "findFirstOrThrow", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Find zero or more PlanRequests that matches the filter.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {PlanRequestFindManyArgs} args - Arguments to filter and select certain fields only.
     * @example
     * // Get all PlanRequests
     * const planRequests = await prisma.planRequest.findMany()
     * 
     * // Get first 10 PlanRequests
     * const planRequests = await prisma.planRequest.findMany({ take: 10 })
     * 
     * // Only select the `id`
     * const planRequestWithIdOnly = await prisma.planRequest.findMany({ select: { id: true } })
     * 
     */
    findMany<T extends PlanRequestFindManyArgs>(args?: SelectSubset<T, PlanRequestFindManyArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$PlanRequestPayload<ExtArgs>, T, "findMany", GlobalOmitOptions>>

    /**
     * Create a PlanRequest.
     * @param {PlanRequestCreateArgs} args - Arguments to create a PlanRequest.
     * @example
     * // Create one PlanRequest
     * const PlanRequest = await prisma.planRequest.create({
     *   data: {
     *     // ... data to create a PlanRequest
     *   }
     * })
     * 
     */
    create<T extends PlanRequestCreateArgs>(args: SelectSubset<T, PlanRequestCreateArgs<ExtArgs>>): Prisma__PlanRequestClient<$Result.GetResult<Prisma.$PlanRequestPayload<ExtArgs>, T, "create", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Create many PlanRequests.
     * @param {PlanRequestCreateManyArgs} args - Arguments to create many PlanRequests.
     * @example
     * // Create many PlanRequests
     * const planRequest = await prisma.planRequest.createMany({
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     *     
     */
    createMany<T extends PlanRequestCreateManyArgs>(args?: SelectSubset<T, PlanRequestCreateManyArgs<ExtArgs>>): Prisma.PrismaPromise<BatchPayload>

    /**
     * Create many PlanRequests and returns the data saved in the database.
     * @param {PlanRequestCreateManyAndReturnArgs} args - Arguments to create many PlanRequests.
     * @example
     * // Create many PlanRequests
     * const planRequest = await prisma.planRequest.createManyAndReturn({
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * 
     * // Create many PlanRequests and only return the `id`
     * const planRequestWithIdOnly = await prisma.planRequest.createManyAndReturn({
     *   select: { id: true },
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * 
     */
    createManyAndReturn<T extends PlanRequestCreateManyAndReturnArgs>(args?: SelectSubset<T, PlanRequestCreateManyAndReturnArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$PlanRequestPayload<ExtArgs>, T, "createManyAndReturn", GlobalOmitOptions>>

    /**
     * Delete a PlanRequest.
     * @param {PlanRequestDeleteArgs} args - Arguments to delete one PlanRequest.
     * @example
     * // Delete one PlanRequest
     * const PlanRequest = await prisma.planRequest.delete({
     *   where: {
     *     // ... filter to delete one PlanRequest
     *   }
     * })
     * 
     */
    delete<T extends PlanRequestDeleteArgs>(args: SelectSubset<T, PlanRequestDeleteArgs<ExtArgs>>): Prisma__PlanRequestClient<$Result.GetResult<Prisma.$PlanRequestPayload<ExtArgs>, T, "delete", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Update one PlanRequest.
     * @param {PlanRequestUpdateArgs} args - Arguments to update one PlanRequest.
     * @example
     * // Update one PlanRequest
     * const planRequest = await prisma.planRequest.update({
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: {
     *     // ... provide data here
     *   }
     * })
     * 
     */
    update<T extends PlanRequestUpdateArgs>(args: SelectSubset<T, PlanRequestUpdateArgs<ExtArgs>>): Prisma__PlanRequestClient<$Result.GetResult<Prisma.$PlanRequestPayload<ExtArgs>, T, "update", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Delete zero or more PlanRequests.
     * @param {PlanRequestDeleteManyArgs} args - Arguments to filter PlanRequests to delete.
     * @example
     * // Delete a few PlanRequests
     * const { count } = await prisma.planRequest.deleteMany({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     * 
     */
    deleteMany<T extends PlanRequestDeleteManyArgs>(args?: SelectSubset<T, PlanRequestDeleteManyArgs<ExtArgs>>): Prisma.PrismaPromise<BatchPayload>

    /**
     * Update zero or more PlanRequests.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {PlanRequestUpdateManyArgs} args - Arguments to update one or more rows.
     * @example
     * // Update many PlanRequests
     * const planRequest = await prisma.planRequest.updateMany({
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: {
     *     // ... provide data here
     *   }
     * })
     * 
     */
    updateMany<T extends PlanRequestUpdateManyArgs>(args: SelectSubset<T, PlanRequestUpdateManyArgs<ExtArgs>>): Prisma.PrismaPromise<BatchPayload>

    /**
     * Update zero or more PlanRequests and returns the data updated in the database.
     * @param {PlanRequestUpdateManyAndReturnArgs} args - Arguments to update many PlanRequests.
     * @example
     * // Update many PlanRequests
     * const planRequest = await prisma.planRequest.updateManyAndReturn({
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * 
     * // Update zero or more PlanRequests and only return the `id`
     * const planRequestWithIdOnly = await prisma.planRequest.updateManyAndReturn({
     *   select: { id: true },
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * 
     */
    updateManyAndReturn<T extends PlanRequestUpdateManyAndReturnArgs>(args: SelectSubset<T, PlanRequestUpdateManyAndReturnArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$PlanRequestPayload<ExtArgs>, T, "updateManyAndReturn", GlobalOmitOptions>>

    /**
     * Create or update one PlanRequest.
     * @param {PlanRequestUpsertArgs} args - Arguments to update or create a PlanRequest.
     * @example
     * // Update or create a PlanRequest
     * const planRequest = await prisma.planRequest.upsert({
     *   create: {
     *     // ... data to create a PlanRequest
     *   },
     *   update: {
     *     // ... in case it already exists, update
     *   },
     *   where: {
     *     // ... the filter for the PlanRequest we want to update
     *   }
     * })
     */
    upsert<T extends PlanRequestUpsertArgs>(args: SelectSubset<T, PlanRequestUpsertArgs<ExtArgs>>): Prisma__PlanRequestClient<$Result.GetResult<Prisma.$PlanRequestPayload<ExtArgs>, T, "upsert", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>


    /**
     * Count the number of PlanRequests.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {PlanRequestCountArgs} args - Arguments to filter PlanRequests to count.
     * @example
     * // Count the number of PlanRequests
     * const count = await prisma.planRequest.count({
     *   where: {
     *     // ... the filter for the PlanRequests we want to count
     *   }
     * })
    **/
    count<T extends PlanRequestCountArgs>(
      args?: Subset<T, PlanRequestCountArgs>,
    ): Prisma.PrismaPromise<
      T extends $Utils.Record<'select', any>
        ? T['select'] extends true
          ? number
          : GetScalarType<T['select'], PlanRequestCountAggregateOutputType>
        : number
    >

    /**
     * Allows you to perform aggregations operations on a PlanRequest.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {PlanRequestAggregateArgs} args - Select which aggregations you would like to apply and on what fields.
     * @example
     * // Ordered by age ascending
     * // Where email contains prisma.io
     * // Limited to the 10 users
     * const aggregations = await prisma.user.aggregate({
     *   _avg: {
     *     age: true,
     *   },
     *   where: {
     *     email: {
     *       contains: "prisma.io",
     *     },
     *   },
     *   orderBy: {
     *     age: "asc",
     *   },
     *   take: 10,
     * })
    **/
    aggregate<T extends PlanRequestAggregateArgs>(args: Subset<T, PlanRequestAggregateArgs>): Prisma.PrismaPromise<GetPlanRequestAggregateType<T>>

    /**
     * Group by PlanRequest.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {PlanRequestGroupByArgs} args - Group by arguments.
     * @example
     * // Group by city, order by createdAt, get count
     * const result = await prisma.user.groupBy({
     *   by: ['city', 'createdAt'],
     *   orderBy: {
     *     createdAt: true
     *   },
     *   _count: {
     *     _all: true
     *   },
     * })
     * 
    **/
    groupBy<
      T extends PlanRequestGroupByArgs,
      HasSelectOrTake extends Or<
        Extends<'skip', Keys<T>>,
        Extends<'take', Keys<T>>
      >,
      OrderByArg extends True extends HasSelectOrTake
        ? { orderBy: PlanRequestGroupByArgs['orderBy'] }
        : { orderBy?: PlanRequestGroupByArgs['orderBy'] },
      OrderFields extends ExcludeUnderscoreKeys<Keys<MaybeTupleToUnion<T['orderBy']>>>,
      ByFields extends MaybeTupleToUnion<T['by']>,
      ByValid extends Has<ByFields, OrderFields>,
      HavingFields extends GetHavingFields<T['having']>,
      HavingValid extends Has<ByFields, HavingFields>,
      ByEmpty extends T['by'] extends never[] ? True : False,
      InputErrors extends ByEmpty extends True
      ? `Error: "by" must not be empty.`
      : HavingValid extends False
      ? {
          [P in HavingFields]: P extends ByFields
            ? never
            : P extends string
            ? `Error: Field "${P}" used in "having" needs to be provided in "by".`
            : [
                Error,
                'Field ',
                P,
                ` in "having" needs to be provided in "by"`,
              ]
        }[HavingFields]
      : 'take' extends Keys<T>
      ? 'orderBy' extends Keys<T>
        ? ByValid extends True
          ? {}
          : {
              [P in OrderFields]: P extends ByFields
                ? never
                : `Error: Field "${P}" in "orderBy" needs to be provided in "by"`
            }[OrderFields]
        : 'Error: If you provide "take", you also need to provide "orderBy"'
      : 'skip' extends Keys<T>
      ? 'orderBy' extends Keys<T>
        ? ByValid extends True
          ? {}
          : {
              [P in OrderFields]: P extends ByFields
                ? never
                : `Error: Field "${P}" in "orderBy" needs to be provided in "by"`
            }[OrderFields]
        : 'Error: If you provide "skip", you also need to provide "orderBy"'
      : ByValid extends True
      ? {}
      : {
          [P in OrderFields]: P extends ByFields
            ? never
            : `Error: Field "${P}" in "orderBy" needs to be provided in "by"`
        }[OrderFields]
    >(args: SubsetIntersection<T, PlanRequestGroupByArgs, OrderByArg> & InputErrors): {} extends InputErrors ? GetPlanRequestGroupByPayload<T> : Prisma.PrismaPromise<InputErrors>
  /**
   * Fields of the PlanRequest model
   */
  readonly fields: PlanRequestFieldRefs;
  }

  /**
   * The delegate class that acts as a "Promise-like" for PlanRequest.
   * Why is this prefixed with `Prisma__`?
   * Because we want to prevent naming conflicts as mentioned in
   * https://github.com/prisma/prisma-client-js/issues/707
   */
  export interface Prisma__PlanRequestClient<T, Null = never, ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs, GlobalOmitOptions = {}> extends Prisma.PrismaPromise<T> {
    readonly [Symbol.toStringTag]: "PrismaPromise"
    /**
     * Attaches callbacks for the resolution and/or rejection of the Promise.
     * @param onfulfilled The callback to execute when the Promise is resolved.
     * @param onrejected The callback to execute when the Promise is rejected.
     * @returns A Promise for the completion of which ever callback is executed.
     */
    then<TResult1 = T, TResult2 = never>(onfulfilled?: ((value: T) => TResult1 | PromiseLike<TResult1>) | undefined | null, onrejected?: ((reason: any) => TResult2 | PromiseLike<TResult2>) | undefined | null): $Utils.JsPromise<TResult1 | TResult2>
    /**
     * Attaches a callback for only the rejection of the Promise.
     * @param onrejected The callback to execute when the Promise is rejected.
     * @returns A Promise for the completion of the callback.
     */
    catch<TResult = never>(onrejected?: ((reason: any) => TResult | PromiseLike<TResult>) | undefined | null): $Utils.JsPromise<T | TResult>
    /**
     * Attaches a callback that is invoked when the Promise is settled (fulfilled or rejected). The
     * resolved value cannot be modified from the callback.
     * @param onfinally The callback to execute when the Promise is settled (fulfilled or rejected).
     * @returns A Promise for the completion of the callback.
     */
    finally(onfinally?: (() => void) | undefined | null): $Utils.JsPromise<T>
  }




  /**
   * Fields of the PlanRequest model
   */
  interface PlanRequestFieldRefs {
    readonly id: FieldRef<"PlanRequest", 'String'>
    readonly userId: FieldRef<"PlanRequest", 'String'>
    readonly plan: FieldRef<"PlanRequest", 'PlanCode'>
    readonly priceCents: FieldRef<"PlanRequest", 'Int'>
    readonly source: FieldRef<"PlanRequest", 'PlanRequestSource'>
    readonly createdAt: FieldRef<"PlanRequest", 'DateTime'>
    readonly closedAt: FieldRef<"PlanRequest", 'DateTime'>
  }
    

  // Custom InputTypes
  /**
   * PlanRequest findUnique
   */
  export type PlanRequestFindUniqueArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the PlanRequest
     */
    select?: PlanRequestSelect<ExtArgs> | null
    /**
     * Omit specific fields from the PlanRequest
     */
    omit?: PlanRequestOmit<ExtArgs> | null
    /**
     * Filter, which PlanRequest to fetch.
     */
    where: PlanRequestWhereUniqueInput
  }

  /**
   * PlanRequest findUniqueOrThrow
   */
  export type PlanRequestFindUniqueOrThrowArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the PlanRequest
     */
    select?: PlanRequestSelect<ExtArgs> | null
    /**
     * Omit specific fields from the PlanRequest
     */
    omit?: PlanRequestOmit<ExtArgs> | null
    /**
     * Filter, which PlanRequest to fetch.
     */
    where: PlanRequestWhereUniqueInput
  }

  /**
   * PlanRequest findFirst
   */
  export type PlanRequestFindFirstArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the PlanRequest
     */
    select?: PlanRequestSelect<ExtArgs> | null
    /**
     * Omit specific fields from the PlanRequest
     */
    omit?: PlanRequestOmit<ExtArgs> | null
    /**
     * Filter, which PlanRequest to fetch.
     */
    where?: PlanRequestWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of PlanRequests to fetch.
     */
    orderBy?: PlanRequestOrderByWithRelationInput | PlanRequestOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for searching for PlanRequests.
     */
    cursor?: PlanRequestWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` PlanRequests from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` PlanRequests.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/distinct Distinct Docs}
     * 
     * Filter by unique combinations of PlanRequests.
     */
    distinct?: PlanRequestScalarFieldEnum | PlanRequestScalarFieldEnum[]
  }

  /**
   * PlanRequest findFirstOrThrow
   */
  export type PlanRequestFindFirstOrThrowArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the PlanRequest
     */
    select?: PlanRequestSelect<ExtArgs> | null
    /**
     * Omit specific fields from the PlanRequest
     */
    omit?: PlanRequestOmit<ExtArgs> | null
    /**
     * Filter, which PlanRequest to fetch.
     */
    where?: PlanRequestWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of PlanRequests to fetch.
     */
    orderBy?: PlanRequestOrderByWithRelationInput | PlanRequestOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for searching for PlanRequests.
     */
    cursor?: PlanRequestWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` PlanRequests from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` PlanRequests.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/distinct Distinct Docs}
     * 
     * Filter by unique combinations of PlanRequests.
     */
    distinct?: PlanRequestScalarFieldEnum | PlanRequestScalarFieldEnum[]
  }

  /**
   * PlanRequest findMany
   */
  export type PlanRequestFindManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the PlanRequest
     */
    select?: PlanRequestSelect<ExtArgs> | null
    /**
     * Omit specific fields from the PlanRequest
     */
    omit?: PlanRequestOmit<ExtArgs> | null
    /**
     * Filter, which PlanRequests to fetch.
     */
    where?: PlanRequestWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of PlanRequests to fetch.
     */
    orderBy?: PlanRequestOrderByWithRelationInput | PlanRequestOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for listing PlanRequests.
     */
    cursor?: PlanRequestWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` PlanRequests from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` PlanRequests.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/distinct Distinct Docs}
     * 
     * Filter by unique combinations of PlanRequests.
     */
    distinct?: PlanRequestScalarFieldEnum | PlanRequestScalarFieldEnum[]
  }

  /**
   * PlanRequest create
   */
  export type PlanRequestCreateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the PlanRequest
     */
    select?: PlanRequestSelect<ExtArgs> | null
    /**
     * Omit specific fields from the PlanRequest
     */
    omit?: PlanRequestOmit<ExtArgs> | null
    /**
     * The data needed to create a PlanRequest.
     */
    data: XOR<PlanRequestCreateInput, PlanRequestUncheckedCreateInput>
  }

  /**
   * PlanRequest createMany
   */
  export type PlanRequestCreateManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * The data used to create many PlanRequests.
     */
    data: PlanRequestCreateManyInput | PlanRequestCreateManyInput[]
    skipDuplicates?: boolean
  }

  /**
   * PlanRequest createManyAndReturn
   */
  export type PlanRequestCreateManyAndReturnArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the PlanRequest
     */
    select?: PlanRequestSelectCreateManyAndReturn<ExtArgs> | null
    /**
     * Omit specific fields from the PlanRequest
     */
    omit?: PlanRequestOmit<ExtArgs> | null
    /**
     * The data used to create many PlanRequests.
     */
    data: PlanRequestCreateManyInput | PlanRequestCreateManyInput[]
    skipDuplicates?: boolean
  }

  /**
   * PlanRequest update
   */
  export type PlanRequestUpdateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the PlanRequest
     */
    select?: PlanRequestSelect<ExtArgs> | null
    /**
     * Omit specific fields from the PlanRequest
     */
    omit?: PlanRequestOmit<ExtArgs> | null
    /**
     * The data needed to update a PlanRequest.
     */
    data: XOR<PlanRequestUpdateInput, PlanRequestUncheckedUpdateInput>
    /**
     * Choose, which PlanRequest to update.
     */
    where: PlanRequestWhereUniqueInput
  }

  /**
   * PlanRequest updateMany
   */
  export type PlanRequestUpdateManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * The data used to update PlanRequests.
     */
    data: XOR<PlanRequestUpdateManyMutationInput, PlanRequestUncheckedUpdateManyInput>
    /**
     * Filter which PlanRequests to update
     */
    where?: PlanRequestWhereInput
    /**
     * Limit how many PlanRequests to update.
     */
    limit?: number
  }

  /**
   * PlanRequest updateManyAndReturn
   */
  export type PlanRequestUpdateManyAndReturnArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the PlanRequest
     */
    select?: PlanRequestSelectUpdateManyAndReturn<ExtArgs> | null
    /**
     * Omit specific fields from the PlanRequest
     */
    omit?: PlanRequestOmit<ExtArgs> | null
    /**
     * The data used to update PlanRequests.
     */
    data: XOR<PlanRequestUpdateManyMutationInput, PlanRequestUncheckedUpdateManyInput>
    /**
     * Filter which PlanRequests to update
     */
    where?: PlanRequestWhereInput
    /**
     * Limit how many PlanRequests to update.
     */
    limit?: number
  }

  /**
   * PlanRequest upsert
   */
  export type PlanRequestUpsertArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the PlanRequest
     */
    select?: PlanRequestSelect<ExtArgs> | null
    /**
     * Omit specific fields from the PlanRequest
     */
    omit?: PlanRequestOmit<ExtArgs> | null
    /**
     * The filter to search for the PlanRequest to update in case it exists.
     */
    where: PlanRequestWhereUniqueInput
    /**
     * In case the PlanRequest found by the `where` argument doesn't exist, create a new PlanRequest with this data.
     */
    create: XOR<PlanRequestCreateInput, PlanRequestUncheckedCreateInput>
    /**
     * In case the PlanRequest was found with the provided `where` argument, update it with this data.
     */
    update: XOR<PlanRequestUpdateInput, PlanRequestUncheckedUpdateInput>
  }

  /**
   * PlanRequest delete
   */
  export type PlanRequestDeleteArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the PlanRequest
     */
    select?: PlanRequestSelect<ExtArgs> | null
    /**
     * Omit specific fields from the PlanRequest
     */
    omit?: PlanRequestOmit<ExtArgs> | null
    /**
     * Filter which PlanRequest to delete.
     */
    where: PlanRequestWhereUniqueInput
  }

  /**
   * PlanRequest deleteMany
   */
  export type PlanRequestDeleteManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Filter which PlanRequests to delete
     */
    where?: PlanRequestWhereInput
    /**
     * Limit how many PlanRequests to delete.
     */
    limit?: number
  }

  /**
   * PlanRequest without action
   */
  export type PlanRequestDefaultArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the PlanRequest
     */
    select?: PlanRequestSelect<ExtArgs> | null
    /**
     * Omit specific fields from the PlanRequest
     */
    omit?: PlanRequestOmit<ExtArgs> | null
  }


  /**
   * Model BusinessRequest
   */

  export type AggregateBusinessRequest = {
    _count: BusinessRequestCountAggregateOutputType | null
    _avg: BusinessRequestAvgAggregateOutputType | null
    _sum: BusinessRequestSumAggregateOutputType | null
    _min: BusinessRequestMinAggregateOutputType | null
    _max: BusinessRequestMaxAggregateOutputType | null
  }

  export type BusinessRequestAvgAggregateOutputType = {
    priceCents: number | null
  }

  export type BusinessRequestSumAggregateOutputType = {
    priceCents: number | null
  }

  export type BusinessRequestMinAggregateOutputType = {
    id: string | null
    name: string | null
    email: string | null
    company: string | null
    website: string | null
    position: string | null
    plan: $Enums.PlanCode | null
    priceCents: number | null
    comment: string | null
    language: string | null
    createdAt: Date | null
    answeredAt: Date | null
  }

  export type BusinessRequestMaxAggregateOutputType = {
    id: string | null
    name: string | null
    email: string | null
    company: string | null
    website: string | null
    position: string | null
    plan: $Enums.PlanCode | null
    priceCents: number | null
    comment: string | null
    language: string | null
    createdAt: Date | null
    answeredAt: Date | null
  }

  export type BusinessRequestCountAggregateOutputType = {
    id: number
    name: number
    email: number
    company: number
    website: number
    position: number
    plan: number
    priceCents: number
    tasks: number
    comment: number
    language: number
    createdAt: number
    answeredAt: number
    _all: number
  }


  export type BusinessRequestAvgAggregateInputType = {
    priceCents?: true
  }

  export type BusinessRequestSumAggregateInputType = {
    priceCents?: true
  }

  export type BusinessRequestMinAggregateInputType = {
    id?: true
    name?: true
    email?: true
    company?: true
    website?: true
    position?: true
    plan?: true
    priceCents?: true
    comment?: true
    language?: true
    createdAt?: true
    answeredAt?: true
  }

  export type BusinessRequestMaxAggregateInputType = {
    id?: true
    name?: true
    email?: true
    company?: true
    website?: true
    position?: true
    plan?: true
    priceCents?: true
    comment?: true
    language?: true
    createdAt?: true
    answeredAt?: true
  }

  export type BusinessRequestCountAggregateInputType = {
    id?: true
    name?: true
    email?: true
    company?: true
    website?: true
    position?: true
    plan?: true
    priceCents?: true
    tasks?: true
    comment?: true
    language?: true
    createdAt?: true
    answeredAt?: true
    _all?: true
  }

  export type BusinessRequestAggregateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Filter which BusinessRequest to aggregate.
     */
    where?: BusinessRequestWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of BusinessRequests to fetch.
     */
    orderBy?: BusinessRequestOrderByWithRelationInput | BusinessRequestOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the start position
     */
    cursor?: BusinessRequestWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` BusinessRequests from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` BusinessRequests.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Count returned BusinessRequests
    **/
    _count?: true | BusinessRequestCountAggregateInputType
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Select which fields to average
    **/
    _avg?: BusinessRequestAvgAggregateInputType
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Select which fields to sum
    **/
    _sum?: BusinessRequestSumAggregateInputType
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Select which fields to find the minimum value
    **/
    _min?: BusinessRequestMinAggregateInputType
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Select which fields to find the maximum value
    **/
    _max?: BusinessRequestMaxAggregateInputType
  }

  export type GetBusinessRequestAggregateType<T extends BusinessRequestAggregateArgs> = {
        [P in keyof T & keyof AggregateBusinessRequest]: P extends '_count' | 'count'
      ? T[P] extends true
        ? number
        : GetScalarType<T[P], AggregateBusinessRequest[P]>
      : GetScalarType<T[P], AggregateBusinessRequest[P]>
  }




  export type BusinessRequestGroupByArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    where?: BusinessRequestWhereInput
    orderBy?: BusinessRequestOrderByWithAggregationInput | BusinessRequestOrderByWithAggregationInput[]
    by: BusinessRequestScalarFieldEnum[] | BusinessRequestScalarFieldEnum
    having?: BusinessRequestScalarWhereWithAggregatesInput
    take?: number
    skip?: number
    _count?: BusinessRequestCountAggregateInputType | true
    _avg?: BusinessRequestAvgAggregateInputType
    _sum?: BusinessRequestSumAggregateInputType
    _min?: BusinessRequestMinAggregateInputType
    _max?: BusinessRequestMaxAggregateInputType
  }

  export type BusinessRequestGroupByOutputType = {
    id: string
    name: string
    email: string
    company: string
    website: string | null
    position: string | null
    plan: $Enums.PlanCode | null
    priceCents: number | null
    tasks: $Enums.BusinessTask[]
    comment: string | null
    language: string
    createdAt: Date
    answeredAt: Date | null
    _count: BusinessRequestCountAggregateOutputType | null
    _avg: BusinessRequestAvgAggregateOutputType | null
    _sum: BusinessRequestSumAggregateOutputType | null
    _min: BusinessRequestMinAggregateOutputType | null
    _max: BusinessRequestMaxAggregateOutputType | null
  }

  type GetBusinessRequestGroupByPayload<T extends BusinessRequestGroupByArgs> = Prisma.PrismaPromise<
    Array<
      PickEnumerable<BusinessRequestGroupByOutputType, T['by']> &
        {
          [P in ((keyof T) & (keyof BusinessRequestGroupByOutputType))]: P extends '_count'
            ? T[P] extends boolean
              ? number
              : GetScalarType<T[P], BusinessRequestGroupByOutputType[P]>
            : GetScalarType<T[P], BusinessRequestGroupByOutputType[P]>
        }
      >
    >


  export type BusinessRequestSelect<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetSelect<{
    id?: boolean
    name?: boolean
    email?: boolean
    company?: boolean
    website?: boolean
    position?: boolean
    plan?: boolean
    priceCents?: boolean
    tasks?: boolean
    comment?: boolean
    language?: boolean
    createdAt?: boolean
    answeredAt?: boolean
  }, ExtArgs["result"]["businessRequest"]>

  export type BusinessRequestSelectCreateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetSelect<{
    id?: boolean
    name?: boolean
    email?: boolean
    company?: boolean
    website?: boolean
    position?: boolean
    plan?: boolean
    priceCents?: boolean
    tasks?: boolean
    comment?: boolean
    language?: boolean
    createdAt?: boolean
    answeredAt?: boolean
  }, ExtArgs["result"]["businessRequest"]>

  export type BusinessRequestSelectUpdateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetSelect<{
    id?: boolean
    name?: boolean
    email?: boolean
    company?: boolean
    website?: boolean
    position?: boolean
    plan?: boolean
    priceCents?: boolean
    tasks?: boolean
    comment?: boolean
    language?: boolean
    createdAt?: boolean
    answeredAt?: boolean
  }, ExtArgs["result"]["businessRequest"]>

  export type BusinessRequestSelectScalar = {
    id?: boolean
    name?: boolean
    email?: boolean
    company?: boolean
    website?: boolean
    position?: boolean
    plan?: boolean
    priceCents?: boolean
    tasks?: boolean
    comment?: boolean
    language?: boolean
    createdAt?: boolean
    answeredAt?: boolean
  }

  export type BusinessRequestOmit<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetOmit<"id" | "name" | "email" | "company" | "website" | "position" | "plan" | "priceCents" | "tasks" | "comment" | "language" | "createdAt" | "answeredAt", ExtArgs["result"]["businessRequest"]>

  export type $BusinessRequestPayload<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    name: "BusinessRequest"
    objects: {}
    scalars: $Extensions.GetPayloadResult<{
      id: string
      name: string
      email: string
      company: string
      /**
       * The site of the company, as typed.
       */
      website: string | null
      /**
       * What the person does there.
       */
      position: string | null
      /**
       * Empty: more people than the largest plan takes.
       */
      plan: $Enums.PlanCode | null
      /**
       * A month in euro cents without VAT, as shown on that day.
       */
      priceCents: number | null
      tasks: $Enums.BusinessTask[]
      comment: string | null
      /**
       * Of the page it was sent from: the one to answer in.
       */
      language: string
      createdAt: Date
      /**
       * When the admin marked it as answered; empty while it waits.
       */
      answeredAt: Date | null
    }, ExtArgs["result"]["businessRequest"]>
    composites: {}
  }

  type BusinessRequestGetPayload<S extends boolean | null | undefined | BusinessRequestDefaultArgs> = $Result.GetResult<Prisma.$BusinessRequestPayload, S>

  type BusinessRequestCountArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> =
    Omit<BusinessRequestFindManyArgs, 'select' | 'include' | 'distinct' | 'omit'> & {
      select?: BusinessRequestCountAggregateInputType | true
    }

  export interface BusinessRequestDelegate<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs, GlobalOmitOptions = {}> {
    [K: symbol]: { types: Prisma.TypeMap<ExtArgs>['model']['BusinessRequest'], meta: { name: 'BusinessRequest' } }
    /**
     * Find zero or one BusinessRequest that matches the filter.
     * @param {BusinessRequestFindUniqueArgs} args - Arguments to find a BusinessRequest
     * @example
     * // Get one BusinessRequest
     * const businessRequest = await prisma.businessRequest.findUnique({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findUnique<T extends BusinessRequestFindUniqueArgs>(args: SelectSubset<T, BusinessRequestFindUniqueArgs<ExtArgs>>): Prisma__BusinessRequestClient<$Result.GetResult<Prisma.$BusinessRequestPayload<ExtArgs>, T, "findUnique", GlobalOmitOptions> | null, null, ExtArgs, GlobalOmitOptions>

    /**
     * Find one BusinessRequest that matches the filter or throw an error with `error.code='P2025'`
     * if no matches were found.
     * @param {BusinessRequestFindUniqueOrThrowArgs} args - Arguments to find a BusinessRequest
     * @example
     * // Get one BusinessRequest
     * const businessRequest = await prisma.businessRequest.findUniqueOrThrow({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findUniqueOrThrow<T extends BusinessRequestFindUniqueOrThrowArgs>(args: SelectSubset<T, BusinessRequestFindUniqueOrThrowArgs<ExtArgs>>): Prisma__BusinessRequestClient<$Result.GetResult<Prisma.$BusinessRequestPayload<ExtArgs>, T, "findUniqueOrThrow", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Find the first BusinessRequest that matches the filter.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {BusinessRequestFindFirstArgs} args - Arguments to find a BusinessRequest
     * @example
     * // Get one BusinessRequest
     * const businessRequest = await prisma.businessRequest.findFirst({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findFirst<T extends BusinessRequestFindFirstArgs>(args?: SelectSubset<T, BusinessRequestFindFirstArgs<ExtArgs>>): Prisma__BusinessRequestClient<$Result.GetResult<Prisma.$BusinessRequestPayload<ExtArgs>, T, "findFirst", GlobalOmitOptions> | null, null, ExtArgs, GlobalOmitOptions>

    /**
     * Find the first BusinessRequest that matches the filter or
     * throw `PrismaKnownClientError` with `P2025` code if no matches were found.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {BusinessRequestFindFirstOrThrowArgs} args - Arguments to find a BusinessRequest
     * @example
     * // Get one BusinessRequest
     * const businessRequest = await prisma.businessRequest.findFirstOrThrow({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findFirstOrThrow<T extends BusinessRequestFindFirstOrThrowArgs>(args?: SelectSubset<T, BusinessRequestFindFirstOrThrowArgs<ExtArgs>>): Prisma__BusinessRequestClient<$Result.GetResult<Prisma.$BusinessRequestPayload<ExtArgs>, T, "findFirstOrThrow", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Find zero or more BusinessRequests that matches the filter.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {BusinessRequestFindManyArgs} args - Arguments to filter and select certain fields only.
     * @example
     * // Get all BusinessRequests
     * const businessRequests = await prisma.businessRequest.findMany()
     * 
     * // Get first 10 BusinessRequests
     * const businessRequests = await prisma.businessRequest.findMany({ take: 10 })
     * 
     * // Only select the `id`
     * const businessRequestWithIdOnly = await prisma.businessRequest.findMany({ select: { id: true } })
     * 
     */
    findMany<T extends BusinessRequestFindManyArgs>(args?: SelectSubset<T, BusinessRequestFindManyArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$BusinessRequestPayload<ExtArgs>, T, "findMany", GlobalOmitOptions>>

    /**
     * Create a BusinessRequest.
     * @param {BusinessRequestCreateArgs} args - Arguments to create a BusinessRequest.
     * @example
     * // Create one BusinessRequest
     * const BusinessRequest = await prisma.businessRequest.create({
     *   data: {
     *     // ... data to create a BusinessRequest
     *   }
     * })
     * 
     */
    create<T extends BusinessRequestCreateArgs>(args: SelectSubset<T, BusinessRequestCreateArgs<ExtArgs>>): Prisma__BusinessRequestClient<$Result.GetResult<Prisma.$BusinessRequestPayload<ExtArgs>, T, "create", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Create many BusinessRequests.
     * @param {BusinessRequestCreateManyArgs} args - Arguments to create many BusinessRequests.
     * @example
     * // Create many BusinessRequests
     * const businessRequest = await prisma.businessRequest.createMany({
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     *     
     */
    createMany<T extends BusinessRequestCreateManyArgs>(args?: SelectSubset<T, BusinessRequestCreateManyArgs<ExtArgs>>): Prisma.PrismaPromise<BatchPayload>

    /**
     * Create many BusinessRequests and returns the data saved in the database.
     * @param {BusinessRequestCreateManyAndReturnArgs} args - Arguments to create many BusinessRequests.
     * @example
     * // Create many BusinessRequests
     * const businessRequest = await prisma.businessRequest.createManyAndReturn({
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * 
     * // Create many BusinessRequests and only return the `id`
     * const businessRequestWithIdOnly = await prisma.businessRequest.createManyAndReturn({
     *   select: { id: true },
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * 
     */
    createManyAndReturn<T extends BusinessRequestCreateManyAndReturnArgs>(args?: SelectSubset<T, BusinessRequestCreateManyAndReturnArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$BusinessRequestPayload<ExtArgs>, T, "createManyAndReturn", GlobalOmitOptions>>

    /**
     * Delete a BusinessRequest.
     * @param {BusinessRequestDeleteArgs} args - Arguments to delete one BusinessRequest.
     * @example
     * // Delete one BusinessRequest
     * const BusinessRequest = await prisma.businessRequest.delete({
     *   where: {
     *     // ... filter to delete one BusinessRequest
     *   }
     * })
     * 
     */
    delete<T extends BusinessRequestDeleteArgs>(args: SelectSubset<T, BusinessRequestDeleteArgs<ExtArgs>>): Prisma__BusinessRequestClient<$Result.GetResult<Prisma.$BusinessRequestPayload<ExtArgs>, T, "delete", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Update one BusinessRequest.
     * @param {BusinessRequestUpdateArgs} args - Arguments to update one BusinessRequest.
     * @example
     * // Update one BusinessRequest
     * const businessRequest = await prisma.businessRequest.update({
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: {
     *     // ... provide data here
     *   }
     * })
     * 
     */
    update<T extends BusinessRequestUpdateArgs>(args: SelectSubset<T, BusinessRequestUpdateArgs<ExtArgs>>): Prisma__BusinessRequestClient<$Result.GetResult<Prisma.$BusinessRequestPayload<ExtArgs>, T, "update", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Delete zero or more BusinessRequests.
     * @param {BusinessRequestDeleteManyArgs} args - Arguments to filter BusinessRequests to delete.
     * @example
     * // Delete a few BusinessRequests
     * const { count } = await prisma.businessRequest.deleteMany({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     * 
     */
    deleteMany<T extends BusinessRequestDeleteManyArgs>(args?: SelectSubset<T, BusinessRequestDeleteManyArgs<ExtArgs>>): Prisma.PrismaPromise<BatchPayload>

    /**
     * Update zero or more BusinessRequests.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {BusinessRequestUpdateManyArgs} args - Arguments to update one or more rows.
     * @example
     * // Update many BusinessRequests
     * const businessRequest = await prisma.businessRequest.updateMany({
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: {
     *     // ... provide data here
     *   }
     * })
     * 
     */
    updateMany<T extends BusinessRequestUpdateManyArgs>(args: SelectSubset<T, BusinessRequestUpdateManyArgs<ExtArgs>>): Prisma.PrismaPromise<BatchPayload>

    /**
     * Update zero or more BusinessRequests and returns the data updated in the database.
     * @param {BusinessRequestUpdateManyAndReturnArgs} args - Arguments to update many BusinessRequests.
     * @example
     * // Update many BusinessRequests
     * const businessRequest = await prisma.businessRequest.updateManyAndReturn({
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * 
     * // Update zero or more BusinessRequests and only return the `id`
     * const businessRequestWithIdOnly = await prisma.businessRequest.updateManyAndReturn({
     *   select: { id: true },
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * 
     */
    updateManyAndReturn<T extends BusinessRequestUpdateManyAndReturnArgs>(args: SelectSubset<T, BusinessRequestUpdateManyAndReturnArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$BusinessRequestPayload<ExtArgs>, T, "updateManyAndReturn", GlobalOmitOptions>>

    /**
     * Create or update one BusinessRequest.
     * @param {BusinessRequestUpsertArgs} args - Arguments to update or create a BusinessRequest.
     * @example
     * // Update or create a BusinessRequest
     * const businessRequest = await prisma.businessRequest.upsert({
     *   create: {
     *     // ... data to create a BusinessRequest
     *   },
     *   update: {
     *     // ... in case it already exists, update
     *   },
     *   where: {
     *     // ... the filter for the BusinessRequest we want to update
     *   }
     * })
     */
    upsert<T extends BusinessRequestUpsertArgs>(args: SelectSubset<T, BusinessRequestUpsertArgs<ExtArgs>>): Prisma__BusinessRequestClient<$Result.GetResult<Prisma.$BusinessRequestPayload<ExtArgs>, T, "upsert", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>


    /**
     * Count the number of BusinessRequests.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {BusinessRequestCountArgs} args - Arguments to filter BusinessRequests to count.
     * @example
     * // Count the number of BusinessRequests
     * const count = await prisma.businessRequest.count({
     *   where: {
     *     // ... the filter for the BusinessRequests we want to count
     *   }
     * })
    **/
    count<T extends BusinessRequestCountArgs>(
      args?: Subset<T, BusinessRequestCountArgs>,
    ): Prisma.PrismaPromise<
      T extends $Utils.Record<'select', any>
        ? T['select'] extends true
          ? number
          : GetScalarType<T['select'], BusinessRequestCountAggregateOutputType>
        : number
    >

    /**
     * Allows you to perform aggregations operations on a BusinessRequest.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {BusinessRequestAggregateArgs} args - Select which aggregations you would like to apply and on what fields.
     * @example
     * // Ordered by age ascending
     * // Where email contains prisma.io
     * // Limited to the 10 users
     * const aggregations = await prisma.user.aggregate({
     *   _avg: {
     *     age: true,
     *   },
     *   where: {
     *     email: {
     *       contains: "prisma.io",
     *     },
     *   },
     *   orderBy: {
     *     age: "asc",
     *   },
     *   take: 10,
     * })
    **/
    aggregate<T extends BusinessRequestAggregateArgs>(args: Subset<T, BusinessRequestAggregateArgs>): Prisma.PrismaPromise<GetBusinessRequestAggregateType<T>>

    /**
     * Group by BusinessRequest.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {BusinessRequestGroupByArgs} args - Group by arguments.
     * @example
     * // Group by city, order by createdAt, get count
     * const result = await prisma.user.groupBy({
     *   by: ['city', 'createdAt'],
     *   orderBy: {
     *     createdAt: true
     *   },
     *   _count: {
     *     _all: true
     *   },
     * })
     * 
    **/
    groupBy<
      T extends BusinessRequestGroupByArgs,
      HasSelectOrTake extends Or<
        Extends<'skip', Keys<T>>,
        Extends<'take', Keys<T>>
      >,
      OrderByArg extends True extends HasSelectOrTake
        ? { orderBy: BusinessRequestGroupByArgs['orderBy'] }
        : { orderBy?: BusinessRequestGroupByArgs['orderBy'] },
      OrderFields extends ExcludeUnderscoreKeys<Keys<MaybeTupleToUnion<T['orderBy']>>>,
      ByFields extends MaybeTupleToUnion<T['by']>,
      ByValid extends Has<ByFields, OrderFields>,
      HavingFields extends GetHavingFields<T['having']>,
      HavingValid extends Has<ByFields, HavingFields>,
      ByEmpty extends T['by'] extends never[] ? True : False,
      InputErrors extends ByEmpty extends True
      ? `Error: "by" must not be empty.`
      : HavingValid extends False
      ? {
          [P in HavingFields]: P extends ByFields
            ? never
            : P extends string
            ? `Error: Field "${P}" used in "having" needs to be provided in "by".`
            : [
                Error,
                'Field ',
                P,
                ` in "having" needs to be provided in "by"`,
              ]
        }[HavingFields]
      : 'take' extends Keys<T>
      ? 'orderBy' extends Keys<T>
        ? ByValid extends True
          ? {}
          : {
              [P in OrderFields]: P extends ByFields
                ? never
                : `Error: Field "${P}" in "orderBy" needs to be provided in "by"`
            }[OrderFields]
        : 'Error: If you provide "take", you also need to provide "orderBy"'
      : 'skip' extends Keys<T>
      ? 'orderBy' extends Keys<T>
        ? ByValid extends True
          ? {}
          : {
              [P in OrderFields]: P extends ByFields
                ? never
                : `Error: Field "${P}" in "orderBy" needs to be provided in "by"`
            }[OrderFields]
        : 'Error: If you provide "skip", you also need to provide "orderBy"'
      : ByValid extends True
      ? {}
      : {
          [P in OrderFields]: P extends ByFields
            ? never
            : `Error: Field "${P}" in "orderBy" needs to be provided in "by"`
        }[OrderFields]
    >(args: SubsetIntersection<T, BusinessRequestGroupByArgs, OrderByArg> & InputErrors): {} extends InputErrors ? GetBusinessRequestGroupByPayload<T> : Prisma.PrismaPromise<InputErrors>
  /**
   * Fields of the BusinessRequest model
   */
  readonly fields: BusinessRequestFieldRefs;
  }

  /**
   * The delegate class that acts as a "Promise-like" for BusinessRequest.
   * Why is this prefixed with `Prisma__`?
   * Because we want to prevent naming conflicts as mentioned in
   * https://github.com/prisma/prisma-client-js/issues/707
   */
  export interface Prisma__BusinessRequestClient<T, Null = never, ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs, GlobalOmitOptions = {}> extends Prisma.PrismaPromise<T> {
    readonly [Symbol.toStringTag]: "PrismaPromise"
    /**
     * Attaches callbacks for the resolution and/or rejection of the Promise.
     * @param onfulfilled The callback to execute when the Promise is resolved.
     * @param onrejected The callback to execute when the Promise is rejected.
     * @returns A Promise for the completion of which ever callback is executed.
     */
    then<TResult1 = T, TResult2 = never>(onfulfilled?: ((value: T) => TResult1 | PromiseLike<TResult1>) | undefined | null, onrejected?: ((reason: any) => TResult2 | PromiseLike<TResult2>) | undefined | null): $Utils.JsPromise<TResult1 | TResult2>
    /**
     * Attaches a callback for only the rejection of the Promise.
     * @param onrejected The callback to execute when the Promise is rejected.
     * @returns A Promise for the completion of the callback.
     */
    catch<TResult = never>(onrejected?: ((reason: any) => TResult | PromiseLike<TResult>) | undefined | null): $Utils.JsPromise<T | TResult>
    /**
     * Attaches a callback that is invoked when the Promise is settled (fulfilled or rejected). The
     * resolved value cannot be modified from the callback.
     * @param onfinally The callback to execute when the Promise is settled (fulfilled or rejected).
     * @returns A Promise for the completion of the callback.
     */
    finally(onfinally?: (() => void) | undefined | null): $Utils.JsPromise<T>
  }




  /**
   * Fields of the BusinessRequest model
   */
  interface BusinessRequestFieldRefs {
    readonly id: FieldRef<"BusinessRequest", 'String'>
    readonly name: FieldRef<"BusinessRequest", 'String'>
    readonly email: FieldRef<"BusinessRequest", 'String'>
    readonly company: FieldRef<"BusinessRequest", 'String'>
    readonly website: FieldRef<"BusinessRequest", 'String'>
    readonly position: FieldRef<"BusinessRequest", 'String'>
    readonly plan: FieldRef<"BusinessRequest", 'PlanCode'>
    readonly priceCents: FieldRef<"BusinessRequest", 'Int'>
    readonly tasks: FieldRef<"BusinessRequest", 'BusinessTask[]'>
    readonly comment: FieldRef<"BusinessRequest", 'String'>
    readonly language: FieldRef<"BusinessRequest", 'String'>
    readonly createdAt: FieldRef<"BusinessRequest", 'DateTime'>
    readonly answeredAt: FieldRef<"BusinessRequest", 'DateTime'>
  }
    

  // Custom InputTypes
  /**
   * BusinessRequest findUnique
   */
  export type BusinessRequestFindUniqueArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the BusinessRequest
     */
    select?: BusinessRequestSelect<ExtArgs> | null
    /**
     * Omit specific fields from the BusinessRequest
     */
    omit?: BusinessRequestOmit<ExtArgs> | null
    /**
     * Filter, which BusinessRequest to fetch.
     */
    where: BusinessRequestWhereUniqueInput
  }

  /**
   * BusinessRequest findUniqueOrThrow
   */
  export type BusinessRequestFindUniqueOrThrowArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the BusinessRequest
     */
    select?: BusinessRequestSelect<ExtArgs> | null
    /**
     * Omit specific fields from the BusinessRequest
     */
    omit?: BusinessRequestOmit<ExtArgs> | null
    /**
     * Filter, which BusinessRequest to fetch.
     */
    where: BusinessRequestWhereUniqueInput
  }

  /**
   * BusinessRequest findFirst
   */
  export type BusinessRequestFindFirstArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the BusinessRequest
     */
    select?: BusinessRequestSelect<ExtArgs> | null
    /**
     * Omit specific fields from the BusinessRequest
     */
    omit?: BusinessRequestOmit<ExtArgs> | null
    /**
     * Filter, which BusinessRequest to fetch.
     */
    where?: BusinessRequestWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of BusinessRequests to fetch.
     */
    orderBy?: BusinessRequestOrderByWithRelationInput | BusinessRequestOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for searching for BusinessRequests.
     */
    cursor?: BusinessRequestWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` BusinessRequests from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` BusinessRequests.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/distinct Distinct Docs}
     * 
     * Filter by unique combinations of BusinessRequests.
     */
    distinct?: BusinessRequestScalarFieldEnum | BusinessRequestScalarFieldEnum[]
  }

  /**
   * BusinessRequest findFirstOrThrow
   */
  export type BusinessRequestFindFirstOrThrowArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the BusinessRequest
     */
    select?: BusinessRequestSelect<ExtArgs> | null
    /**
     * Omit specific fields from the BusinessRequest
     */
    omit?: BusinessRequestOmit<ExtArgs> | null
    /**
     * Filter, which BusinessRequest to fetch.
     */
    where?: BusinessRequestWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of BusinessRequests to fetch.
     */
    orderBy?: BusinessRequestOrderByWithRelationInput | BusinessRequestOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for searching for BusinessRequests.
     */
    cursor?: BusinessRequestWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` BusinessRequests from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` BusinessRequests.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/distinct Distinct Docs}
     * 
     * Filter by unique combinations of BusinessRequests.
     */
    distinct?: BusinessRequestScalarFieldEnum | BusinessRequestScalarFieldEnum[]
  }

  /**
   * BusinessRequest findMany
   */
  export type BusinessRequestFindManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the BusinessRequest
     */
    select?: BusinessRequestSelect<ExtArgs> | null
    /**
     * Omit specific fields from the BusinessRequest
     */
    omit?: BusinessRequestOmit<ExtArgs> | null
    /**
     * Filter, which BusinessRequests to fetch.
     */
    where?: BusinessRequestWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of BusinessRequests to fetch.
     */
    orderBy?: BusinessRequestOrderByWithRelationInput | BusinessRequestOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for listing BusinessRequests.
     */
    cursor?: BusinessRequestWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` BusinessRequests from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` BusinessRequests.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/distinct Distinct Docs}
     * 
     * Filter by unique combinations of BusinessRequests.
     */
    distinct?: BusinessRequestScalarFieldEnum | BusinessRequestScalarFieldEnum[]
  }

  /**
   * BusinessRequest create
   */
  export type BusinessRequestCreateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the BusinessRequest
     */
    select?: BusinessRequestSelect<ExtArgs> | null
    /**
     * Omit specific fields from the BusinessRequest
     */
    omit?: BusinessRequestOmit<ExtArgs> | null
    /**
     * The data needed to create a BusinessRequest.
     */
    data: XOR<BusinessRequestCreateInput, BusinessRequestUncheckedCreateInput>
  }

  /**
   * BusinessRequest createMany
   */
  export type BusinessRequestCreateManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * The data used to create many BusinessRequests.
     */
    data: BusinessRequestCreateManyInput | BusinessRequestCreateManyInput[]
    skipDuplicates?: boolean
  }

  /**
   * BusinessRequest createManyAndReturn
   */
  export type BusinessRequestCreateManyAndReturnArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the BusinessRequest
     */
    select?: BusinessRequestSelectCreateManyAndReturn<ExtArgs> | null
    /**
     * Omit specific fields from the BusinessRequest
     */
    omit?: BusinessRequestOmit<ExtArgs> | null
    /**
     * The data used to create many BusinessRequests.
     */
    data: BusinessRequestCreateManyInput | BusinessRequestCreateManyInput[]
    skipDuplicates?: boolean
  }

  /**
   * BusinessRequest update
   */
  export type BusinessRequestUpdateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the BusinessRequest
     */
    select?: BusinessRequestSelect<ExtArgs> | null
    /**
     * Omit specific fields from the BusinessRequest
     */
    omit?: BusinessRequestOmit<ExtArgs> | null
    /**
     * The data needed to update a BusinessRequest.
     */
    data: XOR<BusinessRequestUpdateInput, BusinessRequestUncheckedUpdateInput>
    /**
     * Choose, which BusinessRequest to update.
     */
    where: BusinessRequestWhereUniqueInput
  }

  /**
   * BusinessRequest updateMany
   */
  export type BusinessRequestUpdateManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * The data used to update BusinessRequests.
     */
    data: XOR<BusinessRequestUpdateManyMutationInput, BusinessRequestUncheckedUpdateManyInput>
    /**
     * Filter which BusinessRequests to update
     */
    where?: BusinessRequestWhereInput
    /**
     * Limit how many BusinessRequests to update.
     */
    limit?: number
  }

  /**
   * BusinessRequest updateManyAndReturn
   */
  export type BusinessRequestUpdateManyAndReturnArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the BusinessRequest
     */
    select?: BusinessRequestSelectUpdateManyAndReturn<ExtArgs> | null
    /**
     * Omit specific fields from the BusinessRequest
     */
    omit?: BusinessRequestOmit<ExtArgs> | null
    /**
     * The data used to update BusinessRequests.
     */
    data: XOR<BusinessRequestUpdateManyMutationInput, BusinessRequestUncheckedUpdateManyInput>
    /**
     * Filter which BusinessRequests to update
     */
    where?: BusinessRequestWhereInput
    /**
     * Limit how many BusinessRequests to update.
     */
    limit?: number
  }

  /**
   * BusinessRequest upsert
   */
  export type BusinessRequestUpsertArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the BusinessRequest
     */
    select?: BusinessRequestSelect<ExtArgs> | null
    /**
     * Omit specific fields from the BusinessRequest
     */
    omit?: BusinessRequestOmit<ExtArgs> | null
    /**
     * The filter to search for the BusinessRequest to update in case it exists.
     */
    where: BusinessRequestWhereUniqueInput
    /**
     * In case the BusinessRequest found by the `where` argument doesn't exist, create a new BusinessRequest with this data.
     */
    create: XOR<BusinessRequestCreateInput, BusinessRequestUncheckedCreateInput>
    /**
     * In case the BusinessRequest was found with the provided `where` argument, update it with this data.
     */
    update: XOR<BusinessRequestUpdateInput, BusinessRequestUncheckedUpdateInput>
  }

  /**
   * BusinessRequest delete
   */
  export type BusinessRequestDeleteArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the BusinessRequest
     */
    select?: BusinessRequestSelect<ExtArgs> | null
    /**
     * Omit specific fields from the BusinessRequest
     */
    omit?: BusinessRequestOmit<ExtArgs> | null
    /**
     * Filter which BusinessRequest to delete.
     */
    where: BusinessRequestWhereUniqueInput
  }

  /**
   * BusinessRequest deleteMany
   */
  export type BusinessRequestDeleteManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Filter which BusinessRequests to delete
     */
    where?: BusinessRequestWhereInput
    /**
     * Limit how many BusinessRequests to delete.
     */
    limit?: number
  }

  /**
   * BusinessRequest without action
   */
  export type BusinessRequestDefaultArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the BusinessRequest
     */
    select?: BusinessRequestSelect<ExtArgs> | null
    /**
     * Omit specific fields from the BusinessRequest
     */
    omit?: BusinessRequestOmit<ExtArgs> | null
  }


  /**
   * Model Feedback
   */

  export type AggregateFeedback = {
    _count: FeedbackCountAggregateOutputType | null
    _min: FeedbackMinAggregateOutputType | null
    _max: FeedbackMaxAggregateOutputType | null
  }

  export type FeedbackMinAggregateOutputType = {
    id: string | null
    userId: string | null
    type: $Enums.FeedbackType | null
    text: string | null
    page: string | null
    language: string | null
    browser: string | null
    viewport: string | null
    version: string | null
    createdAt: Date | null
    fixedAt: Date | null
  }

  export type FeedbackMaxAggregateOutputType = {
    id: string | null
    userId: string | null
    type: $Enums.FeedbackType | null
    text: string | null
    page: string | null
    language: string | null
    browser: string | null
    viewport: string | null
    version: string | null
    createdAt: Date | null
    fixedAt: Date | null
  }

  export type FeedbackCountAggregateOutputType = {
    id: number
    userId: number
    type: number
    text: number
    page: number
    language: number
    browser: number
    viewport: number
    version: number
    createdAt: number
    fixedAt: number
    _all: number
  }


  export type FeedbackMinAggregateInputType = {
    id?: true
    userId?: true
    type?: true
    text?: true
    page?: true
    language?: true
    browser?: true
    viewport?: true
    version?: true
    createdAt?: true
    fixedAt?: true
  }

  export type FeedbackMaxAggregateInputType = {
    id?: true
    userId?: true
    type?: true
    text?: true
    page?: true
    language?: true
    browser?: true
    viewport?: true
    version?: true
    createdAt?: true
    fixedAt?: true
  }

  export type FeedbackCountAggregateInputType = {
    id?: true
    userId?: true
    type?: true
    text?: true
    page?: true
    language?: true
    browser?: true
    viewport?: true
    version?: true
    createdAt?: true
    fixedAt?: true
    _all?: true
  }

  export type FeedbackAggregateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Filter which Feedback to aggregate.
     */
    where?: FeedbackWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of Feedbacks to fetch.
     */
    orderBy?: FeedbackOrderByWithRelationInput | FeedbackOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the start position
     */
    cursor?: FeedbackWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` Feedbacks from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` Feedbacks.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Count returned Feedbacks
    **/
    _count?: true | FeedbackCountAggregateInputType
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Select which fields to find the minimum value
    **/
    _min?: FeedbackMinAggregateInputType
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Select which fields to find the maximum value
    **/
    _max?: FeedbackMaxAggregateInputType
  }

  export type GetFeedbackAggregateType<T extends FeedbackAggregateArgs> = {
        [P in keyof T & keyof AggregateFeedback]: P extends '_count' | 'count'
      ? T[P] extends true
        ? number
        : GetScalarType<T[P], AggregateFeedback[P]>
      : GetScalarType<T[P], AggregateFeedback[P]>
  }




  export type FeedbackGroupByArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    where?: FeedbackWhereInput
    orderBy?: FeedbackOrderByWithAggregationInput | FeedbackOrderByWithAggregationInput[]
    by: FeedbackScalarFieldEnum[] | FeedbackScalarFieldEnum
    having?: FeedbackScalarWhereWithAggregatesInput
    take?: number
    skip?: number
    _count?: FeedbackCountAggregateInputType | true
    _min?: FeedbackMinAggregateInputType
    _max?: FeedbackMaxAggregateInputType
  }

  export type FeedbackGroupByOutputType = {
    id: string
    userId: string
    type: $Enums.FeedbackType
    text: string | null
    page: string
    language: string
    browser: string
    viewport: string
    version: string
    createdAt: Date
    fixedAt: Date | null
    _count: FeedbackCountAggregateOutputType | null
    _min: FeedbackMinAggregateOutputType | null
    _max: FeedbackMaxAggregateOutputType | null
  }

  type GetFeedbackGroupByPayload<T extends FeedbackGroupByArgs> = Prisma.PrismaPromise<
    Array<
      PickEnumerable<FeedbackGroupByOutputType, T['by']> &
        {
          [P in ((keyof T) & (keyof FeedbackGroupByOutputType))]: P extends '_count'
            ? T[P] extends boolean
              ? number
              : GetScalarType<T[P], FeedbackGroupByOutputType[P]>
            : GetScalarType<T[P], FeedbackGroupByOutputType[P]>
        }
      >
    >


  export type FeedbackSelect<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetSelect<{
    id?: boolean
    userId?: boolean
    type?: boolean
    text?: boolean
    page?: boolean
    language?: boolean
    browser?: boolean
    viewport?: boolean
    version?: boolean
    createdAt?: boolean
    fixedAt?: boolean
  }, ExtArgs["result"]["feedback"]>

  export type FeedbackSelectCreateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetSelect<{
    id?: boolean
    userId?: boolean
    type?: boolean
    text?: boolean
    page?: boolean
    language?: boolean
    browser?: boolean
    viewport?: boolean
    version?: boolean
    createdAt?: boolean
    fixedAt?: boolean
  }, ExtArgs["result"]["feedback"]>

  export type FeedbackSelectUpdateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetSelect<{
    id?: boolean
    userId?: boolean
    type?: boolean
    text?: boolean
    page?: boolean
    language?: boolean
    browser?: boolean
    viewport?: boolean
    version?: boolean
    createdAt?: boolean
    fixedAt?: boolean
  }, ExtArgs["result"]["feedback"]>

  export type FeedbackSelectScalar = {
    id?: boolean
    userId?: boolean
    type?: boolean
    text?: boolean
    page?: boolean
    language?: boolean
    browser?: boolean
    viewport?: boolean
    version?: boolean
    createdAt?: boolean
    fixedAt?: boolean
  }

  export type FeedbackOmit<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetOmit<"id" | "userId" | "type" | "text" | "page" | "language" | "browser" | "viewport" | "version" | "createdAt" | "fixedAt", ExtArgs["result"]["feedback"]>

  export type $FeedbackPayload<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    name: "Feedback"
    objects: {}
    scalars: $Extensions.GetPayloadResult<{
      id: string
      userId: string
      type: $Enums.FeedbackType
      /**
       * Empty once the account is deleted: the row stays for a day more, as the
       * daily limit counts rows.
       */
      text: string | null
      /**
       * The page as a pattern, without ids: `/profiles/:id?view=page`.
       */
      page: string
      /**
       * Of the interface.
       */
      language: string
      /**
       * The `User-Agent` of the browser.
       */
      browser: string
      /**
       * Size of the browser window in CSS pixels: `1440x800`.
       */
      viewport: string
      /**
       * The build of the workplace: `v149`.
       */
      version: string
      createdAt: Date
      /**
       * When the admin marked it as fixed; empty while it is open.
       */
      fixedAt: Date | null
    }, ExtArgs["result"]["feedback"]>
    composites: {}
  }

  type FeedbackGetPayload<S extends boolean | null | undefined | FeedbackDefaultArgs> = $Result.GetResult<Prisma.$FeedbackPayload, S>

  type FeedbackCountArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> =
    Omit<FeedbackFindManyArgs, 'select' | 'include' | 'distinct' | 'omit'> & {
      select?: FeedbackCountAggregateInputType | true
    }

  export interface FeedbackDelegate<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs, GlobalOmitOptions = {}> {
    [K: symbol]: { types: Prisma.TypeMap<ExtArgs>['model']['Feedback'], meta: { name: 'Feedback' } }
    /**
     * Find zero or one Feedback that matches the filter.
     * @param {FeedbackFindUniqueArgs} args - Arguments to find a Feedback
     * @example
     * // Get one Feedback
     * const feedback = await prisma.feedback.findUnique({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findUnique<T extends FeedbackFindUniqueArgs>(args: SelectSubset<T, FeedbackFindUniqueArgs<ExtArgs>>): Prisma__FeedbackClient<$Result.GetResult<Prisma.$FeedbackPayload<ExtArgs>, T, "findUnique", GlobalOmitOptions> | null, null, ExtArgs, GlobalOmitOptions>

    /**
     * Find one Feedback that matches the filter or throw an error with `error.code='P2025'`
     * if no matches were found.
     * @param {FeedbackFindUniqueOrThrowArgs} args - Arguments to find a Feedback
     * @example
     * // Get one Feedback
     * const feedback = await prisma.feedback.findUniqueOrThrow({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findUniqueOrThrow<T extends FeedbackFindUniqueOrThrowArgs>(args: SelectSubset<T, FeedbackFindUniqueOrThrowArgs<ExtArgs>>): Prisma__FeedbackClient<$Result.GetResult<Prisma.$FeedbackPayload<ExtArgs>, T, "findUniqueOrThrow", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Find the first Feedback that matches the filter.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {FeedbackFindFirstArgs} args - Arguments to find a Feedback
     * @example
     * // Get one Feedback
     * const feedback = await prisma.feedback.findFirst({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findFirst<T extends FeedbackFindFirstArgs>(args?: SelectSubset<T, FeedbackFindFirstArgs<ExtArgs>>): Prisma__FeedbackClient<$Result.GetResult<Prisma.$FeedbackPayload<ExtArgs>, T, "findFirst", GlobalOmitOptions> | null, null, ExtArgs, GlobalOmitOptions>

    /**
     * Find the first Feedback that matches the filter or
     * throw `PrismaKnownClientError` with `P2025` code if no matches were found.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {FeedbackFindFirstOrThrowArgs} args - Arguments to find a Feedback
     * @example
     * // Get one Feedback
     * const feedback = await prisma.feedback.findFirstOrThrow({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findFirstOrThrow<T extends FeedbackFindFirstOrThrowArgs>(args?: SelectSubset<T, FeedbackFindFirstOrThrowArgs<ExtArgs>>): Prisma__FeedbackClient<$Result.GetResult<Prisma.$FeedbackPayload<ExtArgs>, T, "findFirstOrThrow", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Find zero or more Feedbacks that matches the filter.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {FeedbackFindManyArgs} args - Arguments to filter and select certain fields only.
     * @example
     * // Get all Feedbacks
     * const feedbacks = await prisma.feedback.findMany()
     * 
     * // Get first 10 Feedbacks
     * const feedbacks = await prisma.feedback.findMany({ take: 10 })
     * 
     * // Only select the `id`
     * const feedbackWithIdOnly = await prisma.feedback.findMany({ select: { id: true } })
     * 
     */
    findMany<T extends FeedbackFindManyArgs>(args?: SelectSubset<T, FeedbackFindManyArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$FeedbackPayload<ExtArgs>, T, "findMany", GlobalOmitOptions>>

    /**
     * Create a Feedback.
     * @param {FeedbackCreateArgs} args - Arguments to create a Feedback.
     * @example
     * // Create one Feedback
     * const Feedback = await prisma.feedback.create({
     *   data: {
     *     // ... data to create a Feedback
     *   }
     * })
     * 
     */
    create<T extends FeedbackCreateArgs>(args: SelectSubset<T, FeedbackCreateArgs<ExtArgs>>): Prisma__FeedbackClient<$Result.GetResult<Prisma.$FeedbackPayload<ExtArgs>, T, "create", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Create many Feedbacks.
     * @param {FeedbackCreateManyArgs} args - Arguments to create many Feedbacks.
     * @example
     * // Create many Feedbacks
     * const feedback = await prisma.feedback.createMany({
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     *     
     */
    createMany<T extends FeedbackCreateManyArgs>(args?: SelectSubset<T, FeedbackCreateManyArgs<ExtArgs>>): Prisma.PrismaPromise<BatchPayload>

    /**
     * Create many Feedbacks and returns the data saved in the database.
     * @param {FeedbackCreateManyAndReturnArgs} args - Arguments to create many Feedbacks.
     * @example
     * // Create many Feedbacks
     * const feedback = await prisma.feedback.createManyAndReturn({
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * 
     * // Create many Feedbacks and only return the `id`
     * const feedbackWithIdOnly = await prisma.feedback.createManyAndReturn({
     *   select: { id: true },
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * 
     */
    createManyAndReturn<T extends FeedbackCreateManyAndReturnArgs>(args?: SelectSubset<T, FeedbackCreateManyAndReturnArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$FeedbackPayload<ExtArgs>, T, "createManyAndReturn", GlobalOmitOptions>>

    /**
     * Delete a Feedback.
     * @param {FeedbackDeleteArgs} args - Arguments to delete one Feedback.
     * @example
     * // Delete one Feedback
     * const Feedback = await prisma.feedback.delete({
     *   where: {
     *     // ... filter to delete one Feedback
     *   }
     * })
     * 
     */
    delete<T extends FeedbackDeleteArgs>(args: SelectSubset<T, FeedbackDeleteArgs<ExtArgs>>): Prisma__FeedbackClient<$Result.GetResult<Prisma.$FeedbackPayload<ExtArgs>, T, "delete", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Update one Feedback.
     * @param {FeedbackUpdateArgs} args - Arguments to update one Feedback.
     * @example
     * // Update one Feedback
     * const feedback = await prisma.feedback.update({
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: {
     *     // ... provide data here
     *   }
     * })
     * 
     */
    update<T extends FeedbackUpdateArgs>(args: SelectSubset<T, FeedbackUpdateArgs<ExtArgs>>): Prisma__FeedbackClient<$Result.GetResult<Prisma.$FeedbackPayload<ExtArgs>, T, "update", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Delete zero or more Feedbacks.
     * @param {FeedbackDeleteManyArgs} args - Arguments to filter Feedbacks to delete.
     * @example
     * // Delete a few Feedbacks
     * const { count } = await prisma.feedback.deleteMany({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     * 
     */
    deleteMany<T extends FeedbackDeleteManyArgs>(args?: SelectSubset<T, FeedbackDeleteManyArgs<ExtArgs>>): Prisma.PrismaPromise<BatchPayload>

    /**
     * Update zero or more Feedbacks.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {FeedbackUpdateManyArgs} args - Arguments to update one or more rows.
     * @example
     * // Update many Feedbacks
     * const feedback = await prisma.feedback.updateMany({
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: {
     *     // ... provide data here
     *   }
     * })
     * 
     */
    updateMany<T extends FeedbackUpdateManyArgs>(args: SelectSubset<T, FeedbackUpdateManyArgs<ExtArgs>>): Prisma.PrismaPromise<BatchPayload>

    /**
     * Update zero or more Feedbacks and returns the data updated in the database.
     * @param {FeedbackUpdateManyAndReturnArgs} args - Arguments to update many Feedbacks.
     * @example
     * // Update many Feedbacks
     * const feedback = await prisma.feedback.updateManyAndReturn({
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * 
     * // Update zero or more Feedbacks and only return the `id`
     * const feedbackWithIdOnly = await prisma.feedback.updateManyAndReturn({
     *   select: { id: true },
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * 
     */
    updateManyAndReturn<T extends FeedbackUpdateManyAndReturnArgs>(args: SelectSubset<T, FeedbackUpdateManyAndReturnArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$FeedbackPayload<ExtArgs>, T, "updateManyAndReturn", GlobalOmitOptions>>

    /**
     * Create or update one Feedback.
     * @param {FeedbackUpsertArgs} args - Arguments to update or create a Feedback.
     * @example
     * // Update or create a Feedback
     * const feedback = await prisma.feedback.upsert({
     *   create: {
     *     // ... data to create a Feedback
     *   },
     *   update: {
     *     // ... in case it already exists, update
     *   },
     *   where: {
     *     // ... the filter for the Feedback we want to update
     *   }
     * })
     */
    upsert<T extends FeedbackUpsertArgs>(args: SelectSubset<T, FeedbackUpsertArgs<ExtArgs>>): Prisma__FeedbackClient<$Result.GetResult<Prisma.$FeedbackPayload<ExtArgs>, T, "upsert", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>


    /**
     * Count the number of Feedbacks.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {FeedbackCountArgs} args - Arguments to filter Feedbacks to count.
     * @example
     * // Count the number of Feedbacks
     * const count = await prisma.feedback.count({
     *   where: {
     *     // ... the filter for the Feedbacks we want to count
     *   }
     * })
    **/
    count<T extends FeedbackCountArgs>(
      args?: Subset<T, FeedbackCountArgs>,
    ): Prisma.PrismaPromise<
      T extends $Utils.Record<'select', any>
        ? T['select'] extends true
          ? number
          : GetScalarType<T['select'], FeedbackCountAggregateOutputType>
        : number
    >

    /**
     * Allows you to perform aggregations operations on a Feedback.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {FeedbackAggregateArgs} args - Select which aggregations you would like to apply and on what fields.
     * @example
     * // Ordered by age ascending
     * // Where email contains prisma.io
     * // Limited to the 10 users
     * const aggregations = await prisma.user.aggregate({
     *   _avg: {
     *     age: true,
     *   },
     *   where: {
     *     email: {
     *       contains: "prisma.io",
     *     },
     *   },
     *   orderBy: {
     *     age: "asc",
     *   },
     *   take: 10,
     * })
    **/
    aggregate<T extends FeedbackAggregateArgs>(args: Subset<T, FeedbackAggregateArgs>): Prisma.PrismaPromise<GetFeedbackAggregateType<T>>

    /**
     * Group by Feedback.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {FeedbackGroupByArgs} args - Group by arguments.
     * @example
     * // Group by city, order by createdAt, get count
     * const result = await prisma.user.groupBy({
     *   by: ['city', 'createdAt'],
     *   orderBy: {
     *     createdAt: true
     *   },
     *   _count: {
     *     _all: true
     *   },
     * })
     * 
    **/
    groupBy<
      T extends FeedbackGroupByArgs,
      HasSelectOrTake extends Or<
        Extends<'skip', Keys<T>>,
        Extends<'take', Keys<T>>
      >,
      OrderByArg extends True extends HasSelectOrTake
        ? { orderBy: FeedbackGroupByArgs['orderBy'] }
        : { orderBy?: FeedbackGroupByArgs['orderBy'] },
      OrderFields extends ExcludeUnderscoreKeys<Keys<MaybeTupleToUnion<T['orderBy']>>>,
      ByFields extends MaybeTupleToUnion<T['by']>,
      ByValid extends Has<ByFields, OrderFields>,
      HavingFields extends GetHavingFields<T['having']>,
      HavingValid extends Has<ByFields, HavingFields>,
      ByEmpty extends T['by'] extends never[] ? True : False,
      InputErrors extends ByEmpty extends True
      ? `Error: "by" must not be empty.`
      : HavingValid extends False
      ? {
          [P in HavingFields]: P extends ByFields
            ? never
            : P extends string
            ? `Error: Field "${P}" used in "having" needs to be provided in "by".`
            : [
                Error,
                'Field ',
                P,
                ` in "having" needs to be provided in "by"`,
              ]
        }[HavingFields]
      : 'take' extends Keys<T>
      ? 'orderBy' extends Keys<T>
        ? ByValid extends True
          ? {}
          : {
              [P in OrderFields]: P extends ByFields
                ? never
                : `Error: Field "${P}" in "orderBy" needs to be provided in "by"`
            }[OrderFields]
        : 'Error: If you provide "take", you also need to provide "orderBy"'
      : 'skip' extends Keys<T>
      ? 'orderBy' extends Keys<T>
        ? ByValid extends True
          ? {}
          : {
              [P in OrderFields]: P extends ByFields
                ? never
                : `Error: Field "${P}" in "orderBy" needs to be provided in "by"`
            }[OrderFields]
        : 'Error: If you provide "skip", you also need to provide "orderBy"'
      : ByValid extends True
      ? {}
      : {
          [P in OrderFields]: P extends ByFields
            ? never
            : `Error: Field "${P}" in "orderBy" needs to be provided in "by"`
        }[OrderFields]
    >(args: SubsetIntersection<T, FeedbackGroupByArgs, OrderByArg> & InputErrors): {} extends InputErrors ? GetFeedbackGroupByPayload<T> : Prisma.PrismaPromise<InputErrors>
  /**
   * Fields of the Feedback model
   */
  readonly fields: FeedbackFieldRefs;
  }

  /**
   * The delegate class that acts as a "Promise-like" for Feedback.
   * Why is this prefixed with `Prisma__`?
   * Because we want to prevent naming conflicts as mentioned in
   * https://github.com/prisma/prisma-client-js/issues/707
   */
  export interface Prisma__FeedbackClient<T, Null = never, ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs, GlobalOmitOptions = {}> extends Prisma.PrismaPromise<T> {
    readonly [Symbol.toStringTag]: "PrismaPromise"
    /**
     * Attaches callbacks for the resolution and/or rejection of the Promise.
     * @param onfulfilled The callback to execute when the Promise is resolved.
     * @param onrejected The callback to execute when the Promise is rejected.
     * @returns A Promise for the completion of which ever callback is executed.
     */
    then<TResult1 = T, TResult2 = never>(onfulfilled?: ((value: T) => TResult1 | PromiseLike<TResult1>) | undefined | null, onrejected?: ((reason: any) => TResult2 | PromiseLike<TResult2>) | undefined | null): $Utils.JsPromise<TResult1 | TResult2>
    /**
     * Attaches a callback for only the rejection of the Promise.
     * @param onrejected The callback to execute when the Promise is rejected.
     * @returns A Promise for the completion of the callback.
     */
    catch<TResult = never>(onrejected?: ((reason: any) => TResult | PromiseLike<TResult>) | undefined | null): $Utils.JsPromise<T | TResult>
    /**
     * Attaches a callback that is invoked when the Promise is settled (fulfilled or rejected). The
     * resolved value cannot be modified from the callback.
     * @param onfinally The callback to execute when the Promise is settled (fulfilled or rejected).
     * @returns A Promise for the completion of the callback.
     */
    finally(onfinally?: (() => void) | undefined | null): $Utils.JsPromise<T>
  }




  /**
   * Fields of the Feedback model
   */
  interface FeedbackFieldRefs {
    readonly id: FieldRef<"Feedback", 'String'>
    readonly userId: FieldRef<"Feedback", 'String'>
    readonly type: FieldRef<"Feedback", 'FeedbackType'>
    readonly text: FieldRef<"Feedback", 'String'>
    readonly page: FieldRef<"Feedback", 'String'>
    readonly language: FieldRef<"Feedback", 'String'>
    readonly browser: FieldRef<"Feedback", 'String'>
    readonly viewport: FieldRef<"Feedback", 'String'>
    readonly version: FieldRef<"Feedback", 'String'>
    readonly createdAt: FieldRef<"Feedback", 'DateTime'>
    readonly fixedAt: FieldRef<"Feedback", 'DateTime'>
  }
    

  // Custom InputTypes
  /**
   * Feedback findUnique
   */
  export type FeedbackFindUniqueArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Feedback
     */
    select?: FeedbackSelect<ExtArgs> | null
    /**
     * Omit specific fields from the Feedback
     */
    omit?: FeedbackOmit<ExtArgs> | null
    /**
     * Filter, which Feedback to fetch.
     */
    where: FeedbackWhereUniqueInput
  }

  /**
   * Feedback findUniqueOrThrow
   */
  export type FeedbackFindUniqueOrThrowArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Feedback
     */
    select?: FeedbackSelect<ExtArgs> | null
    /**
     * Omit specific fields from the Feedback
     */
    omit?: FeedbackOmit<ExtArgs> | null
    /**
     * Filter, which Feedback to fetch.
     */
    where: FeedbackWhereUniqueInput
  }

  /**
   * Feedback findFirst
   */
  export type FeedbackFindFirstArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Feedback
     */
    select?: FeedbackSelect<ExtArgs> | null
    /**
     * Omit specific fields from the Feedback
     */
    omit?: FeedbackOmit<ExtArgs> | null
    /**
     * Filter, which Feedback to fetch.
     */
    where?: FeedbackWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of Feedbacks to fetch.
     */
    orderBy?: FeedbackOrderByWithRelationInput | FeedbackOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for searching for Feedbacks.
     */
    cursor?: FeedbackWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` Feedbacks from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` Feedbacks.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/distinct Distinct Docs}
     * 
     * Filter by unique combinations of Feedbacks.
     */
    distinct?: FeedbackScalarFieldEnum | FeedbackScalarFieldEnum[]
  }

  /**
   * Feedback findFirstOrThrow
   */
  export type FeedbackFindFirstOrThrowArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Feedback
     */
    select?: FeedbackSelect<ExtArgs> | null
    /**
     * Omit specific fields from the Feedback
     */
    omit?: FeedbackOmit<ExtArgs> | null
    /**
     * Filter, which Feedback to fetch.
     */
    where?: FeedbackWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of Feedbacks to fetch.
     */
    orderBy?: FeedbackOrderByWithRelationInput | FeedbackOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for searching for Feedbacks.
     */
    cursor?: FeedbackWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` Feedbacks from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` Feedbacks.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/distinct Distinct Docs}
     * 
     * Filter by unique combinations of Feedbacks.
     */
    distinct?: FeedbackScalarFieldEnum | FeedbackScalarFieldEnum[]
  }

  /**
   * Feedback findMany
   */
  export type FeedbackFindManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Feedback
     */
    select?: FeedbackSelect<ExtArgs> | null
    /**
     * Omit specific fields from the Feedback
     */
    omit?: FeedbackOmit<ExtArgs> | null
    /**
     * Filter, which Feedbacks to fetch.
     */
    where?: FeedbackWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of Feedbacks to fetch.
     */
    orderBy?: FeedbackOrderByWithRelationInput | FeedbackOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for listing Feedbacks.
     */
    cursor?: FeedbackWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` Feedbacks from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` Feedbacks.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/distinct Distinct Docs}
     * 
     * Filter by unique combinations of Feedbacks.
     */
    distinct?: FeedbackScalarFieldEnum | FeedbackScalarFieldEnum[]
  }

  /**
   * Feedback create
   */
  export type FeedbackCreateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Feedback
     */
    select?: FeedbackSelect<ExtArgs> | null
    /**
     * Omit specific fields from the Feedback
     */
    omit?: FeedbackOmit<ExtArgs> | null
    /**
     * The data needed to create a Feedback.
     */
    data: XOR<FeedbackCreateInput, FeedbackUncheckedCreateInput>
  }

  /**
   * Feedback createMany
   */
  export type FeedbackCreateManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * The data used to create many Feedbacks.
     */
    data: FeedbackCreateManyInput | FeedbackCreateManyInput[]
    skipDuplicates?: boolean
  }

  /**
   * Feedback createManyAndReturn
   */
  export type FeedbackCreateManyAndReturnArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Feedback
     */
    select?: FeedbackSelectCreateManyAndReturn<ExtArgs> | null
    /**
     * Omit specific fields from the Feedback
     */
    omit?: FeedbackOmit<ExtArgs> | null
    /**
     * The data used to create many Feedbacks.
     */
    data: FeedbackCreateManyInput | FeedbackCreateManyInput[]
    skipDuplicates?: boolean
  }

  /**
   * Feedback update
   */
  export type FeedbackUpdateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Feedback
     */
    select?: FeedbackSelect<ExtArgs> | null
    /**
     * Omit specific fields from the Feedback
     */
    omit?: FeedbackOmit<ExtArgs> | null
    /**
     * The data needed to update a Feedback.
     */
    data: XOR<FeedbackUpdateInput, FeedbackUncheckedUpdateInput>
    /**
     * Choose, which Feedback to update.
     */
    where: FeedbackWhereUniqueInput
  }

  /**
   * Feedback updateMany
   */
  export type FeedbackUpdateManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * The data used to update Feedbacks.
     */
    data: XOR<FeedbackUpdateManyMutationInput, FeedbackUncheckedUpdateManyInput>
    /**
     * Filter which Feedbacks to update
     */
    where?: FeedbackWhereInput
    /**
     * Limit how many Feedbacks to update.
     */
    limit?: number
  }

  /**
   * Feedback updateManyAndReturn
   */
  export type FeedbackUpdateManyAndReturnArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Feedback
     */
    select?: FeedbackSelectUpdateManyAndReturn<ExtArgs> | null
    /**
     * Omit specific fields from the Feedback
     */
    omit?: FeedbackOmit<ExtArgs> | null
    /**
     * The data used to update Feedbacks.
     */
    data: XOR<FeedbackUpdateManyMutationInput, FeedbackUncheckedUpdateManyInput>
    /**
     * Filter which Feedbacks to update
     */
    where?: FeedbackWhereInput
    /**
     * Limit how many Feedbacks to update.
     */
    limit?: number
  }

  /**
   * Feedback upsert
   */
  export type FeedbackUpsertArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Feedback
     */
    select?: FeedbackSelect<ExtArgs> | null
    /**
     * Omit specific fields from the Feedback
     */
    omit?: FeedbackOmit<ExtArgs> | null
    /**
     * The filter to search for the Feedback to update in case it exists.
     */
    where: FeedbackWhereUniqueInput
    /**
     * In case the Feedback found by the `where` argument doesn't exist, create a new Feedback with this data.
     */
    create: XOR<FeedbackCreateInput, FeedbackUncheckedCreateInput>
    /**
     * In case the Feedback was found with the provided `where` argument, update it with this data.
     */
    update: XOR<FeedbackUpdateInput, FeedbackUncheckedUpdateInput>
  }

  /**
   * Feedback delete
   */
  export type FeedbackDeleteArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Feedback
     */
    select?: FeedbackSelect<ExtArgs> | null
    /**
     * Omit specific fields from the Feedback
     */
    omit?: FeedbackOmit<ExtArgs> | null
    /**
     * Filter which Feedback to delete.
     */
    where: FeedbackWhereUniqueInput
  }

  /**
   * Feedback deleteMany
   */
  export type FeedbackDeleteManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Filter which Feedbacks to delete
     */
    where?: FeedbackWhereInput
    /**
     * Limit how many Feedbacks to delete.
     */
    limit?: number
  }

  /**
   * Feedback without action
   */
  export type FeedbackDefaultArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Feedback
     */
    select?: FeedbackSelect<ExtArgs> | null
    /**
     * Omit specific fields from the Feedback
     */
    omit?: FeedbackOmit<ExtArgs> | null
  }


  /**
   * Enums
   */

  export const TransactionIsolationLevel: {
    ReadUncommitted: 'ReadUncommitted',
    ReadCommitted: 'ReadCommitted',
    RepeatableRead: 'RepeatableRead',
    Serializable: 'Serializable'
  };

  export type TransactionIsolationLevel = (typeof TransactionIsolationLevel)[keyof typeof TransactionIsolationLevel]


  export const UserScalarFieldEnum: {
    id: 'id',
    name: 'name',
    email: 'email',
    emailVerified: 'emailVerified',
    emailChangedAt: 'emailChangedAt',
    passwordHash: 'passwordHash',
    deletedAt: 'deletedAt',
    emailHash: 'emailHash',
    limitsId: 'limitsId',
    role: 'role',
    features: 'features',
    sharingBlockedAt: 'sharingBlockedAt',
    companyId: 'companyId',
    employeeId: 'employeeId',
    deactivatedAt: 'deactivatedAt',
    createdAt: 'createdAt',
    updatedAt: 'updatedAt'
  };

  export type UserScalarFieldEnum = (typeof UserScalarFieldEnum)[keyof typeof UserScalarFieldEnum]


  export const CompanyScalarFieldEnum: {
    id: 'id',
    ownerId: 'ownerId'
  };

  export type CompanyScalarFieldEnum = (typeof CompanyScalarFieldEnum)[keyof typeof CompanyScalarFieldEnum]


  export const CompanyInvitationScalarFieldEnum: {
    id: 'id',
    codeHash: 'codeHash',
    companyId: 'companyId',
    companyName: 'companyName',
    employeeId: 'employeeId',
    name: 'name',
    email: 'email',
    limitsId: 'limitsId',
    emailHash: 'emailHash',
    expiresAt: 'expiresAt',
    acceptedAt: 'acceptedAt',
    revokedAt: 'revokedAt',
    createdAt: 'createdAt'
  };

  export type CompanyInvitationScalarFieldEnum = (typeof CompanyInvitationScalarFieldEnum)[keyof typeof CompanyInvitationScalarFieldEnum]


  export const UnconfirmedAccountsScalarFieldEnum: {
    day: 'day',
    count: 'count'
  };

  export type UnconfirmedAccountsScalarFieldEnum = (typeof UnconfirmedAccountsScalarFieldEnum)[keyof typeof UnconfirmedAccountsScalarFieldEnum]


  export const RefreshTokenScalarFieldEnum: {
    id: 'id',
    tokenHash: 'tokenHash',
    userId: 'userId',
    expiresAt: 'expiresAt',
    revokedAt: 'revokedAt',
    persistent: 'persistent',
    createdAt: 'createdAt'
  };

  export type RefreshTokenScalarFieldEnum = (typeof RefreshTokenScalarFieldEnum)[keyof typeof RefreshTokenScalarFieldEnum]


  export const EmailCodeScalarFieldEnum: {
    id: 'id',
    userId: 'userId',
    purpose: 'purpose',
    codeHash: 'codeHash',
    newEmail: 'newEmail',
    attempts: 'attempts',
    expiresAt: 'expiresAt',
    consumedAt: 'consumedAt',
    sentVia: 'sentVia',
    createdAt: 'createdAt'
  };

  export type EmailCodeScalarFieldEnum = (typeof EmailCodeScalarFieldEnum)[keyof typeof EmailCodeScalarFieldEnum]


  export const AccountDeletionScalarFieldEnum: {
    userId: 'userId',
    requestedAt: 'requestedAt'
  };

  export type AccountDeletionScalarFieldEnum = (typeof AccountDeletionScalarFieldEnum)[keyof typeof AccountDeletionScalarFieldEnum]


  export const AccountPlanScalarFieldEnum: {
    limitsId: 'limitsId',
    plan: 'plan',
    endsAt: 'endsAt',
    seenAt: 'seenAt'
  };

  export type AccountPlanScalarFieldEnum = (typeof AccountPlanScalarFieldEnum)[keyof typeof AccountPlanScalarFieldEnum]


  export const AccountPlansOrderScalarFieldEnum: {
    limitsId: 'limitsId',
    version: 'version',
    confirmed: 'confirmed'
  };

  export type AccountPlansOrderScalarFieldEnum = (typeof AccountPlansOrderScalarFieldEnum)[keyof typeof AccountPlansOrderScalarFieldEnum]


  export const PlanInvitationScalarFieldEnum: {
    id: 'id',
    code: 'code',
    plan: 'plan',
    durationCount: 'durationCount',
    durationUnit: 'durationUnit',
    maxUses: 'maxUses',
    uses: 'uses',
    expiresAt: 'expiresAt',
    revokedAt: 'revokedAt',
    createdAt: 'createdAt'
  };

  export type PlanInvitationScalarFieldEnum = (typeof PlanInvitationScalarFieldEnum)[keyof typeof PlanInvitationScalarFieldEnum]


  export const PlanInvitationUseScalarFieldEnum: {
    invitationId: 'invitationId',
    limitsId: 'limitsId',
    usedAt: 'usedAt'
  };

  export type PlanInvitationUseScalarFieldEnum = (typeof PlanInvitationUseScalarFieldEnum)[keyof typeof PlanInvitationUseScalarFieldEnum]


  export const PlanRequestScalarFieldEnum: {
    id: 'id',
    userId: 'userId',
    plan: 'plan',
    priceCents: 'priceCents',
    source: 'source',
    createdAt: 'createdAt',
    closedAt: 'closedAt'
  };

  export type PlanRequestScalarFieldEnum = (typeof PlanRequestScalarFieldEnum)[keyof typeof PlanRequestScalarFieldEnum]


  export const BusinessRequestScalarFieldEnum: {
    id: 'id',
    name: 'name',
    email: 'email',
    company: 'company',
    website: 'website',
    position: 'position',
    plan: 'plan',
    priceCents: 'priceCents',
    tasks: 'tasks',
    comment: 'comment',
    language: 'language',
    createdAt: 'createdAt',
    answeredAt: 'answeredAt'
  };

  export type BusinessRequestScalarFieldEnum = (typeof BusinessRequestScalarFieldEnum)[keyof typeof BusinessRequestScalarFieldEnum]


  export const FeedbackScalarFieldEnum: {
    id: 'id',
    userId: 'userId',
    type: 'type',
    text: 'text',
    page: 'page',
    language: 'language',
    browser: 'browser',
    viewport: 'viewport',
    version: 'version',
    createdAt: 'createdAt',
    fixedAt: 'fixedAt'
  };

  export type FeedbackScalarFieldEnum = (typeof FeedbackScalarFieldEnum)[keyof typeof FeedbackScalarFieldEnum]


  export const SortOrder: {
    asc: 'asc',
    desc: 'desc'
  };

  export type SortOrder = (typeof SortOrder)[keyof typeof SortOrder]


  export const QueryMode: {
    default: 'default',
    insensitive: 'insensitive'
  };

  export type QueryMode = (typeof QueryMode)[keyof typeof QueryMode]


  export const NullsOrder: {
    first: 'first',
    last: 'last'
  };

  export type NullsOrder = (typeof NullsOrder)[keyof typeof NullsOrder]


  /**
   * Field references
   */


  /**
   * Reference to a field of type 'String'
   */
  export type StringFieldRefInput<$PrismaModel> = FieldRefInputType<$PrismaModel, 'String'>
    


  /**
   * Reference to a field of type 'String[]'
   */
  export type ListStringFieldRefInput<$PrismaModel> = FieldRefInputType<$PrismaModel, 'String[]'>
    


  /**
   * Reference to a field of type 'DateTime'
   */
  export type DateTimeFieldRefInput<$PrismaModel> = FieldRefInputType<$PrismaModel, 'DateTime'>
    


  /**
   * Reference to a field of type 'DateTime[]'
   */
  export type ListDateTimeFieldRefInput<$PrismaModel> = FieldRefInputType<$PrismaModel, 'DateTime[]'>
    


  /**
   * Reference to a field of type 'Role'
   */
  export type EnumRoleFieldRefInput<$PrismaModel> = FieldRefInputType<$PrismaModel, 'Role'>
    


  /**
   * Reference to a field of type 'Role[]'
   */
  export type ListEnumRoleFieldRefInput<$PrismaModel> = FieldRefInputType<$PrismaModel, 'Role[]'>
    


  /**
   * Reference to a field of type 'Feature[]'
   */
  export type ListEnumFeatureFieldRefInput<$PrismaModel> = FieldRefInputType<$PrismaModel, 'Feature[]'>
    


  /**
   * Reference to a field of type 'Feature'
   */
  export type EnumFeatureFieldRefInput<$PrismaModel> = FieldRefInputType<$PrismaModel, 'Feature'>
    


  /**
   * Reference to a field of type 'Int'
   */
  export type IntFieldRefInput<$PrismaModel> = FieldRefInputType<$PrismaModel, 'Int'>
    


  /**
   * Reference to a field of type 'Int[]'
   */
  export type ListIntFieldRefInput<$PrismaModel> = FieldRefInputType<$PrismaModel, 'Int[]'>
    


  /**
   * Reference to a field of type 'Boolean'
   */
  export type BooleanFieldRefInput<$PrismaModel> = FieldRefInputType<$PrismaModel, 'Boolean'>
    


  /**
   * Reference to a field of type 'PlanCode'
   */
  export type EnumPlanCodeFieldRefInput<$PrismaModel> = FieldRefInputType<$PrismaModel, 'PlanCode'>
    


  /**
   * Reference to a field of type 'PlanCode[]'
   */
  export type ListEnumPlanCodeFieldRefInput<$PrismaModel> = FieldRefInputType<$PrismaModel, 'PlanCode[]'>
    


  /**
   * Reference to a field of type 'DurationUnit'
   */
  export type EnumDurationUnitFieldRefInput<$PrismaModel> = FieldRefInputType<$PrismaModel, 'DurationUnit'>
    


  /**
   * Reference to a field of type 'DurationUnit[]'
   */
  export type ListEnumDurationUnitFieldRefInput<$PrismaModel> = FieldRefInputType<$PrismaModel, 'DurationUnit[]'>
    


  /**
   * Reference to a field of type 'PlanRequestSource'
   */
  export type EnumPlanRequestSourceFieldRefInput<$PrismaModel> = FieldRefInputType<$PrismaModel, 'PlanRequestSource'>
    


  /**
   * Reference to a field of type 'PlanRequestSource[]'
   */
  export type ListEnumPlanRequestSourceFieldRefInput<$PrismaModel> = FieldRefInputType<$PrismaModel, 'PlanRequestSource[]'>
    


  /**
   * Reference to a field of type 'BusinessTask[]'
   */
  export type ListEnumBusinessTaskFieldRefInput<$PrismaModel> = FieldRefInputType<$PrismaModel, 'BusinessTask[]'>
    


  /**
   * Reference to a field of type 'BusinessTask'
   */
  export type EnumBusinessTaskFieldRefInput<$PrismaModel> = FieldRefInputType<$PrismaModel, 'BusinessTask'>
    


  /**
   * Reference to a field of type 'FeedbackType'
   */
  export type EnumFeedbackTypeFieldRefInput<$PrismaModel> = FieldRefInputType<$PrismaModel, 'FeedbackType'>
    


  /**
   * Reference to a field of type 'FeedbackType[]'
   */
  export type ListEnumFeedbackTypeFieldRefInput<$PrismaModel> = FieldRefInputType<$PrismaModel, 'FeedbackType[]'>
    


  /**
   * Reference to a field of type 'Float'
   */
  export type FloatFieldRefInput<$PrismaModel> = FieldRefInputType<$PrismaModel, 'Float'>
    


  /**
   * Reference to a field of type 'Float[]'
   */
  export type ListFloatFieldRefInput<$PrismaModel> = FieldRefInputType<$PrismaModel, 'Float[]'>
    
  /**
   * Deep Input Types
   */


  export type UserWhereInput = {
    AND?: UserWhereInput | UserWhereInput[]
    OR?: UserWhereInput[]
    NOT?: UserWhereInput | UserWhereInput[]
    id?: StringFilter<"User"> | string
    name?: StringFilter<"User"> | string
    email?: StringNullableFilter<"User"> | string | null
    emailVerified?: DateTimeNullableFilter<"User"> | Date | string | null
    emailChangedAt?: DateTimeNullableFilter<"User"> | Date | string | null
    passwordHash?: StringNullableFilter<"User"> | string | null
    deletedAt?: DateTimeNullableFilter<"User"> | Date | string | null
    emailHash?: StringNullableFilter<"User"> | string | null
    limitsId?: StringNullableFilter<"User"> | string | null
    role?: EnumRoleFilter<"User"> | $Enums.Role
    features?: EnumFeatureNullableListFilter<"User">
    sharingBlockedAt?: DateTimeNullableFilter<"User"> | Date | string | null
    companyId?: StringNullableFilter<"User"> | string | null
    employeeId?: StringNullableFilter<"User"> | string | null
    deactivatedAt?: DateTimeNullableFilter<"User"> | Date | string | null
    createdAt?: DateTimeFilter<"User"> | Date | string
    updatedAt?: DateTimeFilter<"User"> | Date | string
  }

  export type UserOrderByWithRelationInput = {
    id?: SortOrder
    name?: SortOrder
    email?: SortOrderInput | SortOrder
    emailVerified?: SortOrderInput | SortOrder
    emailChangedAt?: SortOrderInput | SortOrder
    passwordHash?: SortOrderInput | SortOrder
    deletedAt?: SortOrderInput | SortOrder
    emailHash?: SortOrderInput | SortOrder
    limitsId?: SortOrderInput | SortOrder
    role?: SortOrder
    features?: SortOrder
    sharingBlockedAt?: SortOrderInput | SortOrder
    companyId?: SortOrderInput | SortOrder
    employeeId?: SortOrderInput | SortOrder
    deactivatedAt?: SortOrderInput | SortOrder
    createdAt?: SortOrder
    updatedAt?: SortOrder
  }

  export type UserWhereUniqueInput = Prisma.AtLeast<{
    id?: string
    email?: string
    employeeId?: string
    AND?: UserWhereInput | UserWhereInput[]
    OR?: UserWhereInput[]
    NOT?: UserWhereInput | UserWhereInput[]
    name?: StringFilter<"User"> | string
    emailVerified?: DateTimeNullableFilter<"User"> | Date | string | null
    emailChangedAt?: DateTimeNullableFilter<"User"> | Date | string | null
    passwordHash?: StringNullableFilter<"User"> | string | null
    deletedAt?: DateTimeNullableFilter<"User"> | Date | string | null
    emailHash?: StringNullableFilter<"User"> | string | null
    limitsId?: StringNullableFilter<"User"> | string | null
    role?: EnumRoleFilter<"User"> | $Enums.Role
    features?: EnumFeatureNullableListFilter<"User">
    sharingBlockedAt?: DateTimeNullableFilter<"User"> | Date | string | null
    companyId?: StringNullableFilter<"User"> | string | null
    deactivatedAt?: DateTimeNullableFilter<"User"> | Date | string | null
    createdAt?: DateTimeFilter<"User"> | Date | string
    updatedAt?: DateTimeFilter<"User"> | Date | string
  }, "id" | "email" | "employeeId">

  export type UserOrderByWithAggregationInput = {
    id?: SortOrder
    name?: SortOrder
    email?: SortOrderInput | SortOrder
    emailVerified?: SortOrderInput | SortOrder
    emailChangedAt?: SortOrderInput | SortOrder
    passwordHash?: SortOrderInput | SortOrder
    deletedAt?: SortOrderInput | SortOrder
    emailHash?: SortOrderInput | SortOrder
    limitsId?: SortOrderInput | SortOrder
    role?: SortOrder
    features?: SortOrder
    sharingBlockedAt?: SortOrderInput | SortOrder
    companyId?: SortOrderInput | SortOrder
    employeeId?: SortOrderInput | SortOrder
    deactivatedAt?: SortOrderInput | SortOrder
    createdAt?: SortOrder
    updatedAt?: SortOrder
    _count?: UserCountOrderByAggregateInput
    _max?: UserMaxOrderByAggregateInput
    _min?: UserMinOrderByAggregateInput
  }

  export type UserScalarWhereWithAggregatesInput = {
    AND?: UserScalarWhereWithAggregatesInput | UserScalarWhereWithAggregatesInput[]
    OR?: UserScalarWhereWithAggregatesInput[]
    NOT?: UserScalarWhereWithAggregatesInput | UserScalarWhereWithAggregatesInput[]
    id?: StringWithAggregatesFilter<"User"> | string
    name?: StringWithAggregatesFilter<"User"> | string
    email?: StringNullableWithAggregatesFilter<"User"> | string | null
    emailVerified?: DateTimeNullableWithAggregatesFilter<"User"> | Date | string | null
    emailChangedAt?: DateTimeNullableWithAggregatesFilter<"User"> | Date | string | null
    passwordHash?: StringNullableWithAggregatesFilter<"User"> | string | null
    deletedAt?: DateTimeNullableWithAggregatesFilter<"User"> | Date | string | null
    emailHash?: StringNullableWithAggregatesFilter<"User"> | string | null
    limitsId?: StringNullableWithAggregatesFilter<"User"> | string | null
    role?: EnumRoleWithAggregatesFilter<"User"> | $Enums.Role
    features?: EnumFeatureNullableListFilter<"User">
    sharingBlockedAt?: DateTimeNullableWithAggregatesFilter<"User"> | Date | string | null
    companyId?: StringNullableWithAggregatesFilter<"User"> | string | null
    employeeId?: StringNullableWithAggregatesFilter<"User"> | string | null
    deactivatedAt?: DateTimeNullableWithAggregatesFilter<"User"> | Date | string | null
    createdAt?: DateTimeWithAggregatesFilter<"User"> | Date | string
    updatedAt?: DateTimeWithAggregatesFilter<"User"> | Date | string
  }

  export type CompanyWhereInput = {
    AND?: CompanyWhereInput | CompanyWhereInput[]
    OR?: CompanyWhereInput[]
    NOT?: CompanyWhereInput | CompanyWhereInput[]
    id?: StringFilter<"Company"> | string
    ownerId?: StringFilter<"Company"> | string
  }

  export type CompanyOrderByWithRelationInput = {
    id?: SortOrder
    ownerId?: SortOrder
  }

  export type CompanyWhereUniqueInput = Prisma.AtLeast<{
    id?: string
    ownerId?: string
    AND?: CompanyWhereInput | CompanyWhereInput[]
    OR?: CompanyWhereInput[]
    NOT?: CompanyWhereInput | CompanyWhereInput[]
  }, "id" | "ownerId">

  export type CompanyOrderByWithAggregationInput = {
    id?: SortOrder
    ownerId?: SortOrder
    _count?: CompanyCountOrderByAggregateInput
    _max?: CompanyMaxOrderByAggregateInput
    _min?: CompanyMinOrderByAggregateInput
  }

  export type CompanyScalarWhereWithAggregatesInput = {
    AND?: CompanyScalarWhereWithAggregatesInput | CompanyScalarWhereWithAggregatesInput[]
    OR?: CompanyScalarWhereWithAggregatesInput[]
    NOT?: CompanyScalarWhereWithAggregatesInput | CompanyScalarWhereWithAggregatesInput[]
    id?: StringWithAggregatesFilter<"Company"> | string
    ownerId?: StringWithAggregatesFilter<"Company"> | string
  }

  export type CompanyInvitationWhereInput = {
    AND?: CompanyInvitationWhereInput | CompanyInvitationWhereInput[]
    OR?: CompanyInvitationWhereInput[]
    NOT?: CompanyInvitationWhereInput | CompanyInvitationWhereInput[]
    id?: StringFilter<"CompanyInvitation"> | string
    codeHash?: StringFilter<"CompanyInvitation"> | string
    companyId?: StringFilter<"CompanyInvitation"> | string
    companyName?: StringFilter<"CompanyInvitation"> | string
    employeeId?: StringFilter<"CompanyInvitation"> | string
    name?: StringFilter<"CompanyInvitation"> | string
    email?: StringFilter<"CompanyInvitation"> | string
    limitsId?: StringFilter<"CompanyInvitation"> | string
    emailHash?: StringFilter<"CompanyInvitation"> | string
    expiresAt?: DateTimeFilter<"CompanyInvitation"> | Date | string
    acceptedAt?: DateTimeNullableFilter<"CompanyInvitation"> | Date | string | null
    revokedAt?: DateTimeNullableFilter<"CompanyInvitation"> | Date | string | null
    createdAt?: DateTimeFilter<"CompanyInvitation"> | Date | string
  }

  export type CompanyInvitationOrderByWithRelationInput = {
    id?: SortOrder
    codeHash?: SortOrder
    companyId?: SortOrder
    companyName?: SortOrder
    employeeId?: SortOrder
    name?: SortOrder
    email?: SortOrder
    limitsId?: SortOrder
    emailHash?: SortOrder
    expiresAt?: SortOrder
    acceptedAt?: SortOrderInput | SortOrder
    revokedAt?: SortOrderInput | SortOrder
    createdAt?: SortOrder
  }

  export type CompanyInvitationWhereUniqueInput = Prisma.AtLeast<{
    id?: string
    codeHash?: string
    AND?: CompanyInvitationWhereInput | CompanyInvitationWhereInput[]
    OR?: CompanyInvitationWhereInput[]
    NOT?: CompanyInvitationWhereInput | CompanyInvitationWhereInput[]
    companyId?: StringFilter<"CompanyInvitation"> | string
    companyName?: StringFilter<"CompanyInvitation"> | string
    employeeId?: StringFilter<"CompanyInvitation"> | string
    name?: StringFilter<"CompanyInvitation"> | string
    email?: StringFilter<"CompanyInvitation"> | string
    limitsId?: StringFilter<"CompanyInvitation"> | string
    emailHash?: StringFilter<"CompanyInvitation"> | string
    expiresAt?: DateTimeFilter<"CompanyInvitation"> | Date | string
    acceptedAt?: DateTimeNullableFilter<"CompanyInvitation"> | Date | string | null
    revokedAt?: DateTimeNullableFilter<"CompanyInvitation"> | Date | string | null
    createdAt?: DateTimeFilter<"CompanyInvitation"> | Date | string
  }, "id" | "codeHash">

  export type CompanyInvitationOrderByWithAggregationInput = {
    id?: SortOrder
    codeHash?: SortOrder
    companyId?: SortOrder
    companyName?: SortOrder
    employeeId?: SortOrder
    name?: SortOrder
    email?: SortOrder
    limitsId?: SortOrder
    emailHash?: SortOrder
    expiresAt?: SortOrder
    acceptedAt?: SortOrderInput | SortOrder
    revokedAt?: SortOrderInput | SortOrder
    createdAt?: SortOrder
    _count?: CompanyInvitationCountOrderByAggregateInput
    _max?: CompanyInvitationMaxOrderByAggregateInput
    _min?: CompanyInvitationMinOrderByAggregateInput
  }

  export type CompanyInvitationScalarWhereWithAggregatesInput = {
    AND?: CompanyInvitationScalarWhereWithAggregatesInput | CompanyInvitationScalarWhereWithAggregatesInput[]
    OR?: CompanyInvitationScalarWhereWithAggregatesInput[]
    NOT?: CompanyInvitationScalarWhereWithAggregatesInput | CompanyInvitationScalarWhereWithAggregatesInput[]
    id?: StringWithAggregatesFilter<"CompanyInvitation"> | string
    codeHash?: StringWithAggregatesFilter<"CompanyInvitation"> | string
    companyId?: StringWithAggregatesFilter<"CompanyInvitation"> | string
    companyName?: StringWithAggregatesFilter<"CompanyInvitation"> | string
    employeeId?: StringWithAggregatesFilter<"CompanyInvitation"> | string
    name?: StringWithAggregatesFilter<"CompanyInvitation"> | string
    email?: StringWithAggregatesFilter<"CompanyInvitation"> | string
    limitsId?: StringWithAggregatesFilter<"CompanyInvitation"> | string
    emailHash?: StringWithAggregatesFilter<"CompanyInvitation"> | string
    expiresAt?: DateTimeWithAggregatesFilter<"CompanyInvitation"> | Date | string
    acceptedAt?: DateTimeNullableWithAggregatesFilter<"CompanyInvitation"> | Date | string | null
    revokedAt?: DateTimeNullableWithAggregatesFilter<"CompanyInvitation"> | Date | string | null
    createdAt?: DateTimeWithAggregatesFilter<"CompanyInvitation"> | Date | string
  }

  export type UnconfirmedAccountsWhereInput = {
    AND?: UnconfirmedAccountsWhereInput | UnconfirmedAccountsWhereInput[]
    OR?: UnconfirmedAccountsWhereInput[]
    NOT?: UnconfirmedAccountsWhereInput | UnconfirmedAccountsWhereInput[]
    day?: DateTimeFilter<"UnconfirmedAccounts"> | Date | string
    count?: IntFilter<"UnconfirmedAccounts"> | number
  }

  export type UnconfirmedAccountsOrderByWithRelationInput = {
    day?: SortOrder
    count?: SortOrder
  }

  export type UnconfirmedAccountsWhereUniqueInput = Prisma.AtLeast<{
    day?: Date | string
    AND?: UnconfirmedAccountsWhereInput | UnconfirmedAccountsWhereInput[]
    OR?: UnconfirmedAccountsWhereInput[]
    NOT?: UnconfirmedAccountsWhereInput | UnconfirmedAccountsWhereInput[]
    count?: IntFilter<"UnconfirmedAccounts"> | number
  }, "day">

  export type UnconfirmedAccountsOrderByWithAggregationInput = {
    day?: SortOrder
    count?: SortOrder
    _count?: UnconfirmedAccountsCountOrderByAggregateInput
    _avg?: UnconfirmedAccountsAvgOrderByAggregateInput
    _max?: UnconfirmedAccountsMaxOrderByAggregateInput
    _min?: UnconfirmedAccountsMinOrderByAggregateInput
    _sum?: UnconfirmedAccountsSumOrderByAggregateInput
  }

  export type UnconfirmedAccountsScalarWhereWithAggregatesInput = {
    AND?: UnconfirmedAccountsScalarWhereWithAggregatesInput | UnconfirmedAccountsScalarWhereWithAggregatesInput[]
    OR?: UnconfirmedAccountsScalarWhereWithAggregatesInput[]
    NOT?: UnconfirmedAccountsScalarWhereWithAggregatesInput | UnconfirmedAccountsScalarWhereWithAggregatesInput[]
    day?: DateTimeWithAggregatesFilter<"UnconfirmedAccounts"> | Date | string
    count?: IntWithAggregatesFilter<"UnconfirmedAccounts"> | number
  }

  export type RefreshTokenWhereInput = {
    AND?: RefreshTokenWhereInput | RefreshTokenWhereInput[]
    OR?: RefreshTokenWhereInput[]
    NOT?: RefreshTokenWhereInput | RefreshTokenWhereInput[]
    id?: StringFilter<"RefreshToken"> | string
    tokenHash?: StringFilter<"RefreshToken"> | string
    userId?: StringFilter<"RefreshToken"> | string
    expiresAt?: DateTimeFilter<"RefreshToken"> | Date | string
    revokedAt?: DateTimeNullableFilter<"RefreshToken"> | Date | string | null
    persistent?: BoolFilter<"RefreshToken"> | boolean
    createdAt?: DateTimeFilter<"RefreshToken"> | Date | string
  }

  export type RefreshTokenOrderByWithRelationInput = {
    id?: SortOrder
    tokenHash?: SortOrder
    userId?: SortOrder
    expiresAt?: SortOrder
    revokedAt?: SortOrderInput | SortOrder
    persistent?: SortOrder
    createdAt?: SortOrder
  }

  export type RefreshTokenWhereUniqueInput = Prisma.AtLeast<{
    id?: string
    tokenHash?: string
    AND?: RefreshTokenWhereInput | RefreshTokenWhereInput[]
    OR?: RefreshTokenWhereInput[]
    NOT?: RefreshTokenWhereInput | RefreshTokenWhereInput[]
    userId?: StringFilter<"RefreshToken"> | string
    expiresAt?: DateTimeFilter<"RefreshToken"> | Date | string
    revokedAt?: DateTimeNullableFilter<"RefreshToken"> | Date | string | null
    persistent?: BoolFilter<"RefreshToken"> | boolean
    createdAt?: DateTimeFilter<"RefreshToken"> | Date | string
  }, "id" | "tokenHash">

  export type RefreshTokenOrderByWithAggregationInput = {
    id?: SortOrder
    tokenHash?: SortOrder
    userId?: SortOrder
    expiresAt?: SortOrder
    revokedAt?: SortOrderInput | SortOrder
    persistent?: SortOrder
    createdAt?: SortOrder
    _count?: RefreshTokenCountOrderByAggregateInput
    _max?: RefreshTokenMaxOrderByAggregateInput
    _min?: RefreshTokenMinOrderByAggregateInput
  }

  export type RefreshTokenScalarWhereWithAggregatesInput = {
    AND?: RefreshTokenScalarWhereWithAggregatesInput | RefreshTokenScalarWhereWithAggregatesInput[]
    OR?: RefreshTokenScalarWhereWithAggregatesInput[]
    NOT?: RefreshTokenScalarWhereWithAggregatesInput | RefreshTokenScalarWhereWithAggregatesInput[]
    id?: StringWithAggregatesFilter<"RefreshToken"> | string
    tokenHash?: StringWithAggregatesFilter<"RefreshToken"> | string
    userId?: StringWithAggregatesFilter<"RefreshToken"> | string
    expiresAt?: DateTimeWithAggregatesFilter<"RefreshToken"> | Date | string
    revokedAt?: DateTimeNullableWithAggregatesFilter<"RefreshToken"> | Date | string | null
    persistent?: BoolWithAggregatesFilter<"RefreshToken"> | boolean
    createdAt?: DateTimeWithAggregatesFilter<"RefreshToken"> | Date | string
  }

  export type EmailCodeWhereInput = {
    AND?: EmailCodeWhereInput | EmailCodeWhereInput[]
    OR?: EmailCodeWhereInput[]
    NOT?: EmailCodeWhereInput | EmailCodeWhereInput[]
    id?: StringFilter<"EmailCode"> | string
    userId?: StringFilter<"EmailCode"> | string
    purpose?: StringFilter<"EmailCode"> | string
    codeHash?: StringFilter<"EmailCode"> | string
    newEmail?: StringNullableFilter<"EmailCode"> | string | null
    attempts?: IntFilter<"EmailCode"> | number
    expiresAt?: DateTimeFilter<"EmailCode"> | Date | string
    consumedAt?: DateTimeNullableFilter<"EmailCode"> | Date | string | null
    sentVia?: StringFilter<"EmailCode"> | string
    createdAt?: DateTimeFilter<"EmailCode"> | Date | string
  }

  export type EmailCodeOrderByWithRelationInput = {
    id?: SortOrder
    userId?: SortOrder
    purpose?: SortOrder
    codeHash?: SortOrder
    newEmail?: SortOrderInput | SortOrder
    attempts?: SortOrder
    expiresAt?: SortOrder
    consumedAt?: SortOrderInput | SortOrder
    sentVia?: SortOrder
    createdAt?: SortOrder
  }

  export type EmailCodeWhereUniqueInput = Prisma.AtLeast<{
    id?: string
    AND?: EmailCodeWhereInput | EmailCodeWhereInput[]
    OR?: EmailCodeWhereInput[]
    NOT?: EmailCodeWhereInput | EmailCodeWhereInput[]
    userId?: StringFilter<"EmailCode"> | string
    purpose?: StringFilter<"EmailCode"> | string
    codeHash?: StringFilter<"EmailCode"> | string
    newEmail?: StringNullableFilter<"EmailCode"> | string | null
    attempts?: IntFilter<"EmailCode"> | number
    expiresAt?: DateTimeFilter<"EmailCode"> | Date | string
    consumedAt?: DateTimeNullableFilter<"EmailCode"> | Date | string | null
    sentVia?: StringFilter<"EmailCode"> | string
    createdAt?: DateTimeFilter<"EmailCode"> | Date | string
  }, "id">

  export type EmailCodeOrderByWithAggregationInput = {
    id?: SortOrder
    userId?: SortOrder
    purpose?: SortOrder
    codeHash?: SortOrder
    newEmail?: SortOrderInput | SortOrder
    attempts?: SortOrder
    expiresAt?: SortOrder
    consumedAt?: SortOrderInput | SortOrder
    sentVia?: SortOrder
    createdAt?: SortOrder
    _count?: EmailCodeCountOrderByAggregateInput
    _avg?: EmailCodeAvgOrderByAggregateInput
    _max?: EmailCodeMaxOrderByAggregateInput
    _min?: EmailCodeMinOrderByAggregateInput
    _sum?: EmailCodeSumOrderByAggregateInput
  }

  export type EmailCodeScalarWhereWithAggregatesInput = {
    AND?: EmailCodeScalarWhereWithAggregatesInput | EmailCodeScalarWhereWithAggregatesInput[]
    OR?: EmailCodeScalarWhereWithAggregatesInput[]
    NOT?: EmailCodeScalarWhereWithAggregatesInput | EmailCodeScalarWhereWithAggregatesInput[]
    id?: StringWithAggregatesFilter<"EmailCode"> | string
    userId?: StringWithAggregatesFilter<"EmailCode"> | string
    purpose?: StringWithAggregatesFilter<"EmailCode"> | string
    codeHash?: StringWithAggregatesFilter<"EmailCode"> | string
    newEmail?: StringNullableWithAggregatesFilter<"EmailCode"> | string | null
    attempts?: IntWithAggregatesFilter<"EmailCode"> | number
    expiresAt?: DateTimeWithAggregatesFilter<"EmailCode"> | Date | string
    consumedAt?: DateTimeNullableWithAggregatesFilter<"EmailCode"> | Date | string | null
    sentVia?: StringWithAggregatesFilter<"EmailCode"> | string
    createdAt?: DateTimeWithAggregatesFilter<"EmailCode"> | Date | string
  }

  export type AccountDeletionWhereInput = {
    AND?: AccountDeletionWhereInput | AccountDeletionWhereInput[]
    OR?: AccountDeletionWhereInput[]
    NOT?: AccountDeletionWhereInput | AccountDeletionWhereInput[]
    userId?: StringFilter<"AccountDeletion"> | string
    requestedAt?: DateTimeFilter<"AccountDeletion"> | Date | string
  }

  export type AccountDeletionOrderByWithRelationInput = {
    userId?: SortOrder
    requestedAt?: SortOrder
  }

  export type AccountDeletionWhereUniqueInput = Prisma.AtLeast<{
    userId?: string
    AND?: AccountDeletionWhereInput | AccountDeletionWhereInput[]
    OR?: AccountDeletionWhereInput[]
    NOT?: AccountDeletionWhereInput | AccountDeletionWhereInput[]
    requestedAt?: DateTimeFilter<"AccountDeletion"> | Date | string
  }, "userId">

  export type AccountDeletionOrderByWithAggregationInput = {
    userId?: SortOrder
    requestedAt?: SortOrder
    _count?: AccountDeletionCountOrderByAggregateInput
    _max?: AccountDeletionMaxOrderByAggregateInput
    _min?: AccountDeletionMinOrderByAggregateInput
  }

  export type AccountDeletionScalarWhereWithAggregatesInput = {
    AND?: AccountDeletionScalarWhereWithAggregatesInput | AccountDeletionScalarWhereWithAggregatesInput[]
    OR?: AccountDeletionScalarWhereWithAggregatesInput[]
    NOT?: AccountDeletionScalarWhereWithAggregatesInput | AccountDeletionScalarWhereWithAggregatesInput[]
    userId?: StringWithAggregatesFilter<"AccountDeletion"> | string
    requestedAt?: DateTimeWithAggregatesFilter<"AccountDeletion"> | Date | string
  }

  export type AccountPlanWhereInput = {
    AND?: AccountPlanWhereInput | AccountPlanWhereInput[]
    OR?: AccountPlanWhereInput[]
    NOT?: AccountPlanWhereInput | AccountPlanWhereInput[]
    limitsId?: StringFilter<"AccountPlan"> | string
    plan?: EnumPlanCodeFilter<"AccountPlan"> | $Enums.PlanCode
    endsAt?: DateTimeNullableFilter<"AccountPlan"> | Date | string | null
    seenAt?: DateTimeNullableFilter<"AccountPlan"> | Date | string | null
  }

  export type AccountPlanOrderByWithRelationInput = {
    limitsId?: SortOrder
    plan?: SortOrder
    endsAt?: SortOrderInput | SortOrder
    seenAt?: SortOrderInput | SortOrder
  }

  export type AccountPlanWhereUniqueInput = Prisma.AtLeast<{
    limitsId_plan?: AccountPlanLimitsIdPlanCompoundUniqueInput
    AND?: AccountPlanWhereInput | AccountPlanWhereInput[]
    OR?: AccountPlanWhereInput[]
    NOT?: AccountPlanWhereInput | AccountPlanWhereInput[]
    limitsId?: StringFilter<"AccountPlan"> | string
    plan?: EnumPlanCodeFilter<"AccountPlan"> | $Enums.PlanCode
    endsAt?: DateTimeNullableFilter<"AccountPlan"> | Date | string | null
    seenAt?: DateTimeNullableFilter<"AccountPlan"> | Date | string | null
  }, "limitsId_plan">

  export type AccountPlanOrderByWithAggregationInput = {
    limitsId?: SortOrder
    plan?: SortOrder
    endsAt?: SortOrderInput | SortOrder
    seenAt?: SortOrderInput | SortOrder
    _count?: AccountPlanCountOrderByAggregateInput
    _max?: AccountPlanMaxOrderByAggregateInput
    _min?: AccountPlanMinOrderByAggregateInput
  }

  export type AccountPlanScalarWhereWithAggregatesInput = {
    AND?: AccountPlanScalarWhereWithAggregatesInput | AccountPlanScalarWhereWithAggregatesInput[]
    OR?: AccountPlanScalarWhereWithAggregatesInput[]
    NOT?: AccountPlanScalarWhereWithAggregatesInput | AccountPlanScalarWhereWithAggregatesInput[]
    limitsId?: StringWithAggregatesFilter<"AccountPlan"> | string
    plan?: EnumPlanCodeWithAggregatesFilter<"AccountPlan"> | $Enums.PlanCode
    endsAt?: DateTimeNullableWithAggregatesFilter<"AccountPlan"> | Date | string | null
    seenAt?: DateTimeNullableWithAggregatesFilter<"AccountPlan"> | Date | string | null
  }

  export type AccountPlansOrderWhereInput = {
    AND?: AccountPlansOrderWhereInput | AccountPlansOrderWhereInput[]
    OR?: AccountPlansOrderWhereInput[]
    NOT?: AccountPlansOrderWhereInput | AccountPlansOrderWhereInput[]
    limitsId?: StringFilter<"AccountPlansOrder"> | string
    version?: IntFilter<"AccountPlansOrder"> | number
    confirmed?: BoolFilter<"AccountPlansOrder"> | boolean
  }

  export type AccountPlansOrderOrderByWithRelationInput = {
    limitsId?: SortOrder
    version?: SortOrder
    confirmed?: SortOrder
  }

  export type AccountPlansOrderWhereUniqueInput = Prisma.AtLeast<{
    limitsId?: string
    AND?: AccountPlansOrderWhereInput | AccountPlansOrderWhereInput[]
    OR?: AccountPlansOrderWhereInput[]
    NOT?: AccountPlansOrderWhereInput | AccountPlansOrderWhereInput[]
    version?: IntFilter<"AccountPlansOrder"> | number
    confirmed?: BoolFilter<"AccountPlansOrder"> | boolean
  }, "limitsId">

  export type AccountPlansOrderOrderByWithAggregationInput = {
    limitsId?: SortOrder
    version?: SortOrder
    confirmed?: SortOrder
    _count?: AccountPlansOrderCountOrderByAggregateInput
    _avg?: AccountPlansOrderAvgOrderByAggregateInput
    _max?: AccountPlansOrderMaxOrderByAggregateInput
    _min?: AccountPlansOrderMinOrderByAggregateInput
    _sum?: AccountPlansOrderSumOrderByAggregateInput
  }

  export type AccountPlansOrderScalarWhereWithAggregatesInput = {
    AND?: AccountPlansOrderScalarWhereWithAggregatesInput | AccountPlansOrderScalarWhereWithAggregatesInput[]
    OR?: AccountPlansOrderScalarWhereWithAggregatesInput[]
    NOT?: AccountPlansOrderScalarWhereWithAggregatesInput | AccountPlansOrderScalarWhereWithAggregatesInput[]
    limitsId?: StringWithAggregatesFilter<"AccountPlansOrder"> | string
    version?: IntWithAggregatesFilter<"AccountPlansOrder"> | number
    confirmed?: BoolWithAggregatesFilter<"AccountPlansOrder"> | boolean
  }

  export type PlanInvitationWhereInput = {
    AND?: PlanInvitationWhereInput | PlanInvitationWhereInput[]
    OR?: PlanInvitationWhereInput[]
    NOT?: PlanInvitationWhereInput | PlanInvitationWhereInput[]
    id?: StringFilter<"PlanInvitation"> | string
    code?: StringFilter<"PlanInvitation"> | string
    plan?: EnumPlanCodeFilter<"PlanInvitation"> | $Enums.PlanCode
    durationCount?: IntFilter<"PlanInvitation"> | number
    durationUnit?: EnumDurationUnitFilter<"PlanInvitation"> | $Enums.DurationUnit
    maxUses?: IntFilter<"PlanInvitation"> | number
    uses?: IntFilter<"PlanInvitation"> | number
    expiresAt?: DateTimeFilter<"PlanInvitation"> | Date | string
    revokedAt?: DateTimeNullableFilter<"PlanInvitation"> | Date | string | null
    createdAt?: DateTimeFilter<"PlanInvitation"> | Date | string
  }

  export type PlanInvitationOrderByWithRelationInput = {
    id?: SortOrder
    code?: SortOrder
    plan?: SortOrder
    durationCount?: SortOrder
    durationUnit?: SortOrder
    maxUses?: SortOrder
    uses?: SortOrder
    expiresAt?: SortOrder
    revokedAt?: SortOrderInput | SortOrder
    createdAt?: SortOrder
  }

  export type PlanInvitationWhereUniqueInput = Prisma.AtLeast<{
    id?: string
    code?: string
    AND?: PlanInvitationWhereInput | PlanInvitationWhereInput[]
    OR?: PlanInvitationWhereInput[]
    NOT?: PlanInvitationWhereInput | PlanInvitationWhereInput[]
    plan?: EnumPlanCodeFilter<"PlanInvitation"> | $Enums.PlanCode
    durationCount?: IntFilter<"PlanInvitation"> | number
    durationUnit?: EnumDurationUnitFilter<"PlanInvitation"> | $Enums.DurationUnit
    maxUses?: IntFilter<"PlanInvitation"> | number
    uses?: IntFilter<"PlanInvitation"> | number
    expiresAt?: DateTimeFilter<"PlanInvitation"> | Date | string
    revokedAt?: DateTimeNullableFilter<"PlanInvitation"> | Date | string | null
    createdAt?: DateTimeFilter<"PlanInvitation"> | Date | string
  }, "id" | "code">

  export type PlanInvitationOrderByWithAggregationInput = {
    id?: SortOrder
    code?: SortOrder
    plan?: SortOrder
    durationCount?: SortOrder
    durationUnit?: SortOrder
    maxUses?: SortOrder
    uses?: SortOrder
    expiresAt?: SortOrder
    revokedAt?: SortOrderInput | SortOrder
    createdAt?: SortOrder
    _count?: PlanInvitationCountOrderByAggregateInput
    _avg?: PlanInvitationAvgOrderByAggregateInput
    _max?: PlanInvitationMaxOrderByAggregateInput
    _min?: PlanInvitationMinOrderByAggregateInput
    _sum?: PlanInvitationSumOrderByAggregateInput
  }

  export type PlanInvitationScalarWhereWithAggregatesInput = {
    AND?: PlanInvitationScalarWhereWithAggregatesInput | PlanInvitationScalarWhereWithAggregatesInput[]
    OR?: PlanInvitationScalarWhereWithAggregatesInput[]
    NOT?: PlanInvitationScalarWhereWithAggregatesInput | PlanInvitationScalarWhereWithAggregatesInput[]
    id?: StringWithAggregatesFilter<"PlanInvitation"> | string
    code?: StringWithAggregatesFilter<"PlanInvitation"> | string
    plan?: EnumPlanCodeWithAggregatesFilter<"PlanInvitation"> | $Enums.PlanCode
    durationCount?: IntWithAggregatesFilter<"PlanInvitation"> | number
    durationUnit?: EnumDurationUnitWithAggregatesFilter<"PlanInvitation"> | $Enums.DurationUnit
    maxUses?: IntWithAggregatesFilter<"PlanInvitation"> | number
    uses?: IntWithAggregatesFilter<"PlanInvitation"> | number
    expiresAt?: DateTimeWithAggregatesFilter<"PlanInvitation"> | Date | string
    revokedAt?: DateTimeNullableWithAggregatesFilter<"PlanInvitation"> | Date | string | null
    createdAt?: DateTimeWithAggregatesFilter<"PlanInvitation"> | Date | string
  }

  export type PlanInvitationUseWhereInput = {
    AND?: PlanInvitationUseWhereInput | PlanInvitationUseWhereInput[]
    OR?: PlanInvitationUseWhereInput[]
    NOT?: PlanInvitationUseWhereInput | PlanInvitationUseWhereInput[]
    invitationId?: StringFilter<"PlanInvitationUse"> | string
    limitsId?: StringFilter<"PlanInvitationUse"> | string
    usedAt?: DateTimeFilter<"PlanInvitationUse"> | Date | string
  }

  export type PlanInvitationUseOrderByWithRelationInput = {
    invitationId?: SortOrder
    limitsId?: SortOrder
    usedAt?: SortOrder
  }

  export type PlanInvitationUseWhereUniqueInput = Prisma.AtLeast<{
    invitationId_limitsId?: PlanInvitationUseInvitationIdLimitsIdCompoundUniqueInput
    AND?: PlanInvitationUseWhereInput | PlanInvitationUseWhereInput[]
    OR?: PlanInvitationUseWhereInput[]
    NOT?: PlanInvitationUseWhereInput | PlanInvitationUseWhereInput[]
    invitationId?: StringFilter<"PlanInvitationUse"> | string
    limitsId?: StringFilter<"PlanInvitationUse"> | string
    usedAt?: DateTimeFilter<"PlanInvitationUse"> | Date | string
  }, "invitationId_limitsId">

  export type PlanInvitationUseOrderByWithAggregationInput = {
    invitationId?: SortOrder
    limitsId?: SortOrder
    usedAt?: SortOrder
    _count?: PlanInvitationUseCountOrderByAggregateInput
    _max?: PlanInvitationUseMaxOrderByAggregateInput
    _min?: PlanInvitationUseMinOrderByAggregateInput
  }

  export type PlanInvitationUseScalarWhereWithAggregatesInput = {
    AND?: PlanInvitationUseScalarWhereWithAggregatesInput | PlanInvitationUseScalarWhereWithAggregatesInput[]
    OR?: PlanInvitationUseScalarWhereWithAggregatesInput[]
    NOT?: PlanInvitationUseScalarWhereWithAggregatesInput | PlanInvitationUseScalarWhereWithAggregatesInput[]
    invitationId?: StringWithAggregatesFilter<"PlanInvitationUse"> | string
    limitsId?: StringWithAggregatesFilter<"PlanInvitationUse"> | string
    usedAt?: DateTimeWithAggregatesFilter<"PlanInvitationUse"> | Date | string
  }

  export type PlanRequestWhereInput = {
    AND?: PlanRequestWhereInput | PlanRequestWhereInput[]
    OR?: PlanRequestWhereInput[]
    NOT?: PlanRequestWhereInput | PlanRequestWhereInput[]
    id?: StringFilter<"PlanRequest"> | string
    userId?: StringFilter<"PlanRequest"> | string
    plan?: EnumPlanCodeFilter<"PlanRequest"> | $Enums.PlanCode
    priceCents?: IntFilter<"PlanRequest"> | number
    source?: EnumPlanRequestSourceFilter<"PlanRequest"> | $Enums.PlanRequestSource
    createdAt?: DateTimeFilter<"PlanRequest"> | Date | string
    closedAt?: DateTimeNullableFilter<"PlanRequest"> | Date | string | null
  }

  export type PlanRequestOrderByWithRelationInput = {
    id?: SortOrder
    userId?: SortOrder
    plan?: SortOrder
    priceCents?: SortOrder
    source?: SortOrder
    createdAt?: SortOrder
    closedAt?: SortOrderInput | SortOrder
  }

  export type PlanRequestWhereUniqueInput = Prisma.AtLeast<{
    id?: string
    userId_plan?: PlanRequestUserIdPlanCompoundUniqueInput
    AND?: PlanRequestWhereInput | PlanRequestWhereInput[]
    OR?: PlanRequestWhereInput[]
    NOT?: PlanRequestWhereInput | PlanRequestWhereInput[]
    userId?: StringFilter<"PlanRequest"> | string
    plan?: EnumPlanCodeFilter<"PlanRequest"> | $Enums.PlanCode
    priceCents?: IntFilter<"PlanRequest"> | number
    source?: EnumPlanRequestSourceFilter<"PlanRequest"> | $Enums.PlanRequestSource
    createdAt?: DateTimeFilter<"PlanRequest"> | Date | string
    closedAt?: DateTimeNullableFilter<"PlanRequest"> | Date | string | null
  }, "id" | "userId_plan">

  export type PlanRequestOrderByWithAggregationInput = {
    id?: SortOrder
    userId?: SortOrder
    plan?: SortOrder
    priceCents?: SortOrder
    source?: SortOrder
    createdAt?: SortOrder
    closedAt?: SortOrderInput | SortOrder
    _count?: PlanRequestCountOrderByAggregateInput
    _avg?: PlanRequestAvgOrderByAggregateInput
    _max?: PlanRequestMaxOrderByAggregateInput
    _min?: PlanRequestMinOrderByAggregateInput
    _sum?: PlanRequestSumOrderByAggregateInput
  }

  export type PlanRequestScalarWhereWithAggregatesInput = {
    AND?: PlanRequestScalarWhereWithAggregatesInput | PlanRequestScalarWhereWithAggregatesInput[]
    OR?: PlanRequestScalarWhereWithAggregatesInput[]
    NOT?: PlanRequestScalarWhereWithAggregatesInput | PlanRequestScalarWhereWithAggregatesInput[]
    id?: StringWithAggregatesFilter<"PlanRequest"> | string
    userId?: StringWithAggregatesFilter<"PlanRequest"> | string
    plan?: EnumPlanCodeWithAggregatesFilter<"PlanRequest"> | $Enums.PlanCode
    priceCents?: IntWithAggregatesFilter<"PlanRequest"> | number
    source?: EnumPlanRequestSourceWithAggregatesFilter<"PlanRequest"> | $Enums.PlanRequestSource
    createdAt?: DateTimeWithAggregatesFilter<"PlanRequest"> | Date | string
    closedAt?: DateTimeNullableWithAggregatesFilter<"PlanRequest"> | Date | string | null
  }

  export type BusinessRequestWhereInput = {
    AND?: BusinessRequestWhereInput | BusinessRequestWhereInput[]
    OR?: BusinessRequestWhereInput[]
    NOT?: BusinessRequestWhereInput | BusinessRequestWhereInput[]
    id?: StringFilter<"BusinessRequest"> | string
    name?: StringFilter<"BusinessRequest"> | string
    email?: StringFilter<"BusinessRequest"> | string
    company?: StringFilter<"BusinessRequest"> | string
    website?: StringNullableFilter<"BusinessRequest"> | string | null
    position?: StringNullableFilter<"BusinessRequest"> | string | null
    plan?: EnumPlanCodeNullableFilter<"BusinessRequest"> | $Enums.PlanCode | null
    priceCents?: IntNullableFilter<"BusinessRequest"> | number | null
    tasks?: EnumBusinessTaskNullableListFilter<"BusinessRequest">
    comment?: StringNullableFilter<"BusinessRequest"> | string | null
    language?: StringFilter<"BusinessRequest"> | string
    createdAt?: DateTimeFilter<"BusinessRequest"> | Date | string
    answeredAt?: DateTimeNullableFilter<"BusinessRequest"> | Date | string | null
  }

  export type BusinessRequestOrderByWithRelationInput = {
    id?: SortOrder
    name?: SortOrder
    email?: SortOrder
    company?: SortOrder
    website?: SortOrderInput | SortOrder
    position?: SortOrderInput | SortOrder
    plan?: SortOrderInput | SortOrder
    priceCents?: SortOrderInput | SortOrder
    tasks?: SortOrder
    comment?: SortOrderInput | SortOrder
    language?: SortOrder
    createdAt?: SortOrder
    answeredAt?: SortOrderInput | SortOrder
  }

  export type BusinessRequestWhereUniqueInput = Prisma.AtLeast<{
    id?: string
    AND?: BusinessRequestWhereInput | BusinessRequestWhereInput[]
    OR?: BusinessRequestWhereInput[]
    NOT?: BusinessRequestWhereInput | BusinessRequestWhereInput[]
    name?: StringFilter<"BusinessRequest"> | string
    email?: StringFilter<"BusinessRequest"> | string
    company?: StringFilter<"BusinessRequest"> | string
    website?: StringNullableFilter<"BusinessRequest"> | string | null
    position?: StringNullableFilter<"BusinessRequest"> | string | null
    plan?: EnumPlanCodeNullableFilter<"BusinessRequest"> | $Enums.PlanCode | null
    priceCents?: IntNullableFilter<"BusinessRequest"> | number | null
    tasks?: EnumBusinessTaskNullableListFilter<"BusinessRequest">
    comment?: StringNullableFilter<"BusinessRequest"> | string | null
    language?: StringFilter<"BusinessRequest"> | string
    createdAt?: DateTimeFilter<"BusinessRequest"> | Date | string
    answeredAt?: DateTimeNullableFilter<"BusinessRequest"> | Date | string | null
  }, "id">

  export type BusinessRequestOrderByWithAggregationInput = {
    id?: SortOrder
    name?: SortOrder
    email?: SortOrder
    company?: SortOrder
    website?: SortOrderInput | SortOrder
    position?: SortOrderInput | SortOrder
    plan?: SortOrderInput | SortOrder
    priceCents?: SortOrderInput | SortOrder
    tasks?: SortOrder
    comment?: SortOrderInput | SortOrder
    language?: SortOrder
    createdAt?: SortOrder
    answeredAt?: SortOrderInput | SortOrder
    _count?: BusinessRequestCountOrderByAggregateInput
    _avg?: BusinessRequestAvgOrderByAggregateInput
    _max?: BusinessRequestMaxOrderByAggregateInput
    _min?: BusinessRequestMinOrderByAggregateInput
    _sum?: BusinessRequestSumOrderByAggregateInput
  }

  export type BusinessRequestScalarWhereWithAggregatesInput = {
    AND?: BusinessRequestScalarWhereWithAggregatesInput | BusinessRequestScalarWhereWithAggregatesInput[]
    OR?: BusinessRequestScalarWhereWithAggregatesInput[]
    NOT?: BusinessRequestScalarWhereWithAggregatesInput | BusinessRequestScalarWhereWithAggregatesInput[]
    id?: StringWithAggregatesFilter<"BusinessRequest"> | string
    name?: StringWithAggregatesFilter<"BusinessRequest"> | string
    email?: StringWithAggregatesFilter<"BusinessRequest"> | string
    company?: StringWithAggregatesFilter<"BusinessRequest"> | string
    website?: StringNullableWithAggregatesFilter<"BusinessRequest"> | string | null
    position?: StringNullableWithAggregatesFilter<"BusinessRequest"> | string | null
    plan?: EnumPlanCodeNullableWithAggregatesFilter<"BusinessRequest"> | $Enums.PlanCode | null
    priceCents?: IntNullableWithAggregatesFilter<"BusinessRequest"> | number | null
    tasks?: EnumBusinessTaskNullableListFilter<"BusinessRequest">
    comment?: StringNullableWithAggregatesFilter<"BusinessRequest"> | string | null
    language?: StringWithAggregatesFilter<"BusinessRequest"> | string
    createdAt?: DateTimeWithAggregatesFilter<"BusinessRequest"> | Date | string
    answeredAt?: DateTimeNullableWithAggregatesFilter<"BusinessRequest"> | Date | string | null
  }

  export type FeedbackWhereInput = {
    AND?: FeedbackWhereInput | FeedbackWhereInput[]
    OR?: FeedbackWhereInput[]
    NOT?: FeedbackWhereInput | FeedbackWhereInput[]
    id?: StringFilter<"Feedback"> | string
    userId?: StringFilter<"Feedback"> | string
    type?: EnumFeedbackTypeFilter<"Feedback"> | $Enums.FeedbackType
    text?: StringNullableFilter<"Feedback"> | string | null
    page?: StringFilter<"Feedback"> | string
    language?: StringFilter<"Feedback"> | string
    browser?: StringFilter<"Feedback"> | string
    viewport?: StringFilter<"Feedback"> | string
    version?: StringFilter<"Feedback"> | string
    createdAt?: DateTimeFilter<"Feedback"> | Date | string
    fixedAt?: DateTimeNullableFilter<"Feedback"> | Date | string | null
  }

  export type FeedbackOrderByWithRelationInput = {
    id?: SortOrder
    userId?: SortOrder
    type?: SortOrder
    text?: SortOrderInput | SortOrder
    page?: SortOrder
    language?: SortOrder
    browser?: SortOrder
    viewport?: SortOrder
    version?: SortOrder
    createdAt?: SortOrder
    fixedAt?: SortOrderInput | SortOrder
  }

  export type FeedbackWhereUniqueInput = Prisma.AtLeast<{
    id?: string
    AND?: FeedbackWhereInput | FeedbackWhereInput[]
    OR?: FeedbackWhereInput[]
    NOT?: FeedbackWhereInput | FeedbackWhereInput[]
    userId?: StringFilter<"Feedback"> | string
    type?: EnumFeedbackTypeFilter<"Feedback"> | $Enums.FeedbackType
    text?: StringNullableFilter<"Feedback"> | string | null
    page?: StringFilter<"Feedback"> | string
    language?: StringFilter<"Feedback"> | string
    browser?: StringFilter<"Feedback"> | string
    viewport?: StringFilter<"Feedback"> | string
    version?: StringFilter<"Feedback"> | string
    createdAt?: DateTimeFilter<"Feedback"> | Date | string
    fixedAt?: DateTimeNullableFilter<"Feedback"> | Date | string | null
  }, "id">

  export type FeedbackOrderByWithAggregationInput = {
    id?: SortOrder
    userId?: SortOrder
    type?: SortOrder
    text?: SortOrderInput | SortOrder
    page?: SortOrder
    language?: SortOrder
    browser?: SortOrder
    viewport?: SortOrder
    version?: SortOrder
    createdAt?: SortOrder
    fixedAt?: SortOrderInput | SortOrder
    _count?: FeedbackCountOrderByAggregateInput
    _max?: FeedbackMaxOrderByAggregateInput
    _min?: FeedbackMinOrderByAggregateInput
  }

  export type FeedbackScalarWhereWithAggregatesInput = {
    AND?: FeedbackScalarWhereWithAggregatesInput | FeedbackScalarWhereWithAggregatesInput[]
    OR?: FeedbackScalarWhereWithAggregatesInput[]
    NOT?: FeedbackScalarWhereWithAggregatesInput | FeedbackScalarWhereWithAggregatesInput[]
    id?: StringWithAggregatesFilter<"Feedback"> | string
    userId?: StringWithAggregatesFilter<"Feedback"> | string
    type?: EnumFeedbackTypeWithAggregatesFilter<"Feedback"> | $Enums.FeedbackType
    text?: StringNullableWithAggregatesFilter<"Feedback"> | string | null
    page?: StringWithAggregatesFilter<"Feedback"> | string
    language?: StringWithAggregatesFilter<"Feedback"> | string
    browser?: StringWithAggregatesFilter<"Feedback"> | string
    viewport?: StringWithAggregatesFilter<"Feedback"> | string
    version?: StringWithAggregatesFilter<"Feedback"> | string
    createdAt?: DateTimeWithAggregatesFilter<"Feedback"> | Date | string
    fixedAt?: DateTimeNullableWithAggregatesFilter<"Feedback"> | Date | string | null
  }

  export type UserCreateInput = {
    id?: string
    name: string
    email?: string | null
    emailVerified?: Date | string | null
    emailChangedAt?: Date | string | null
    passwordHash?: string | null
    deletedAt?: Date | string | null
    emailHash?: string | null
    limitsId?: string | null
    role?: $Enums.Role
    features?: UserCreatefeaturesInput | $Enums.Feature[]
    sharingBlockedAt?: Date | string | null
    companyId?: string | null
    employeeId?: string | null
    deactivatedAt?: Date | string | null
    createdAt?: Date | string
    updatedAt?: Date | string
  }

  export type UserUncheckedCreateInput = {
    id?: string
    name: string
    email?: string | null
    emailVerified?: Date | string | null
    emailChangedAt?: Date | string | null
    passwordHash?: string | null
    deletedAt?: Date | string | null
    emailHash?: string | null
    limitsId?: string | null
    role?: $Enums.Role
    features?: UserCreatefeaturesInput | $Enums.Feature[]
    sharingBlockedAt?: Date | string | null
    companyId?: string | null
    employeeId?: string | null
    deactivatedAt?: Date | string | null
    createdAt?: Date | string
    updatedAt?: Date | string
  }

  export type UserUpdateInput = {
    id?: StringFieldUpdateOperationsInput | string
    name?: StringFieldUpdateOperationsInput | string
    email?: NullableStringFieldUpdateOperationsInput | string | null
    emailVerified?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    emailChangedAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    passwordHash?: NullableStringFieldUpdateOperationsInput | string | null
    deletedAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    emailHash?: NullableStringFieldUpdateOperationsInput | string | null
    limitsId?: NullableStringFieldUpdateOperationsInput | string | null
    role?: EnumRoleFieldUpdateOperationsInput | $Enums.Role
    features?: UserUpdatefeaturesInput | $Enums.Feature[]
    sharingBlockedAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    companyId?: NullableStringFieldUpdateOperationsInput | string | null
    employeeId?: NullableStringFieldUpdateOperationsInput | string | null
    deactivatedAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type UserUncheckedUpdateInput = {
    id?: StringFieldUpdateOperationsInput | string
    name?: StringFieldUpdateOperationsInput | string
    email?: NullableStringFieldUpdateOperationsInput | string | null
    emailVerified?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    emailChangedAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    passwordHash?: NullableStringFieldUpdateOperationsInput | string | null
    deletedAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    emailHash?: NullableStringFieldUpdateOperationsInput | string | null
    limitsId?: NullableStringFieldUpdateOperationsInput | string | null
    role?: EnumRoleFieldUpdateOperationsInput | $Enums.Role
    features?: UserUpdatefeaturesInput | $Enums.Feature[]
    sharingBlockedAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    companyId?: NullableStringFieldUpdateOperationsInput | string | null
    employeeId?: NullableStringFieldUpdateOperationsInput | string | null
    deactivatedAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type UserCreateManyInput = {
    id?: string
    name: string
    email?: string | null
    emailVerified?: Date | string | null
    emailChangedAt?: Date | string | null
    passwordHash?: string | null
    deletedAt?: Date | string | null
    emailHash?: string | null
    limitsId?: string | null
    role?: $Enums.Role
    features?: UserCreatefeaturesInput | $Enums.Feature[]
    sharingBlockedAt?: Date | string | null
    companyId?: string | null
    employeeId?: string | null
    deactivatedAt?: Date | string | null
    createdAt?: Date | string
    updatedAt?: Date | string
  }

  export type UserUpdateManyMutationInput = {
    id?: StringFieldUpdateOperationsInput | string
    name?: StringFieldUpdateOperationsInput | string
    email?: NullableStringFieldUpdateOperationsInput | string | null
    emailVerified?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    emailChangedAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    passwordHash?: NullableStringFieldUpdateOperationsInput | string | null
    deletedAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    emailHash?: NullableStringFieldUpdateOperationsInput | string | null
    limitsId?: NullableStringFieldUpdateOperationsInput | string | null
    role?: EnumRoleFieldUpdateOperationsInput | $Enums.Role
    features?: UserUpdatefeaturesInput | $Enums.Feature[]
    sharingBlockedAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    companyId?: NullableStringFieldUpdateOperationsInput | string | null
    employeeId?: NullableStringFieldUpdateOperationsInput | string | null
    deactivatedAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type UserUncheckedUpdateManyInput = {
    id?: StringFieldUpdateOperationsInput | string
    name?: StringFieldUpdateOperationsInput | string
    email?: NullableStringFieldUpdateOperationsInput | string | null
    emailVerified?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    emailChangedAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    passwordHash?: NullableStringFieldUpdateOperationsInput | string | null
    deletedAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    emailHash?: NullableStringFieldUpdateOperationsInput | string | null
    limitsId?: NullableStringFieldUpdateOperationsInput | string | null
    role?: EnumRoleFieldUpdateOperationsInput | $Enums.Role
    features?: UserUpdatefeaturesInput | $Enums.Feature[]
    sharingBlockedAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    companyId?: NullableStringFieldUpdateOperationsInput | string | null
    employeeId?: NullableStringFieldUpdateOperationsInput | string | null
    deactivatedAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type CompanyCreateInput = {
    id: string
    ownerId: string
  }

  export type CompanyUncheckedCreateInput = {
    id: string
    ownerId: string
  }

  export type CompanyUpdateInput = {
    id?: StringFieldUpdateOperationsInput | string
    ownerId?: StringFieldUpdateOperationsInput | string
  }

  export type CompanyUncheckedUpdateInput = {
    id?: StringFieldUpdateOperationsInput | string
    ownerId?: StringFieldUpdateOperationsInput | string
  }

  export type CompanyCreateManyInput = {
    id: string
    ownerId: string
  }

  export type CompanyUpdateManyMutationInput = {
    id?: StringFieldUpdateOperationsInput | string
    ownerId?: StringFieldUpdateOperationsInput | string
  }

  export type CompanyUncheckedUpdateManyInput = {
    id?: StringFieldUpdateOperationsInput | string
    ownerId?: StringFieldUpdateOperationsInput | string
  }

  export type CompanyInvitationCreateInput = {
    id?: string
    codeHash: string
    companyId: string
    companyName: string
    employeeId: string
    name: string
    email: string
    limitsId: string
    emailHash: string
    expiresAt: Date | string
    acceptedAt?: Date | string | null
    revokedAt?: Date | string | null
    createdAt?: Date | string
  }

  export type CompanyInvitationUncheckedCreateInput = {
    id?: string
    codeHash: string
    companyId: string
    companyName: string
    employeeId: string
    name: string
    email: string
    limitsId: string
    emailHash: string
    expiresAt: Date | string
    acceptedAt?: Date | string | null
    revokedAt?: Date | string | null
    createdAt?: Date | string
  }

  export type CompanyInvitationUpdateInput = {
    id?: StringFieldUpdateOperationsInput | string
    codeHash?: StringFieldUpdateOperationsInput | string
    companyId?: StringFieldUpdateOperationsInput | string
    companyName?: StringFieldUpdateOperationsInput | string
    employeeId?: StringFieldUpdateOperationsInput | string
    name?: StringFieldUpdateOperationsInput | string
    email?: StringFieldUpdateOperationsInput | string
    limitsId?: StringFieldUpdateOperationsInput | string
    emailHash?: StringFieldUpdateOperationsInput | string
    expiresAt?: DateTimeFieldUpdateOperationsInput | Date | string
    acceptedAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    revokedAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type CompanyInvitationUncheckedUpdateInput = {
    id?: StringFieldUpdateOperationsInput | string
    codeHash?: StringFieldUpdateOperationsInput | string
    companyId?: StringFieldUpdateOperationsInput | string
    companyName?: StringFieldUpdateOperationsInput | string
    employeeId?: StringFieldUpdateOperationsInput | string
    name?: StringFieldUpdateOperationsInput | string
    email?: StringFieldUpdateOperationsInput | string
    limitsId?: StringFieldUpdateOperationsInput | string
    emailHash?: StringFieldUpdateOperationsInput | string
    expiresAt?: DateTimeFieldUpdateOperationsInput | Date | string
    acceptedAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    revokedAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type CompanyInvitationCreateManyInput = {
    id?: string
    codeHash: string
    companyId: string
    companyName: string
    employeeId: string
    name: string
    email: string
    limitsId: string
    emailHash: string
    expiresAt: Date | string
    acceptedAt?: Date | string | null
    revokedAt?: Date | string | null
    createdAt?: Date | string
  }

  export type CompanyInvitationUpdateManyMutationInput = {
    id?: StringFieldUpdateOperationsInput | string
    codeHash?: StringFieldUpdateOperationsInput | string
    companyId?: StringFieldUpdateOperationsInput | string
    companyName?: StringFieldUpdateOperationsInput | string
    employeeId?: StringFieldUpdateOperationsInput | string
    name?: StringFieldUpdateOperationsInput | string
    email?: StringFieldUpdateOperationsInput | string
    limitsId?: StringFieldUpdateOperationsInput | string
    emailHash?: StringFieldUpdateOperationsInput | string
    expiresAt?: DateTimeFieldUpdateOperationsInput | Date | string
    acceptedAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    revokedAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type CompanyInvitationUncheckedUpdateManyInput = {
    id?: StringFieldUpdateOperationsInput | string
    codeHash?: StringFieldUpdateOperationsInput | string
    companyId?: StringFieldUpdateOperationsInput | string
    companyName?: StringFieldUpdateOperationsInput | string
    employeeId?: StringFieldUpdateOperationsInput | string
    name?: StringFieldUpdateOperationsInput | string
    email?: StringFieldUpdateOperationsInput | string
    limitsId?: StringFieldUpdateOperationsInput | string
    emailHash?: StringFieldUpdateOperationsInput | string
    expiresAt?: DateTimeFieldUpdateOperationsInput | Date | string
    acceptedAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    revokedAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type UnconfirmedAccountsCreateInput = {
    day: Date | string
    count?: number
  }

  export type UnconfirmedAccountsUncheckedCreateInput = {
    day: Date | string
    count?: number
  }

  export type UnconfirmedAccountsUpdateInput = {
    day?: DateTimeFieldUpdateOperationsInput | Date | string
    count?: IntFieldUpdateOperationsInput | number
  }

  export type UnconfirmedAccountsUncheckedUpdateInput = {
    day?: DateTimeFieldUpdateOperationsInput | Date | string
    count?: IntFieldUpdateOperationsInput | number
  }

  export type UnconfirmedAccountsCreateManyInput = {
    day: Date | string
    count?: number
  }

  export type UnconfirmedAccountsUpdateManyMutationInput = {
    day?: DateTimeFieldUpdateOperationsInput | Date | string
    count?: IntFieldUpdateOperationsInput | number
  }

  export type UnconfirmedAccountsUncheckedUpdateManyInput = {
    day?: DateTimeFieldUpdateOperationsInput | Date | string
    count?: IntFieldUpdateOperationsInput | number
  }

  export type RefreshTokenCreateInput = {
    id?: string
    tokenHash: string
    userId: string
    expiresAt: Date | string
    revokedAt?: Date | string | null
    persistent?: boolean
    createdAt?: Date | string
  }

  export type RefreshTokenUncheckedCreateInput = {
    id?: string
    tokenHash: string
    userId: string
    expiresAt: Date | string
    revokedAt?: Date | string | null
    persistent?: boolean
    createdAt?: Date | string
  }

  export type RefreshTokenUpdateInput = {
    id?: StringFieldUpdateOperationsInput | string
    tokenHash?: StringFieldUpdateOperationsInput | string
    userId?: StringFieldUpdateOperationsInput | string
    expiresAt?: DateTimeFieldUpdateOperationsInput | Date | string
    revokedAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    persistent?: BoolFieldUpdateOperationsInput | boolean
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type RefreshTokenUncheckedUpdateInput = {
    id?: StringFieldUpdateOperationsInput | string
    tokenHash?: StringFieldUpdateOperationsInput | string
    userId?: StringFieldUpdateOperationsInput | string
    expiresAt?: DateTimeFieldUpdateOperationsInput | Date | string
    revokedAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    persistent?: BoolFieldUpdateOperationsInput | boolean
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type RefreshTokenCreateManyInput = {
    id?: string
    tokenHash: string
    userId: string
    expiresAt: Date | string
    revokedAt?: Date | string | null
    persistent?: boolean
    createdAt?: Date | string
  }

  export type RefreshTokenUpdateManyMutationInput = {
    id?: StringFieldUpdateOperationsInput | string
    tokenHash?: StringFieldUpdateOperationsInput | string
    userId?: StringFieldUpdateOperationsInput | string
    expiresAt?: DateTimeFieldUpdateOperationsInput | Date | string
    revokedAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    persistent?: BoolFieldUpdateOperationsInput | boolean
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type RefreshTokenUncheckedUpdateManyInput = {
    id?: StringFieldUpdateOperationsInput | string
    tokenHash?: StringFieldUpdateOperationsInput | string
    userId?: StringFieldUpdateOperationsInput | string
    expiresAt?: DateTimeFieldUpdateOperationsInput | Date | string
    revokedAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    persistent?: BoolFieldUpdateOperationsInput | boolean
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type EmailCodeCreateInput = {
    id?: string
    userId: string
    purpose: string
    codeHash: string
    newEmail?: string | null
    attempts?: number
    expiresAt: Date | string
    consumedAt?: Date | string | null
    sentVia?: string
    createdAt?: Date | string
  }

  export type EmailCodeUncheckedCreateInput = {
    id?: string
    userId: string
    purpose: string
    codeHash: string
    newEmail?: string | null
    attempts?: number
    expiresAt: Date | string
    consumedAt?: Date | string | null
    sentVia?: string
    createdAt?: Date | string
  }

  export type EmailCodeUpdateInput = {
    id?: StringFieldUpdateOperationsInput | string
    userId?: StringFieldUpdateOperationsInput | string
    purpose?: StringFieldUpdateOperationsInput | string
    codeHash?: StringFieldUpdateOperationsInput | string
    newEmail?: NullableStringFieldUpdateOperationsInput | string | null
    attempts?: IntFieldUpdateOperationsInput | number
    expiresAt?: DateTimeFieldUpdateOperationsInput | Date | string
    consumedAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    sentVia?: StringFieldUpdateOperationsInput | string
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type EmailCodeUncheckedUpdateInput = {
    id?: StringFieldUpdateOperationsInput | string
    userId?: StringFieldUpdateOperationsInput | string
    purpose?: StringFieldUpdateOperationsInput | string
    codeHash?: StringFieldUpdateOperationsInput | string
    newEmail?: NullableStringFieldUpdateOperationsInput | string | null
    attempts?: IntFieldUpdateOperationsInput | number
    expiresAt?: DateTimeFieldUpdateOperationsInput | Date | string
    consumedAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    sentVia?: StringFieldUpdateOperationsInput | string
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type EmailCodeCreateManyInput = {
    id?: string
    userId: string
    purpose: string
    codeHash: string
    newEmail?: string | null
    attempts?: number
    expiresAt: Date | string
    consumedAt?: Date | string | null
    sentVia?: string
    createdAt?: Date | string
  }

  export type EmailCodeUpdateManyMutationInput = {
    id?: StringFieldUpdateOperationsInput | string
    userId?: StringFieldUpdateOperationsInput | string
    purpose?: StringFieldUpdateOperationsInput | string
    codeHash?: StringFieldUpdateOperationsInput | string
    newEmail?: NullableStringFieldUpdateOperationsInput | string | null
    attempts?: IntFieldUpdateOperationsInput | number
    expiresAt?: DateTimeFieldUpdateOperationsInput | Date | string
    consumedAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    sentVia?: StringFieldUpdateOperationsInput | string
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type EmailCodeUncheckedUpdateManyInput = {
    id?: StringFieldUpdateOperationsInput | string
    userId?: StringFieldUpdateOperationsInput | string
    purpose?: StringFieldUpdateOperationsInput | string
    codeHash?: StringFieldUpdateOperationsInput | string
    newEmail?: NullableStringFieldUpdateOperationsInput | string | null
    attempts?: IntFieldUpdateOperationsInput | number
    expiresAt?: DateTimeFieldUpdateOperationsInput | Date | string
    consumedAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    sentVia?: StringFieldUpdateOperationsInput | string
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type AccountDeletionCreateInput = {
    userId: string
    requestedAt?: Date | string
  }

  export type AccountDeletionUncheckedCreateInput = {
    userId: string
    requestedAt?: Date | string
  }

  export type AccountDeletionUpdateInput = {
    userId?: StringFieldUpdateOperationsInput | string
    requestedAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type AccountDeletionUncheckedUpdateInput = {
    userId?: StringFieldUpdateOperationsInput | string
    requestedAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type AccountDeletionCreateManyInput = {
    userId: string
    requestedAt?: Date | string
  }

  export type AccountDeletionUpdateManyMutationInput = {
    userId?: StringFieldUpdateOperationsInput | string
    requestedAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type AccountDeletionUncheckedUpdateManyInput = {
    userId?: StringFieldUpdateOperationsInput | string
    requestedAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type AccountPlanCreateInput = {
    limitsId: string
    plan: $Enums.PlanCode
    endsAt?: Date | string | null
    seenAt?: Date | string | null
  }

  export type AccountPlanUncheckedCreateInput = {
    limitsId: string
    plan: $Enums.PlanCode
    endsAt?: Date | string | null
    seenAt?: Date | string | null
  }

  export type AccountPlanUpdateInput = {
    limitsId?: StringFieldUpdateOperationsInput | string
    plan?: EnumPlanCodeFieldUpdateOperationsInput | $Enums.PlanCode
    endsAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    seenAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
  }

  export type AccountPlanUncheckedUpdateInput = {
    limitsId?: StringFieldUpdateOperationsInput | string
    plan?: EnumPlanCodeFieldUpdateOperationsInput | $Enums.PlanCode
    endsAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    seenAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
  }

  export type AccountPlanCreateManyInput = {
    limitsId: string
    plan: $Enums.PlanCode
    endsAt?: Date | string | null
    seenAt?: Date | string | null
  }

  export type AccountPlanUpdateManyMutationInput = {
    limitsId?: StringFieldUpdateOperationsInput | string
    plan?: EnumPlanCodeFieldUpdateOperationsInput | $Enums.PlanCode
    endsAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    seenAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
  }

  export type AccountPlanUncheckedUpdateManyInput = {
    limitsId?: StringFieldUpdateOperationsInput | string
    plan?: EnumPlanCodeFieldUpdateOperationsInput | $Enums.PlanCode
    endsAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    seenAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
  }

  export type AccountPlansOrderCreateInput = {
    limitsId: string
    version?: number
    confirmed?: boolean
  }

  export type AccountPlansOrderUncheckedCreateInput = {
    limitsId: string
    version?: number
    confirmed?: boolean
  }

  export type AccountPlansOrderUpdateInput = {
    limitsId?: StringFieldUpdateOperationsInput | string
    version?: IntFieldUpdateOperationsInput | number
    confirmed?: BoolFieldUpdateOperationsInput | boolean
  }

  export type AccountPlansOrderUncheckedUpdateInput = {
    limitsId?: StringFieldUpdateOperationsInput | string
    version?: IntFieldUpdateOperationsInput | number
    confirmed?: BoolFieldUpdateOperationsInput | boolean
  }

  export type AccountPlansOrderCreateManyInput = {
    limitsId: string
    version?: number
    confirmed?: boolean
  }

  export type AccountPlansOrderUpdateManyMutationInput = {
    limitsId?: StringFieldUpdateOperationsInput | string
    version?: IntFieldUpdateOperationsInput | number
    confirmed?: BoolFieldUpdateOperationsInput | boolean
  }

  export type AccountPlansOrderUncheckedUpdateManyInput = {
    limitsId?: StringFieldUpdateOperationsInput | string
    version?: IntFieldUpdateOperationsInput | number
    confirmed?: BoolFieldUpdateOperationsInput | boolean
  }

  export type PlanInvitationCreateInput = {
    id?: string
    code: string
    plan: $Enums.PlanCode
    durationCount: number
    durationUnit: $Enums.DurationUnit
    maxUses: number
    uses?: number
    expiresAt: Date | string
    revokedAt?: Date | string | null
    createdAt?: Date | string
  }

  export type PlanInvitationUncheckedCreateInput = {
    id?: string
    code: string
    plan: $Enums.PlanCode
    durationCount: number
    durationUnit: $Enums.DurationUnit
    maxUses: number
    uses?: number
    expiresAt: Date | string
    revokedAt?: Date | string | null
    createdAt?: Date | string
  }

  export type PlanInvitationUpdateInput = {
    id?: StringFieldUpdateOperationsInput | string
    code?: StringFieldUpdateOperationsInput | string
    plan?: EnumPlanCodeFieldUpdateOperationsInput | $Enums.PlanCode
    durationCount?: IntFieldUpdateOperationsInput | number
    durationUnit?: EnumDurationUnitFieldUpdateOperationsInput | $Enums.DurationUnit
    maxUses?: IntFieldUpdateOperationsInput | number
    uses?: IntFieldUpdateOperationsInput | number
    expiresAt?: DateTimeFieldUpdateOperationsInput | Date | string
    revokedAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type PlanInvitationUncheckedUpdateInput = {
    id?: StringFieldUpdateOperationsInput | string
    code?: StringFieldUpdateOperationsInput | string
    plan?: EnumPlanCodeFieldUpdateOperationsInput | $Enums.PlanCode
    durationCount?: IntFieldUpdateOperationsInput | number
    durationUnit?: EnumDurationUnitFieldUpdateOperationsInput | $Enums.DurationUnit
    maxUses?: IntFieldUpdateOperationsInput | number
    uses?: IntFieldUpdateOperationsInput | number
    expiresAt?: DateTimeFieldUpdateOperationsInput | Date | string
    revokedAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type PlanInvitationCreateManyInput = {
    id?: string
    code: string
    plan: $Enums.PlanCode
    durationCount: number
    durationUnit: $Enums.DurationUnit
    maxUses: number
    uses?: number
    expiresAt: Date | string
    revokedAt?: Date | string | null
    createdAt?: Date | string
  }

  export type PlanInvitationUpdateManyMutationInput = {
    id?: StringFieldUpdateOperationsInput | string
    code?: StringFieldUpdateOperationsInput | string
    plan?: EnumPlanCodeFieldUpdateOperationsInput | $Enums.PlanCode
    durationCount?: IntFieldUpdateOperationsInput | number
    durationUnit?: EnumDurationUnitFieldUpdateOperationsInput | $Enums.DurationUnit
    maxUses?: IntFieldUpdateOperationsInput | number
    uses?: IntFieldUpdateOperationsInput | number
    expiresAt?: DateTimeFieldUpdateOperationsInput | Date | string
    revokedAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type PlanInvitationUncheckedUpdateManyInput = {
    id?: StringFieldUpdateOperationsInput | string
    code?: StringFieldUpdateOperationsInput | string
    plan?: EnumPlanCodeFieldUpdateOperationsInput | $Enums.PlanCode
    durationCount?: IntFieldUpdateOperationsInput | number
    durationUnit?: EnumDurationUnitFieldUpdateOperationsInput | $Enums.DurationUnit
    maxUses?: IntFieldUpdateOperationsInput | number
    uses?: IntFieldUpdateOperationsInput | number
    expiresAt?: DateTimeFieldUpdateOperationsInput | Date | string
    revokedAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type PlanInvitationUseCreateInput = {
    invitationId: string
    limitsId: string
    usedAt?: Date | string
  }

  export type PlanInvitationUseUncheckedCreateInput = {
    invitationId: string
    limitsId: string
    usedAt?: Date | string
  }

  export type PlanInvitationUseUpdateInput = {
    invitationId?: StringFieldUpdateOperationsInput | string
    limitsId?: StringFieldUpdateOperationsInput | string
    usedAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type PlanInvitationUseUncheckedUpdateInput = {
    invitationId?: StringFieldUpdateOperationsInput | string
    limitsId?: StringFieldUpdateOperationsInput | string
    usedAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type PlanInvitationUseCreateManyInput = {
    invitationId: string
    limitsId: string
    usedAt?: Date | string
  }

  export type PlanInvitationUseUpdateManyMutationInput = {
    invitationId?: StringFieldUpdateOperationsInput | string
    limitsId?: StringFieldUpdateOperationsInput | string
    usedAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type PlanInvitationUseUncheckedUpdateManyInput = {
    invitationId?: StringFieldUpdateOperationsInput | string
    limitsId?: StringFieldUpdateOperationsInput | string
    usedAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type PlanRequestCreateInput = {
    id?: string
    userId: string
    plan: $Enums.PlanCode
    priceCents: number
    source: $Enums.PlanRequestSource
    createdAt?: Date | string
    closedAt?: Date | string | null
  }

  export type PlanRequestUncheckedCreateInput = {
    id?: string
    userId: string
    plan: $Enums.PlanCode
    priceCents: number
    source: $Enums.PlanRequestSource
    createdAt?: Date | string
    closedAt?: Date | string | null
  }

  export type PlanRequestUpdateInput = {
    id?: StringFieldUpdateOperationsInput | string
    userId?: StringFieldUpdateOperationsInput | string
    plan?: EnumPlanCodeFieldUpdateOperationsInput | $Enums.PlanCode
    priceCents?: IntFieldUpdateOperationsInput | number
    source?: EnumPlanRequestSourceFieldUpdateOperationsInput | $Enums.PlanRequestSource
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    closedAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
  }

  export type PlanRequestUncheckedUpdateInput = {
    id?: StringFieldUpdateOperationsInput | string
    userId?: StringFieldUpdateOperationsInput | string
    plan?: EnumPlanCodeFieldUpdateOperationsInput | $Enums.PlanCode
    priceCents?: IntFieldUpdateOperationsInput | number
    source?: EnumPlanRequestSourceFieldUpdateOperationsInput | $Enums.PlanRequestSource
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    closedAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
  }

  export type PlanRequestCreateManyInput = {
    id?: string
    userId: string
    plan: $Enums.PlanCode
    priceCents: number
    source: $Enums.PlanRequestSource
    createdAt?: Date | string
    closedAt?: Date | string | null
  }

  export type PlanRequestUpdateManyMutationInput = {
    id?: StringFieldUpdateOperationsInput | string
    userId?: StringFieldUpdateOperationsInput | string
    plan?: EnumPlanCodeFieldUpdateOperationsInput | $Enums.PlanCode
    priceCents?: IntFieldUpdateOperationsInput | number
    source?: EnumPlanRequestSourceFieldUpdateOperationsInput | $Enums.PlanRequestSource
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    closedAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
  }

  export type PlanRequestUncheckedUpdateManyInput = {
    id?: StringFieldUpdateOperationsInput | string
    userId?: StringFieldUpdateOperationsInput | string
    plan?: EnumPlanCodeFieldUpdateOperationsInput | $Enums.PlanCode
    priceCents?: IntFieldUpdateOperationsInput | number
    source?: EnumPlanRequestSourceFieldUpdateOperationsInput | $Enums.PlanRequestSource
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    closedAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
  }

  export type BusinessRequestCreateInput = {
    id?: string
    name: string
    email: string
    company: string
    website?: string | null
    position?: string | null
    plan?: $Enums.PlanCode | null
    priceCents?: number | null
    tasks?: BusinessRequestCreatetasksInput | $Enums.BusinessTask[]
    comment?: string | null
    language: string
    createdAt?: Date | string
    answeredAt?: Date | string | null
  }

  export type BusinessRequestUncheckedCreateInput = {
    id?: string
    name: string
    email: string
    company: string
    website?: string | null
    position?: string | null
    plan?: $Enums.PlanCode | null
    priceCents?: number | null
    tasks?: BusinessRequestCreatetasksInput | $Enums.BusinessTask[]
    comment?: string | null
    language: string
    createdAt?: Date | string
    answeredAt?: Date | string | null
  }

  export type BusinessRequestUpdateInput = {
    id?: StringFieldUpdateOperationsInput | string
    name?: StringFieldUpdateOperationsInput | string
    email?: StringFieldUpdateOperationsInput | string
    company?: StringFieldUpdateOperationsInput | string
    website?: NullableStringFieldUpdateOperationsInput | string | null
    position?: NullableStringFieldUpdateOperationsInput | string | null
    plan?: NullableEnumPlanCodeFieldUpdateOperationsInput | $Enums.PlanCode | null
    priceCents?: NullableIntFieldUpdateOperationsInput | number | null
    tasks?: BusinessRequestUpdatetasksInput | $Enums.BusinessTask[]
    comment?: NullableStringFieldUpdateOperationsInput | string | null
    language?: StringFieldUpdateOperationsInput | string
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    answeredAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
  }

  export type BusinessRequestUncheckedUpdateInput = {
    id?: StringFieldUpdateOperationsInput | string
    name?: StringFieldUpdateOperationsInput | string
    email?: StringFieldUpdateOperationsInput | string
    company?: StringFieldUpdateOperationsInput | string
    website?: NullableStringFieldUpdateOperationsInput | string | null
    position?: NullableStringFieldUpdateOperationsInput | string | null
    plan?: NullableEnumPlanCodeFieldUpdateOperationsInput | $Enums.PlanCode | null
    priceCents?: NullableIntFieldUpdateOperationsInput | number | null
    tasks?: BusinessRequestUpdatetasksInput | $Enums.BusinessTask[]
    comment?: NullableStringFieldUpdateOperationsInput | string | null
    language?: StringFieldUpdateOperationsInput | string
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    answeredAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
  }

  export type BusinessRequestCreateManyInput = {
    id?: string
    name: string
    email: string
    company: string
    website?: string | null
    position?: string | null
    plan?: $Enums.PlanCode | null
    priceCents?: number | null
    tasks?: BusinessRequestCreatetasksInput | $Enums.BusinessTask[]
    comment?: string | null
    language: string
    createdAt?: Date | string
    answeredAt?: Date | string | null
  }

  export type BusinessRequestUpdateManyMutationInput = {
    id?: StringFieldUpdateOperationsInput | string
    name?: StringFieldUpdateOperationsInput | string
    email?: StringFieldUpdateOperationsInput | string
    company?: StringFieldUpdateOperationsInput | string
    website?: NullableStringFieldUpdateOperationsInput | string | null
    position?: NullableStringFieldUpdateOperationsInput | string | null
    plan?: NullableEnumPlanCodeFieldUpdateOperationsInput | $Enums.PlanCode | null
    priceCents?: NullableIntFieldUpdateOperationsInput | number | null
    tasks?: BusinessRequestUpdatetasksInput | $Enums.BusinessTask[]
    comment?: NullableStringFieldUpdateOperationsInput | string | null
    language?: StringFieldUpdateOperationsInput | string
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    answeredAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
  }

  export type BusinessRequestUncheckedUpdateManyInput = {
    id?: StringFieldUpdateOperationsInput | string
    name?: StringFieldUpdateOperationsInput | string
    email?: StringFieldUpdateOperationsInput | string
    company?: StringFieldUpdateOperationsInput | string
    website?: NullableStringFieldUpdateOperationsInput | string | null
    position?: NullableStringFieldUpdateOperationsInput | string | null
    plan?: NullableEnumPlanCodeFieldUpdateOperationsInput | $Enums.PlanCode | null
    priceCents?: NullableIntFieldUpdateOperationsInput | number | null
    tasks?: BusinessRequestUpdatetasksInput | $Enums.BusinessTask[]
    comment?: NullableStringFieldUpdateOperationsInput | string | null
    language?: StringFieldUpdateOperationsInput | string
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    answeredAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
  }

  export type FeedbackCreateInput = {
    id?: string
    userId: string
    type: $Enums.FeedbackType
    text?: string | null
    page: string
    language: string
    browser: string
    viewport: string
    version: string
    createdAt?: Date | string
    fixedAt?: Date | string | null
  }

  export type FeedbackUncheckedCreateInput = {
    id?: string
    userId: string
    type: $Enums.FeedbackType
    text?: string | null
    page: string
    language: string
    browser: string
    viewport: string
    version: string
    createdAt?: Date | string
    fixedAt?: Date | string | null
  }

  export type FeedbackUpdateInput = {
    id?: StringFieldUpdateOperationsInput | string
    userId?: StringFieldUpdateOperationsInput | string
    type?: EnumFeedbackTypeFieldUpdateOperationsInput | $Enums.FeedbackType
    text?: NullableStringFieldUpdateOperationsInput | string | null
    page?: StringFieldUpdateOperationsInput | string
    language?: StringFieldUpdateOperationsInput | string
    browser?: StringFieldUpdateOperationsInput | string
    viewport?: StringFieldUpdateOperationsInput | string
    version?: StringFieldUpdateOperationsInput | string
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    fixedAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
  }

  export type FeedbackUncheckedUpdateInput = {
    id?: StringFieldUpdateOperationsInput | string
    userId?: StringFieldUpdateOperationsInput | string
    type?: EnumFeedbackTypeFieldUpdateOperationsInput | $Enums.FeedbackType
    text?: NullableStringFieldUpdateOperationsInput | string | null
    page?: StringFieldUpdateOperationsInput | string
    language?: StringFieldUpdateOperationsInput | string
    browser?: StringFieldUpdateOperationsInput | string
    viewport?: StringFieldUpdateOperationsInput | string
    version?: StringFieldUpdateOperationsInput | string
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    fixedAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
  }

  export type FeedbackCreateManyInput = {
    id?: string
    userId: string
    type: $Enums.FeedbackType
    text?: string | null
    page: string
    language: string
    browser: string
    viewport: string
    version: string
    createdAt?: Date | string
    fixedAt?: Date | string | null
  }

  export type FeedbackUpdateManyMutationInput = {
    id?: StringFieldUpdateOperationsInput | string
    userId?: StringFieldUpdateOperationsInput | string
    type?: EnumFeedbackTypeFieldUpdateOperationsInput | $Enums.FeedbackType
    text?: NullableStringFieldUpdateOperationsInput | string | null
    page?: StringFieldUpdateOperationsInput | string
    language?: StringFieldUpdateOperationsInput | string
    browser?: StringFieldUpdateOperationsInput | string
    viewport?: StringFieldUpdateOperationsInput | string
    version?: StringFieldUpdateOperationsInput | string
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    fixedAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
  }

  export type FeedbackUncheckedUpdateManyInput = {
    id?: StringFieldUpdateOperationsInput | string
    userId?: StringFieldUpdateOperationsInput | string
    type?: EnumFeedbackTypeFieldUpdateOperationsInput | $Enums.FeedbackType
    text?: NullableStringFieldUpdateOperationsInput | string | null
    page?: StringFieldUpdateOperationsInput | string
    language?: StringFieldUpdateOperationsInput | string
    browser?: StringFieldUpdateOperationsInput | string
    viewport?: StringFieldUpdateOperationsInput | string
    version?: StringFieldUpdateOperationsInput | string
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    fixedAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
  }

  export type StringFilter<$PrismaModel = never> = {
    equals?: string | StringFieldRefInput<$PrismaModel>
    in?: string[] | ListStringFieldRefInput<$PrismaModel>
    notIn?: string[] | ListStringFieldRefInput<$PrismaModel>
    lt?: string | StringFieldRefInput<$PrismaModel>
    lte?: string | StringFieldRefInput<$PrismaModel>
    gt?: string | StringFieldRefInput<$PrismaModel>
    gte?: string | StringFieldRefInput<$PrismaModel>
    contains?: string | StringFieldRefInput<$PrismaModel>
    startsWith?: string | StringFieldRefInput<$PrismaModel>
    endsWith?: string | StringFieldRefInput<$PrismaModel>
    mode?: QueryMode
    not?: NestedStringFilter<$PrismaModel> | string
  }

  export type StringNullableFilter<$PrismaModel = never> = {
    equals?: string | StringFieldRefInput<$PrismaModel> | null
    in?: string[] | ListStringFieldRefInput<$PrismaModel> | null
    notIn?: string[] | ListStringFieldRefInput<$PrismaModel> | null
    lt?: string | StringFieldRefInput<$PrismaModel>
    lte?: string | StringFieldRefInput<$PrismaModel>
    gt?: string | StringFieldRefInput<$PrismaModel>
    gte?: string | StringFieldRefInput<$PrismaModel>
    contains?: string | StringFieldRefInput<$PrismaModel>
    startsWith?: string | StringFieldRefInput<$PrismaModel>
    endsWith?: string | StringFieldRefInput<$PrismaModel>
    mode?: QueryMode
    not?: NestedStringNullableFilter<$PrismaModel> | string | null
  }

  export type DateTimeNullableFilter<$PrismaModel = never> = {
    equals?: Date | string | DateTimeFieldRefInput<$PrismaModel> | null
    in?: Date[] | string[] | ListDateTimeFieldRefInput<$PrismaModel> | null
    notIn?: Date[] | string[] | ListDateTimeFieldRefInput<$PrismaModel> | null
    lt?: Date | string | DateTimeFieldRefInput<$PrismaModel>
    lte?: Date | string | DateTimeFieldRefInput<$PrismaModel>
    gt?: Date | string | DateTimeFieldRefInput<$PrismaModel>
    gte?: Date | string | DateTimeFieldRefInput<$PrismaModel>
    not?: NestedDateTimeNullableFilter<$PrismaModel> | Date | string | null
  }

  export type EnumRoleFilter<$PrismaModel = never> = {
    equals?: $Enums.Role | EnumRoleFieldRefInput<$PrismaModel>
    in?: $Enums.Role[] | ListEnumRoleFieldRefInput<$PrismaModel>
    notIn?: $Enums.Role[] | ListEnumRoleFieldRefInput<$PrismaModel>
    not?: NestedEnumRoleFilter<$PrismaModel> | $Enums.Role
  }

  export type EnumFeatureNullableListFilter<$PrismaModel = never> = {
    equals?: $Enums.Feature[] | ListEnumFeatureFieldRefInput<$PrismaModel> | null
    has?: $Enums.Feature | EnumFeatureFieldRefInput<$PrismaModel> | null
    hasEvery?: $Enums.Feature[] | ListEnumFeatureFieldRefInput<$PrismaModel>
    hasSome?: $Enums.Feature[] | ListEnumFeatureFieldRefInput<$PrismaModel>
    isEmpty?: boolean
  }

  export type DateTimeFilter<$PrismaModel = never> = {
    equals?: Date | string | DateTimeFieldRefInput<$PrismaModel>
    in?: Date[] | string[] | ListDateTimeFieldRefInput<$PrismaModel>
    notIn?: Date[] | string[] | ListDateTimeFieldRefInput<$PrismaModel>
    lt?: Date | string | DateTimeFieldRefInput<$PrismaModel>
    lte?: Date | string | DateTimeFieldRefInput<$PrismaModel>
    gt?: Date | string | DateTimeFieldRefInput<$PrismaModel>
    gte?: Date | string | DateTimeFieldRefInput<$PrismaModel>
    not?: NestedDateTimeFilter<$PrismaModel> | Date | string
  }

  export type SortOrderInput = {
    sort: SortOrder
    nulls?: NullsOrder
  }

  export type UserCountOrderByAggregateInput = {
    id?: SortOrder
    name?: SortOrder
    email?: SortOrder
    emailVerified?: SortOrder
    emailChangedAt?: SortOrder
    passwordHash?: SortOrder
    deletedAt?: SortOrder
    emailHash?: SortOrder
    limitsId?: SortOrder
    role?: SortOrder
    features?: SortOrder
    sharingBlockedAt?: SortOrder
    companyId?: SortOrder
    employeeId?: SortOrder
    deactivatedAt?: SortOrder
    createdAt?: SortOrder
    updatedAt?: SortOrder
  }

  export type UserMaxOrderByAggregateInput = {
    id?: SortOrder
    name?: SortOrder
    email?: SortOrder
    emailVerified?: SortOrder
    emailChangedAt?: SortOrder
    passwordHash?: SortOrder
    deletedAt?: SortOrder
    emailHash?: SortOrder
    limitsId?: SortOrder
    role?: SortOrder
    sharingBlockedAt?: SortOrder
    companyId?: SortOrder
    employeeId?: SortOrder
    deactivatedAt?: SortOrder
    createdAt?: SortOrder
    updatedAt?: SortOrder
  }

  export type UserMinOrderByAggregateInput = {
    id?: SortOrder
    name?: SortOrder
    email?: SortOrder
    emailVerified?: SortOrder
    emailChangedAt?: SortOrder
    passwordHash?: SortOrder
    deletedAt?: SortOrder
    emailHash?: SortOrder
    limitsId?: SortOrder
    role?: SortOrder
    sharingBlockedAt?: SortOrder
    companyId?: SortOrder
    employeeId?: SortOrder
    deactivatedAt?: SortOrder
    createdAt?: SortOrder
    updatedAt?: SortOrder
  }

  export type StringWithAggregatesFilter<$PrismaModel = never> = {
    equals?: string | StringFieldRefInput<$PrismaModel>
    in?: string[] | ListStringFieldRefInput<$PrismaModel>
    notIn?: string[] | ListStringFieldRefInput<$PrismaModel>
    lt?: string | StringFieldRefInput<$PrismaModel>
    lte?: string | StringFieldRefInput<$PrismaModel>
    gt?: string | StringFieldRefInput<$PrismaModel>
    gte?: string | StringFieldRefInput<$PrismaModel>
    contains?: string | StringFieldRefInput<$PrismaModel>
    startsWith?: string | StringFieldRefInput<$PrismaModel>
    endsWith?: string | StringFieldRefInput<$PrismaModel>
    mode?: QueryMode
    not?: NestedStringWithAggregatesFilter<$PrismaModel> | string
    _count?: NestedIntFilter<$PrismaModel>
    _min?: NestedStringFilter<$PrismaModel>
    _max?: NestedStringFilter<$PrismaModel>
  }

  export type StringNullableWithAggregatesFilter<$PrismaModel = never> = {
    equals?: string | StringFieldRefInput<$PrismaModel> | null
    in?: string[] | ListStringFieldRefInput<$PrismaModel> | null
    notIn?: string[] | ListStringFieldRefInput<$PrismaModel> | null
    lt?: string | StringFieldRefInput<$PrismaModel>
    lte?: string | StringFieldRefInput<$PrismaModel>
    gt?: string | StringFieldRefInput<$PrismaModel>
    gte?: string | StringFieldRefInput<$PrismaModel>
    contains?: string | StringFieldRefInput<$PrismaModel>
    startsWith?: string | StringFieldRefInput<$PrismaModel>
    endsWith?: string | StringFieldRefInput<$PrismaModel>
    mode?: QueryMode
    not?: NestedStringNullableWithAggregatesFilter<$PrismaModel> | string | null
    _count?: NestedIntNullableFilter<$PrismaModel>
    _min?: NestedStringNullableFilter<$PrismaModel>
    _max?: NestedStringNullableFilter<$PrismaModel>
  }

  export type DateTimeNullableWithAggregatesFilter<$PrismaModel = never> = {
    equals?: Date | string | DateTimeFieldRefInput<$PrismaModel> | null
    in?: Date[] | string[] | ListDateTimeFieldRefInput<$PrismaModel> | null
    notIn?: Date[] | string[] | ListDateTimeFieldRefInput<$PrismaModel> | null
    lt?: Date | string | DateTimeFieldRefInput<$PrismaModel>
    lte?: Date | string | DateTimeFieldRefInput<$PrismaModel>
    gt?: Date | string | DateTimeFieldRefInput<$PrismaModel>
    gte?: Date | string | DateTimeFieldRefInput<$PrismaModel>
    not?: NestedDateTimeNullableWithAggregatesFilter<$PrismaModel> | Date | string | null
    _count?: NestedIntNullableFilter<$PrismaModel>
    _min?: NestedDateTimeNullableFilter<$PrismaModel>
    _max?: NestedDateTimeNullableFilter<$PrismaModel>
  }

  export type EnumRoleWithAggregatesFilter<$PrismaModel = never> = {
    equals?: $Enums.Role | EnumRoleFieldRefInput<$PrismaModel>
    in?: $Enums.Role[] | ListEnumRoleFieldRefInput<$PrismaModel>
    notIn?: $Enums.Role[] | ListEnumRoleFieldRefInput<$PrismaModel>
    not?: NestedEnumRoleWithAggregatesFilter<$PrismaModel> | $Enums.Role
    _count?: NestedIntFilter<$PrismaModel>
    _min?: NestedEnumRoleFilter<$PrismaModel>
    _max?: NestedEnumRoleFilter<$PrismaModel>
  }

  export type DateTimeWithAggregatesFilter<$PrismaModel = never> = {
    equals?: Date | string | DateTimeFieldRefInput<$PrismaModel>
    in?: Date[] | string[] | ListDateTimeFieldRefInput<$PrismaModel>
    notIn?: Date[] | string[] | ListDateTimeFieldRefInput<$PrismaModel>
    lt?: Date | string | DateTimeFieldRefInput<$PrismaModel>
    lte?: Date | string | DateTimeFieldRefInput<$PrismaModel>
    gt?: Date | string | DateTimeFieldRefInput<$PrismaModel>
    gte?: Date | string | DateTimeFieldRefInput<$PrismaModel>
    not?: NestedDateTimeWithAggregatesFilter<$PrismaModel> | Date | string
    _count?: NestedIntFilter<$PrismaModel>
    _min?: NestedDateTimeFilter<$PrismaModel>
    _max?: NestedDateTimeFilter<$PrismaModel>
  }

  export type CompanyCountOrderByAggregateInput = {
    id?: SortOrder
    ownerId?: SortOrder
  }

  export type CompanyMaxOrderByAggregateInput = {
    id?: SortOrder
    ownerId?: SortOrder
  }

  export type CompanyMinOrderByAggregateInput = {
    id?: SortOrder
    ownerId?: SortOrder
  }

  export type CompanyInvitationCountOrderByAggregateInput = {
    id?: SortOrder
    codeHash?: SortOrder
    companyId?: SortOrder
    companyName?: SortOrder
    employeeId?: SortOrder
    name?: SortOrder
    email?: SortOrder
    limitsId?: SortOrder
    emailHash?: SortOrder
    expiresAt?: SortOrder
    acceptedAt?: SortOrder
    revokedAt?: SortOrder
    createdAt?: SortOrder
  }

  export type CompanyInvitationMaxOrderByAggregateInput = {
    id?: SortOrder
    codeHash?: SortOrder
    companyId?: SortOrder
    companyName?: SortOrder
    employeeId?: SortOrder
    name?: SortOrder
    email?: SortOrder
    limitsId?: SortOrder
    emailHash?: SortOrder
    expiresAt?: SortOrder
    acceptedAt?: SortOrder
    revokedAt?: SortOrder
    createdAt?: SortOrder
  }

  export type CompanyInvitationMinOrderByAggregateInput = {
    id?: SortOrder
    codeHash?: SortOrder
    companyId?: SortOrder
    companyName?: SortOrder
    employeeId?: SortOrder
    name?: SortOrder
    email?: SortOrder
    limitsId?: SortOrder
    emailHash?: SortOrder
    expiresAt?: SortOrder
    acceptedAt?: SortOrder
    revokedAt?: SortOrder
    createdAt?: SortOrder
  }

  export type IntFilter<$PrismaModel = never> = {
    equals?: number | IntFieldRefInput<$PrismaModel>
    in?: number[] | ListIntFieldRefInput<$PrismaModel>
    notIn?: number[] | ListIntFieldRefInput<$PrismaModel>
    lt?: number | IntFieldRefInput<$PrismaModel>
    lte?: number | IntFieldRefInput<$PrismaModel>
    gt?: number | IntFieldRefInput<$PrismaModel>
    gte?: number | IntFieldRefInput<$PrismaModel>
    not?: NestedIntFilter<$PrismaModel> | number
  }

  export type UnconfirmedAccountsCountOrderByAggregateInput = {
    day?: SortOrder
    count?: SortOrder
  }

  export type UnconfirmedAccountsAvgOrderByAggregateInput = {
    count?: SortOrder
  }

  export type UnconfirmedAccountsMaxOrderByAggregateInput = {
    day?: SortOrder
    count?: SortOrder
  }

  export type UnconfirmedAccountsMinOrderByAggregateInput = {
    day?: SortOrder
    count?: SortOrder
  }

  export type UnconfirmedAccountsSumOrderByAggregateInput = {
    count?: SortOrder
  }

  export type IntWithAggregatesFilter<$PrismaModel = never> = {
    equals?: number | IntFieldRefInput<$PrismaModel>
    in?: number[] | ListIntFieldRefInput<$PrismaModel>
    notIn?: number[] | ListIntFieldRefInput<$PrismaModel>
    lt?: number | IntFieldRefInput<$PrismaModel>
    lte?: number | IntFieldRefInput<$PrismaModel>
    gt?: number | IntFieldRefInput<$PrismaModel>
    gte?: number | IntFieldRefInput<$PrismaModel>
    not?: NestedIntWithAggregatesFilter<$PrismaModel> | number
    _count?: NestedIntFilter<$PrismaModel>
    _avg?: NestedFloatFilter<$PrismaModel>
    _sum?: NestedIntFilter<$PrismaModel>
    _min?: NestedIntFilter<$PrismaModel>
    _max?: NestedIntFilter<$PrismaModel>
  }

  export type BoolFilter<$PrismaModel = never> = {
    equals?: boolean | BooleanFieldRefInput<$PrismaModel>
    not?: NestedBoolFilter<$PrismaModel> | boolean
  }

  export type RefreshTokenCountOrderByAggregateInput = {
    id?: SortOrder
    tokenHash?: SortOrder
    userId?: SortOrder
    expiresAt?: SortOrder
    revokedAt?: SortOrder
    persistent?: SortOrder
    createdAt?: SortOrder
  }

  export type RefreshTokenMaxOrderByAggregateInput = {
    id?: SortOrder
    tokenHash?: SortOrder
    userId?: SortOrder
    expiresAt?: SortOrder
    revokedAt?: SortOrder
    persistent?: SortOrder
    createdAt?: SortOrder
  }

  export type RefreshTokenMinOrderByAggregateInput = {
    id?: SortOrder
    tokenHash?: SortOrder
    userId?: SortOrder
    expiresAt?: SortOrder
    revokedAt?: SortOrder
    persistent?: SortOrder
    createdAt?: SortOrder
  }

  export type BoolWithAggregatesFilter<$PrismaModel = never> = {
    equals?: boolean | BooleanFieldRefInput<$PrismaModel>
    not?: NestedBoolWithAggregatesFilter<$PrismaModel> | boolean
    _count?: NestedIntFilter<$PrismaModel>
    _min?: NestedBoolFilter<$PrismaModel>
    _max?: NestedBoolFilter<$PrismaModel>
  }

  export type EmailCodeCountOrderByAggregateInput = {
    id?: SortOrder
    userId?: SortOrder
    purpose?: SortOrder
    codeHash?: SortOrder
    newEmail?: SortOrder
    attempts?: SortOrder
    expiresAt?: SortOrder
    consumedAt?: SortOrder
    sentVia?: SortOrder
    createdAt?: SortOrder
  }

  export type EmailCodeAvgOrderByAggregateInput = {
    attempts?: SortOrder
  }

  export type EmailCodeMaxOrderByAggregateInput = {
    id?: SortOrder
    userId?: SortOrder
    purpose?: SortOrder
    codeHash?: SortOrder
    newEmail?: SortOrder
    attempts?: SortOrder
    expiresAt?: SortOrder
    consumedAt?: SortOrder
    sentVia?: SortOrder
    createdAt?: SortOrder
  }

  export type EmailCodeMinOrderByAggregateInput = {
    id?: SortOrder
    userId?: SortOrder
    purpose?: SortOrder
    codeHash?: SortOrder
    newEmail?: SortOrder
    attempts?: SortOrder
    expiresAt?: SortOrder
    consumedAt?: SortOrder
    sentVia?: SortOrder
    createdAt?: SortOrder
  }

  export type EmailCodeSumOrderByAggregateInput = {
    attempts?: SortOrder
  }

  export type AccountDeletionCountOrderByAggregateInput = {
    userId?: SortOrder
    requestedAt?: SortOrder
  }

  export type AccountDeletionMaxOrderByAggregateInput = {
    userId?: SortOrder
    requestedAt?: SortOrder
  }

  export type AccountDeletionMinOrderByAggregateInput = {
    userId?: SortOrder
    requestedAt?: SortOrder
  }

  export type EnumPlanCodeFilter<$PrismaModel = never> = {
    equals?: $Enums.PlanCode | EnumPlanCodeFieldRefInput<$PrismaModel>
    in?: $Enums.PlanCode[] | ListEnumPlanCodeFieldRefInput<$PrismaModel>
    notIn?: $Enums.PlanCode[] | ListEnumPlanCodeFieldRefInput<$PrismaModel>
    not?: NestedEnumPlanCodeFilter<$PrismaModel> | $Enums.PlanCode
  }

  export type AccountPlanLimitsIdPlanCompoundUniqueInput = {
    limitsId: string
    plan: $Enums.PlanCode
  }

  export type AccountPlanCountOrderByAggregateInput = {
    limitsId?: SortOrder
    plan?: SortOrder
    endsAt?: SortOrder
    seenAt?: SortOrder
  }

  export type AccountPlanMaxOrderByAggregateInput = {
    limitsId?: SortOrder
    plan?: SortOrder
    endsAt?: SortOrder
    seenAt?: SortOrder
  }

  export type AccountPlanMinOrderByAggregateInput = {
    limitsId?: SortOrder
    plan?: SortOrder
    endsAt?: SortOrder
    seenAt?: SortOrder
  }

  export type EnumPlanCodeWithAggregatesFilter<$PrismaModel = never> = {
    equals?: $Enums.PlanCode | EnumPlanCodeFieldRefInput<$PrismaModel>
    in?: $Enums.PlanCode[] | ListEnumPlanCodeFieldRefInput<$PrismaModel>
    notIn?: $Enums.PlanCode[] | ListEnumPlanCodeFieldRefInput<$PrismaModel>
    not?: NestedEnumPlanCodeWithAggregatesFilter<$PrismaModel> | $Enums.PlanCode
    _count?: NestedIntFilter<$PrismaModel>
    _min?: NestedEnumPlanCodeFilter<$PrismaModel>
    _max?: NestedEnumPlanCodeFilter<$PrismaModel>
  }

  export type AccountPlansOrderCountOrderByAggregateInput = {
    limitsId?: SortOrder
    version?: SortOrder
    confirmed?: SortOrder
  }

  export type AccountPlansOrderAvgOrderByAggregateInput = {
    version?: SortOrder
  }

  export type AccountPlansOrderMaxOrderByAggregateInput = {
    limitsId?: SortOrder
    version?: SortOrder
    confirmed?: SortOrder
  }

  export type AccountPlansOrderMinOrderByAggregateInput = {
    limitsId?: SortOrder
    version?: SortOrder
    confirmed?: SortOrder
  }

  export type AccountPlansOrderSumOrderByAggregateInput = {
    version?: SortOrder
  }

  export type EnumDurationUnitFilter<$PrismaModel = never> = {
    equals?: $Enums.DurationUnit | EnumDurationUnitFieldRefInput<$PrismaModel>
    in?: $Enums.DurationUnit[] | ListEnumDurationUnitFieldRefInput<$PrismaModel>
    notIn?: $Enums.DurationUnit[] | ListEnumDurationUnitFieldRefInput<$PrismaModel>
    not?: NestedEnumDurationUnitFilter<$PrismaModel> | $Enums.DurationUnit
  }

  export type PlanInvitationCountOrderByAggregateInput = {
    id?: SortOrder
    code?: SortOrder
    plan?: SortOrder
    durationCount?: SortOrder
    durationUnit?: SortOrder
    maxUses?: SortOrder
    uses?: SortOrder
    expiresAt?: SortOrder
    revokedAt?: SortOrder
    createdAt?: SortOrder
  }

  export type PlanInvitationAvgOrderByAggregateInput = {
    durationCount?: SortOrder
    maxUses?: SortOrder
    uses?: SortOrder
  }

  export type PlanInvitationMaxOrderByAggregateInput = {
    id?: SortOrder
    code?: SortOrder
    plan?: SortOrder
    durationCount?: SortOrder
    durationUnit?: SortOrder
    maxUses?: SortOrder
    uses?: SortOrder
    expiresAt?: SortOrder
    revokedAt?: SortOrder
    createdAt?: SortOrder
  }

  export type PlanInvitationMinOrderByAggregateInput = {
    id?: SortOrder
    code?: SortOrder
    plan?: SortOrder
    durationCount?: SortOrder
    durationUnit?: SortOrder
    maxUses?: SortOrder
    uses?: SortOrder
    expiresAt?: SortOrder
    revokedAt?: SortOrder
    createdAt?: SortOrder
  }

  export type PlanInvitationSumOrderByAggregateInput = {
    durationCount?: SortOrder
    maxUses?: SortOrder
    uses?: SortOrder
  }

  export type EnumDurationUnitWithAggregatesFilter<$PrismaModel = never> = {
    equals?: $Enums.DurationUnit | EnumDurationUnitFieldRefInput<$PrismaModel>
    in?: $Enums.DurationUnit[] | ListEnumDurationUnitFieldRefInput<$PrismaModel>
    notIn?: $Enums.DurationUnit[] | ListEnumDurationUnitFieldRefInput<$PrismaModel>
    not?: NestedEnumDurationUnitWithAggregatesFilter<$PrismaModel> | $Enums.DurationUnit
    _count?: NestedIntFilter<$PrismaModel>
    _min?: NestedEnumDurationUnitFilter<$PrismaModel>
    _max?: NestedEnumDurationUnitFilter<$PrismaModel>
  }

  export type PlanInvitationUseInvitationIdLimitsIdCompoundUniqueInput = {
    invitationId: string
    limitsId: string
  }

  export type PlanInvitationUseCountOrderByAggregateInput = {
    invitationId?: SortOrder
    limitsId?: SortOrder
    usedAt?: SortOrder
  }

  export type PlanInvitationUseMaxOrderByAggregateInput = {
    invitationId?: SortOrder
    limitsId?: SortOrder
    usedAt?: SortOrder
  }

  export type PlanInvitationUseMinOrderByAggregateInput = {
    invitationId?: SortOrder
    limitsId?: SortOrder
    usedAt?: SortOrder
  }

  export type EnumPlanRequestSourceFilter<$PrismaModel = never> = {
    equals?: $Enums.PlanRequestSource | EnumPlanRequestSourceFieldRefInput<$PrismaModel>
    in?: $Enums.PlanRequestSource[] | ListEnumPlanRequestSourceFieldRefInput<$PrismaModel>
    notIn?: $Enums.PlanRequestSource[] | ListEnumPlanRequestSourceFieldRefInput<$PrismaModel>
    not?: NestedEnumPlanRequestSourceFilter<$PrismaModel> | $Enums.PlanRequestSource
  }

  export type PlanRequestUserIdPlanCompoundUniqueInput = {
    userId: string
    plan: $Enums.PlanCode
  }

  export type PlanRequestCountOrderByAggregateInput = {
    id?: SortOrder
    userId?: SortOrder
    plan?: SortOrder
    priceCents?: SortOrder
    source?: SortOrder
    createdAt?: SortOrder
    closedAt?: SortOrder
  }

  export type PlanRequestAvgOrderByAggregateInput = {
    priceCents?: SortOrder
  }

  export type PlanRequestMaxOrderByAggregateInput = {
    id?: SortOrder
    userId?: SortOrder
    plan?: SortOrder
    priceCents?: SortOrder
    source?: SortOrder
    createdAt?: SortOrder
    closedAt?: SortOrder
  }

  export type PlanRequestMinOrderByAggregateInput = {
    id?: SortOrder
    userId?: SortOrder
    plan?: SortOrder
    priceCents?: SortOrder
    source?: SortOrder
    createdAt?: SortOrder
    closedAt?: SortOrder
  }

  export type PlanRequestSumOrderByAggregateInput = {
    priceCents?: SortOrder
  }

  export type EnumPlanRequestSourceWithAggregatesFilter<$PrismaModel = never> = {
    equals?: $Enums.PlanRequestSource | EnumPlanRequestSourceFieldRefInput<$PrismaModel>
    in?: $Enums.PlanRequestSource[] | ListEnumPlanRequestSourceFieldRefInput<$PrismaModel>
    notIn?: $Enums.PlanRequestSource[] | ListEnumPlanRequestSourceFieldRefInput<$PrismaModel>
    not?: NestedEnumPlanRequestSourceWithAggregatesFilter<$PrismaModel> | $Enums.PlanRequestSource
    _count?: NestedIntFilter<$PrismaModel>
    _min?: NestedEnumPlanRequestSourceFilter<$PrismaModel>
    _max?: NestedEnumPlanRequestSourceFilter<$PrismaModel>
  }

  export type EnumPlanCodeNullableFilter<$PrismaModel = never> = {
    equals?: $Enums.PlanCode | EnumPlanCodeFieldRefInput<$PrismaModel> | null
    in?: $Enums.PlanCode[] | ListEnumPlanCodeFieldRefInput<$PrismaModel> | null
    notIn?: $Enums.PlanCode[] | ListEnumPlanCodeFieldRefInput<$PrismaModel> | null
    not?: NestedEnumPlanCodeNullableFilter<$PrismaModel> | $Enums.PlanCode | null
  }

  export type IntNullableFilter<$PrismaModel = never> = {
    equals?: number | IntFieldRefInput<$PrismaModel> | null
    in?: number[] | ListIntFieldRefInput<$PrismaModel> | null
    notIn?: number[] | ListIntFieldRefInput<$PrismaModel> | null
    lt?: number | IntFieldRefInput<$PrismaModel>
    lte?: number | IntFieldRefInput<$PrismaModel>
    gt?: number | IntFieldRefInput<$PrismaModel>
    gte?: number | IntFieldRefInput<$PrismaModel>
    not?: NestedIntNullableFilter<$PrismaModel> | number | null
  }

  export type EnumBusinessTaskNullableListFilter<$PrismaModel = never> = {
    equals?: $Enums.BusinessTask[] | ListEnumBusinessTaskFieldRefInput<$PrismaModel> | null
    has?: $Enums.BusinessTask | EnumBusinessTaskFieldRefInput<$PrismaModel> | null
    hasEvery?: $Enums.BusinessTask[] | ListEnumBusinessTaskFieldRefInput<$PrismaModel>
    hasSome?: $Enums.BusinessTask[] | ListEnumBusinessTaskFieldRefInput<$PrismaModel>
    isEmpty?: boolean
  }

  export type BusinessRequestCountOrderByAggregateInput = {
    id?: SortOrder
    name?: SortOrder
    email?: SortOrder
    company?: SortOrder
    website?: SortOrder
    position?: SortOrder
    plan?: SortOrder
    priceCents?: SortOrder
    tasks?: SortOrder
    comment?: SortOrder
    language?: SortOrder
    createdAt?: SortOrder
    answeredAt?: SortOrder
  }

  export type BusinessRequestAvgOrderByAggregateInput = {
    priceCents?: SortOrder
  }

  export type BusinessRequestMaxOrderByAggregateInput = {
    id?: SortOrder
    name?: SortOrder
    email?: SortOrder
    company?: SortOrder
    website?: SortOrder
    position?: SortOrder
    plan?: SortOrder
    priceCents?: SortOrder
    comment?: SortOrder
    language?: SortOrder
    createdAt?: SortOrder
    answeredAt?: SortOrder
  }

  export type BusinessRequestMinOrderByAggregateInput = {
    id?: SortOrder
    name?: SortOrder
    email?: SortOrder
    company?: SortOrder
    website?: SortOrder
    position?: SortOrder
    plan?: SortOrder
    priceCents?: SortOrder
    comment?: SortOrder
    language?: SortOrder
    createdAt?: SortOrder
    answeredAt?: SortOrder
  }

  export type BusinessRequestSumOrderByAggregateInput = {
    priceCents?: SortOrder
  }

  export type EnumPlanCodeNullableWithAggregatesFilter<$PrismaModel = never> = {
    equals?: $Enums.PlanCode | EnumPlanCodeFieldRefInput<$PrismaModel> | null
    in?: $Enums.PlanCode[] | ListEnumPlanCodeFieldRefInput<$PrismaModel> | null
    notIn?: $Enums.PlanCode[] | ListEnumPlanCodeFieldRefInput<$PrismaModel> | null
    not?: NestedEnumPlanCodeNullableWithAggregatesFilter<$PrismaModel> | $Enums.PlanCode | null
    _count?: NestedIntNullableFilter<$PrismaModel>
    _min?: NestedEnumPlanCodeNullableFilter<$PrismaModel>
    _max?: NestedEnumPlanCodeNullableFilter<$PrismaModel>
  }

  export type IntNullableWithAggregatesFilter<$PrismaModel = never> = {
    equals?: number | IntFieldRefInput<$PrismaModel> | null
    in?: number[] | ListIntFieldRefInput<$PrismaModel> | null
    notIn?: number[] | ListIntFieldRefInput<$PrismaModel> | null
    lt?: number | IntFieldRefInput<$PrismaModel>
    lte?: number | IntFieldRefInput<$PrismaModel>
    gt?: number | IntFieldRefInput<$PrismaModel>
    gte?: number | IntFieldRefInput<$PrismaModel>
    not?: NestedIntNullableWithAggregatesFilter<$PrismaModel> | number | null
    _count?: NestedIntNullableFilter<$PrismaModel>
    _avg?: NestedFloatNullableFilter<$PrismaModel>
    _sum?: NestedIntNullableFilter<$PrismaModel>
    _min?: NestedIntNullableFilter<$PrismaModel>
    _max?: NestedIntNullableFilter<$PrismaModel>
  }

  export type EnumFeedbackTypeFilter<$PrismaModel = never> = {
    equals?: $Enums.FeedbackType | EnumFeedbackTypeFieldRefInput<$PrismaModel>
    in?: $Enums.FeedbackType[] | ListEnumFeedbackTypeFieldRefInput<$PrismaModel>
    notIn?: $Enums.FeedbackType[] | ListEnumFeedbackTypeFieldRefInput<$PrismaModel>
    not?: NestedEnumFeedbackTypeFilter<$PrismaModel> | $Enums.FeedbackType
  }

  export type FeedbackCountOrderByAggregateInput = {
    id?: SortOrder
    userId?: SortOrder
    type?: SortOrder
    text?: SortOrder
    page?: SortOrder
    language?: SortOrder
    browser?: SortOrder
    viewport?: SortOrder
    version?: SortOrder
    createdAt?: SortOrder
    fixedAt?: SortOrder
  }

  export type FeedbackMaxOrderByAggregateInput = {
    id?: SortOrder
    userId?: SortOrder
    type?: SortOrder
    text?: SortOrder
    page?: SortOrder
    language?: SortOrder
    browser?: SortOrder
    viewport?: SortOrder
    version?: SortOrder
    createdAt?: SortOrder
    fixedAt?: SortOrder
  }

  export type FeedbackMinOrderByAggregateInput = {
    id?: SortOrder
    userId?: SortOrder
    type?: SortOrder
    text?: SortOrder
    page?: SortOrder
    language?: SortOrder
    browser?: SortOrder
    viewport?: SortOrder
    version?: SortOrder
    createdAt?: SortOrder
    fixedAt?: SortOrder
  }

  export type EnumFeedbackTypeWithAggregatesFilter<$PrismaModel = never> = {
    equals?: $Enums.FeedbackType | EnumFeedbackTypeFieldRefInput<$PrismaModel>
    in?: $Enums.FeedbackType[] | ListEnumFeedbackTypeFieldRefInput<$PrismaModel>
    notIn?: $Enums.FeedbackType[] | ListEnumFeedbackTypeFieldRefInput<$PrismaModel>
    not?: NestedEnumFeedbackTypeWithAggregatesFilter<$PrismaModel> | $Enums.FeedbackType
    _count?: NestedIntFilter<$PrismaModel>
    _min?: NestedEnumFeedbackTypeFilter<$PrismaModel>
    _max?: NestedEnumFeedbackTypeFilter<$PrismaModel>
  }

  export type UserCreatefeaturesInput = {
    set: $Enums.Feature[]
  }

  export type StringFieldUpdateOperationsInput = {
    set?: string
  }

  export type NullableStringFieldUpdateOperationsInput = {
    set?: string | null
  }

  export type NullableDateTimeFieldUpdateOperationsInput = {
    set?: Date | string | null
  }

  export type EnumRoleFieldUpdateOperationsInput = {
    set?: $Enums.Role
  }

  export type UserUpdatefeaturesInput = {
    set?: $Enums.Feature[]
    push?: $Enums.Feature | $Enums.Feature[]
  }

  export type DateTimeFieldUpdateOperationsInput = {
    set?: Date | string
  }

  export type IntFieldUpdateOperationsInput = {
    set?: number
    increment?: number
    decrement?: number
    multiply?: number
    divide?: number
  }

  export type BoolFieldUpdateOperationsInput = {
    set?: boolean
  }

  export type EnumPlanCodeFieldUpdateOperationsInput = {
    set?: $Enums.PlanCode
  }

  export type EnumDurationUnitFieldUpdateOperationsInput = {
    set?: $Enums.DurationUnit
  }

  export type EnumPlanRequestSourceFieldUpdateOperationsInput = {
    set?: $Enums.PlanRequestSource
  }

  export type BusinessRequestCreatetasksInput = {
    set: $Enums.BusinessTask[]
  }

  export type NullableEnumPlanCodeFieldUpdateOperationsInput = {
    set?: $Enums.PlanCode | null
  }

  export type NullableIntFieldUpdateOperationsInput = {
    set?: number | null
    increment?: number
    decrement?: number
    multiply?: number
    divide?: number
  }

  export type BusinessRequestUpdatetasksInput = {
    set?: $Enums.BusinessTask[]
    push?: $Enums.BusinessTask | $Enums.BusinessTask[]
  }

  export type EnumFeedbackTypeFieldUpdateOperationsInput = {
    set?: $Enums.FeedbackType
  }

  export type NestedStringFilter<$PrismaModel = never> = {
    equals?: string | StringFieldRefInput<$PrismaModel>
    in?: string[] | ListStringFieldRefInput<$PrismaModel>
    notIn?: string[] | ListStringFieldRefInput<$PrismaModel>
    lt?: string | StringFieldRefInput<$PrismaModel>
    lte?: string | StringFieldRefInput<$PrismaModel>
    gt?: string | StringFieldRefInput<$PrismaModel>
    gte?: string | StringFieldRefInput<$PrismaModel>
    contains?: string | StringFieldRefInput<$PrismaModel>
    startsWith?: string | StringFieldRefInput<$PrismaModel>
    endsWith?: string | StringFieldRefInput<$PrismaModel>
    not?: NestedStringFilter<$PrismaModel> | string
  }

  export type NestedStringNullableFilter<$PrismaModel = never> = {
    equals?: string | StringFieldRefInput<$PrismaModel> | null
    in?: string[] | ListStringFieldRefInput<$PrismaModel> | null
    notIn?: string[] | ListStringFieldRefInput<$PrismaModel> | null
    lt?: string | StringFieldRefInput<$PrismaModel>
    lte?: string | StringFieldRefInput<$PrismaModel>
    gt?: string | StringFieldRefInput<$PrismaModel>
    gte?: string | StringFieldRefInput<$PrismaModel>
    contains?: string | StringFieldRefInput<$PrismaModel>
    startsWith?: string | StringFieldRefInput<$PrismaModel>
    endsWith?: string | StringFieldRefInput<$PrismaModel>
    not?: NestedStringNullableFilter<$PrismaModel> | string | null
  }

  export type NestedDateTimeNullableFilter<$PrismaModel = never> = {
    equals?: Date | string | DateTimeFieldRefInput<$PrismaModel> | null
    in?: Date[] | string[] | ListDateTimeFieldRefInput<$PrismaModel> | null
    notIn?: Date[] | string[] | ListDateTimeFieldRefInput<$PrismaModel> | null
    lt?: Date | string | DateTimeFieldRefInput<$PrismaModel>
    lte?: Date | string | DateTimeFieldRefInput<$PrismaModel>
    gt?: Date | string | DateTimeFieldRefInput<$PrismaModel>
    gte?: Date | string | DateTimeFieldRefInput<$PrismaModel>
    not?: NestedDateTimeNullableFilter<$PrismaModel> | Date | string | null
  }

  export type NestedEnumRoleFilter<$PrismaModel = never> = {
    equals?: $Enums.Role | EnumRoleFieldRefInput<$PrismaModel>
    in?: $Enums.Role[] | ListEnumRoleFieldRefInput<$PrismaModel>
    notIn?: $Enums.Role[] | ListEnumRoleFieldRefInput<$PrismaModel>
    not?: NestedEnumRoleFilter<$PrismaModel> | $Enums.Role
  }

  export type NestedDateTimeFilter<$PrismaModel = never> = {
    equals?: Date | string | DateTimeFieldRefInput<$PrismaModel>
    in?: Date[] | string[] | ListDateTimeFieldRefInput<$PrismaModel>
    notIn?: Date[] | string[] | ListDateTimeFieldRefInput<$PrismaModel>
    lt?: Date | string | DateTimeFieldRefInput<$PrismaModel>
    lte?: Date | string | DateTimeFieldRefInput<$PrismaModel>
    gt?: Date | string | DateTimeFieldRefInput<$PrismaModel>
    gte?: Date | string | DateTimeFieldRefInput<$PrismaModel>
    not?: NestedDateTimeFilter<$PrismaModel> | Date | string
  }

  export type NestedStringWithAggregatesFilter<$PrismaModel = never> = {
    equals?: string | StringFieldRefInput<$PrismaModel>
    in?: string[] | ListStringFieldRefInput<$PrismaModel>
    notIn?: string[] | ListStringFieldRefInput<$PrismaModel>
    lt?: string | StringFieldRefInput<$PrismaModel>
    lte?: string | StringFieldRefInput<$PrismaModel>
    gt?: string | StringFieldRefInput<$PrismaModel>
    gte?: string | StringFieldRefInput<$PrismaModel>
    contains?: string | StringFieldRefInput<$PrismaModel>
    startsWith?: string | StringFieldRefInput<$PrismaModel>
    endsWith?: string | StringFieldRefInput<$PrismaModel>
    not?: NestedStringWithAggregatesFilter<$PrismaModel> | string
    _count?: NestedIntFilter<$PrismaModel>
    _min?: NestedStringFilter<$PrismaModel>
    _max?: NestedStringFilter<$PrismaModel>
  }

  export type NestedIntFilter<$PrismaModel = never> = {
    equals?: number | IntFieldRefInput<$PrismaModel>
    in?: number[] | ListIntFieldRefInput<$PrismaModel>
    notIn?: number[] | ListIntFieldRefInput<$PrismaModel>
    lt?: number | IntFieldRefInput<$PrismaModel>
    lte?: number | IntFieldRefInput<$PrismaModel>
    gt?: number | IntFieldRefInput<$PrismaModel>
    gte?: number | IntFieldRefInput<$PrismaModel>
    not?: NestedIntFilter<$PrismaModel> | number
  }

  export type NestedStringNullableWithAggregatesFilter<$PrismaModel = never> = {
    equals?: string | StringFieldRefInput<$PrismaModel> | null
    in?: string[] | ListStringFieldRefInput<$PrismaModel> | null
    notIn?: string[] | ListStringFieldRefInput<$PrismaModel> | null
    lt?: string | StringFieldRefInput<$PrismaModel>
    lte?: string | StringFieldRefInput<$PrismaModel>
    gt?: string | StringFieldRefInput<$PrismaModel>
    gte?: string | StringFieldRefInput<$PrismaModel>
    contains?: string | StringFieldRefInput<$PrismaModel>
    startsWith?: string | StringFieldRefInput<$PrismaModel>
    endsWith?: string | StringFieldRefInput<$PrismaModel>
    not?: NestedStringNullableWithAggregatesFilter<$PrismaModel> | string | null
    _count?: NestedIntNullableFilter<$PrismaModel>
    _min?: NestedStringNullableFilter<$PrismaModel>
    _max?: NestedStringNullableFilter<$PrismaModel>
  }

  export type NestedIntNullableFilter<$PrismaModel = never> = {
    equals?: number | IntFieldRefInput<$PrismaModel> | null
    in?: number[] | ListIntFieldRefInput<$PrismaModel> | null
    notIn?: number[] | ListIntFieldRefInput<$PrismaModel> | null
    lt?: number | IntFieldRefInput<$PrismaModel>
    lte?: number | IntFieldRefInput<$PrismaModel>
    gt?: number | IntFieldRefInput<$PrismaModel>
    gte?: number | IntFieldRefInput<$PrismaModel>
    not?: NestedIntNullableFilter<$PrismaModel> | number | null
  }

  export type NestedDateTimeNullableWithAggregatesFilter<$PrismaModel = never> = {
    equals?: Date | string | DateTimeFieldRefInput<$PrismaModel> | null
    in?: Date[] | string[] | ListDateTimeFieldRefInput<$PrismaModel> | null
    notIn?: Date[] | string[] | ListDateTimeFieldRefInput<$PrismaModel> | null
    lt?: Date | string | DateTimeFieldRefInput<$PrismaModel>
    lte?: Date | string | DateTimeFieldRefInput<$PrismaModel>
    gt?: Date | string | DateTimeFieldRefInput<$PrismaModel>
    gte?: Date | string | DateTimeFieldRefInput<$PrismaModel>
    not?: NestedDateTimeNullableWithAggregatesFilter<$PrismaModel> | Date | string | null
    _count?: NestedIntNullableFilter<$PrismaModel>
    _min?: NestedDateTimeNullableFilter<$PrismaModel>
    _max?: NestedDateTimeNullableFilter<$PrismaModel>
  }

  export type NestedEnumRoleWithAggregatesFilter<$PrismaModel = never> = {
    equals?: $Enums.Role | EnumRoleFieldRefInput<$PrismaModel>
    in?: $Enums.Role[] | ListEnumRoleFieldRefInput<$PrismaModel>
    notIn?: $Enums.Role[] | ListEnumRoleFieldRefInput<$PrismaModel>
    not?: NestedEnumRoleWithAggregatesFilter<$PrismaModel> | $Enums.Role
    _count?: NestedIntFilter<$PrismaModel>
    _min?: NestedEnumRoleFilter<$PrismaModel>
    _max?: NestedEnumRoleFilter<$PrismaModel>
  }

  export type NestedDateTimeWithAggregatesFilter<$PrismaModel = never> = {
    equals?: Date | string | DateTimeFieldRefInput<$PrismaModel>
    in?: Date[] | string[] | ListDateTimeFieldRefInput<$PrismaModel>
    notIn?: Date[] | string[] | ListDateTimeFieldRefInput<$PrismaModel>
    lt?: Date | string | DateTimeFieldRefInput<$PrismaModel>
    lte?: Date | string | DateTimeFieldRefInput<$PrismaModel>
    gt?: Date | string | DateTimeFieldRefInput<$PrismaModel>
    gte?: Date | string | DateTimeFieldRefInput<$PrismaModel>
    not?: NestedDateTimeWithAggregatesFilter<$PrismaModel> | Date | string
    _count?: NestedIntFilter<$PrismaModel>
    _min?: NestedDateTimeFilter<$PrismaModel>
    _max?: NestedDateTimeFilter<$PrismaModel>
  }

  export type NestedIntWithAggregatesFilter<$PrismaModel = never> = {
    equals?: number | IntFieldRefInput<$PrismaModel>
    in?: number[] | ListIntFieldRefInput<$PrismaModel>
    notIn?: number[] | ListIntFieldRefInput<$PrismaModel>
    lt?: number | IntFieldRefInput<$PrismaModel>
    lte?: number | IntFieldRefInput<$PrismaModel>
    gt?: number | IntFieldRefInput<$PrismaModel>
    gte?: number | IntFieldRefInput<$PrismaModel>
    not?: NestedIntWithAggregatesFilter<$PrismaModel> | number
    _count?: NestedIntFilter<$PrismaModel>
    _avg?: NestedFloatFilter<$PrismaModel>
    _sum?: NestedIntFilter<$PrismaModel>
    _min?: NestedIntFilter<$PrismaModel>
    _max?: NestedIntFilter<$PrismaModel>
  }

  export type NestedFloatFilter<$PrismaModel = never> = {
    equals?: number | FloatFieldRefInput<$PrismaModel>
    in?: number[] | ListFloatFieldRefInput<$PrismaModel>
    notIn?: number[] | ListFloatFieldRefInput<$PrismaModel>
    lt?: number | FloatFieldRefInput<$PrismaModel>
    lte?: number | FloatFieldRefInput<$PrismaModel>
    gt?: number | FloatFieldRefInput<$PrismaModel>
    gte?: number | FloatFieldRefInput<$PrismaModel>
    not?: NestedFloatFilter<$PrismaModel> | number
  }

  export type NestedBoolFilter<$PrismaModel = never> = {
    equals?: boolean | BooleanFieldRefInput<$PrismaModel>
    not?: NestedBoolFilter<$PrismaModel> | boolean
  }

  export type NestedBoolWithAggregatesFilter<$PrismaModel = never> = {
    equals?: boolean | BooleanFieldRefInput<$PrismaModel>
    not?: NestedBoolWithAggregatesFilter<$PrismaModel> | boolean
    _count?: NestedIntFilter<$PrismaModel>
    _min?: NestedBoolFilter<$PrismaModel>
    _max?: NestedBoolFilter<$PrismaModel>
  }

  export type NestedEnumPlanCodeFilter<$PrismaModel = never> = {
    equals?: $Enums.PlanCode | EnumPlanCodeFieldRefInput<$PrismaModel>
    in?: $Enums.PlanCode[] | ListEnumPlanCodeFieldRefInput<$PrismaModel>
    notIn?: $Enums.PlanCode[] | ListEnumPlanCodeFieldRefInput<$PrismaModel>
    not?: NestedEnumPlanCodeFilter<$PrismaModel> | $Enums.PlanCode
  }

  export type NestedEnumPlanCodeWithAggregatesFilter<$PrismaModel = never> = {
    equals?: $Enums.PlanCode | EnumPlanCodeFieldRefInput<$PrismaModel>
    in?: $Enums.PlanCode[] | ListEnumPlanCodeFieldRefInput<$PrismaModel>
    notIn?: $Enums.PlanCode[] | ListEnumPlanCodeFieldRefInput<$PrismaModel>
    not?: NestedEnumPlanCodeWithAggregatesFilter<$PrismaModel> | $Enums.PlanCode
    _count?: NestedIntFilter<$PrismaModel>
    _min?: NestedEnumPlanCodeFilter<$PrismaModel>
    _max?: NestedEnumPlanCodeFilter<$PrismaModel>
  }

  export type NestedEnumDurationUnitFilter<$PrismaModel = never> = {
    equals?: $Enums.DurationUnit | EnumDurationUnitFieldRefInput<$PrismaModel>
    in?: $Enums.DurationUnit[] | ListEnumDurationUnitFieldRefInput<$PrismaModel>
    notIn?: $Enums.DurationUnit[] | ListEnumDurationUnitFieldRefInput<$PrismaModel>
    not?: NestedEnumDurationUnitFilter<$PrismaModel> | $Enums.DurationUnit
  }

  export type NestedEnumDurationUnitWithAggregatesFilter<$PrismaModel = never> = {
    equals?: $Enums.DurationUnit | EnumDurationUnitFieldRefInput<$PrismaModel>
    in?: $Enums.DurationUnit[] | ListEnumDurationUnitFieldRefInput<$PrismaModel>
    notIn?: $Enums.DurationUnit[] | ListEnumDurationUnitFieldRefInput<$PrismaModel>
    not?: NestedEnumDurationUnitWithAggregatesFilter<$PrismaModel> | $Enums.DurationUnit
    _count?: NestedIntFilter<$PrismaModel>
    _min?: NestedEnumDurationUnitFilter<$PrismaModel>
    _max?: NestedEnumDurationUnitFilter<$PrismaModel>
  }

  export type NestedEnumPlanRequestSourceFilter<$PrismaModel = never> = {
    equals?: $Enums.PlanRequestSource | EnumPlanRequestSourceFieldRefInput<$PrismaModel>
    in?: $Enums.PlanRequestSource[] | ListEnumPlanRequestSourceFieldRefInput<$PrismaModel>
    notIn?: $Enums.PlanRequestSource[] | ListEnumPlanRequestSourceFieldRefInput<$PrismaModel>
    not?: NestedEnumPlanRequestSourceFilter<$PrismaModel> | $Enums.PlanRequestSource
  }

  export type NestedEnumPlanRequestSourceWithAggregatesFilter<$PrismaModel = never> = {
    equals?: $Enums.PlanRequestSource | EnumPlanRequestSourceFieldRefInput<$PrismaModel>
    in?: $Enums.PlanRequestSource[] | ListEnumPlanRequestSourceFieldRefInput<$PrismaModel>
    notIn?: $Enums.PlanRequestSource[] | ListEnumPlanRequestSourceFieldRefInput<$PrismaModel>
    not?: NestedEnumPlanRequestSourceWithAggregatesFilter<$PrismaModel> | $Enums.PlanRequestSource
    _count?: NestedIntFilter<$PrismaModel>
    _min?: NestedEnumPlanRequestSourceFilter<$PrismaModel>
    _max?: NestedEnumPlanRequestSourceFilter<$PrismaModel>
  }

  export type NestedEnumPlanCodeNullableFilter<$PrismaModel = never> = {
    equals?: $Enums.PlanCode | EnumPlanCodeFieldRefInput<$PrismaModel> | null
    in?: $Enums.PlanCode[] | ListEnumPlanCodeFieldRefInput<$PrismaModel> | null
    notIn?: $Enums.PlanCode[] | ListEnumPlanCodeFieldRefInput<$PrismaModel> | null
    not?: NestedEnumPlanCodeNullableFilter<$PrismaModel> | $Enums.PlanCode | null
  }

  export type NestedEnumPlanCodeNullableWithAggregatesFilter<$PrismaModel = never> = {
    equals?: $Enums.PlanCode | EnumPlanCodeFieldRefInput<$PrismaModel> | null
    in?: $Enums.PlanCode[] | ListEnumPlanCodeFieldRefInput<$PrismaModel> | null
    notIn?: $Enums.PlanCode[] | ListEnumPlanCodeFieldRefInput<$PrismaModel> | null
    not?: NestedEnumPlanCodeNullableWithAggregatesFilter<$PrismaModel> | $Enums.PlanCode | null
    _count?: NestedIntNullableFilter<$PrismaModel>
    _min?: NestedEnumPlanCodeNullableFilter<$PrismaModel>
    _max?: NestedEnumPlanCodeNullableFilter<$PrismaModel>
  }

  export type NestedIntNullableWithAggregatesFilter<$PrismaModel = never> = {
    equals?: number | IntFieldRefInput<$PrismaModel> | null
    in?: number[] | ListIntFieldRefInput<$PrismaModel> | null
    notIn?: number[] | ListIntFieldRefInput<$PrismaModel> | null
    lt?: number | IntFieldRefInput<$PrismaModel>
    lte?: number | IntFieldRefInput<$PrismaModel>
    gt?: number | IntFieldRefInput<$PrismaModel>
    gte?: number | IntFieldRefInput<$PrismaModel>
    not?: NestedIntNullableWithAggregatesFilter<$PrismaModel> | number | null
    _count?: NestedIntNullableFilter<$PrismaModel>
    _avg?: NestedFloatNullableFilter<$PrismaModel>
    _sum?: NestedIntNullableFilter<$PrismaModel>
    _min?: NestedIntNullableFilter<$PrismaModel>
    _max?: NestedIntNullableFilter<$PrismaModel>
  }

  export type NestedFloatNullableFilter<$PrismaModel = never> = {
    equals?: number | FloatFieldRefInput<$PrismaModel> | null
    in?: number[] | ListFloatFieldRefInput<$PrismaModel> | null
    notIn?: number[] | ListFloatFieldRefInput<$PrismaModel> | null
    lt?: number | FloatFieldRefInput<$PrismaModel>
    lte?: number | FloatFieldRefInput<$PrismaModel>
    gt?: number | FloatFieldRefInput<$PrismaModel>
    gte?: number | FloatFieldRefInput<$PrismaModel>
    not?: NestedFloatNullableFilter<$PrismaModel> | number | null
  }

  export type NestedEnumFeedbackTypeFilter<$PrismaModel = never> = {
    equals?: $Enums.FeedbackType | EnumFeedbackTypeFieldRefInput<$PrismaModel>
    in?: $Enums.FeedbackType[] | ListEnumFeedbackTypeFieldRefInput<$PrismaModel>
    notIn?: $Enums.FeedbackType[] | ListEnumFeedbackTypeFieldRefInput<$PrismaModel>
    not?: NestedEnumFeedbackTypeFilter<$PrismaModel> | $Enums.FeedbackType
  }

  export type NestedEnumFeedbackTypeWithAggregatesFilter<$PrismaModel = never> = {
    equals?: $Enums.FeedbackType | EnumFeedbackTypeFieldRefInput<$PrismaModel>
    in?: $Enums.FeedbackType[] | ListEnumFeedbackTypeFieldRefInput<$PrismaModel>
    notIn?: $Enums.FeedbackType[] | ListEnumFeedbackTypeFieldRefInput<$PrismaModel>
    not?: NestedEnumFeedbackTypeWithAggregatesFilter<$PrismaModel> | $Enums.FeedbackType
    _count?: NestedIntFilter<$PrismaModel>
    _min?: NestedEnumFeedbackTypeFilter<$PrismaModel>
    _max?: NestedEnumFeedbackTypeFilter<$PrismaModel>
  }



  /**
   * Batch Payload for updateMany & deleteMany & createMany
   */

  export type BatchPayload = {
    count: number
  }

  /**
   * DMMF
   */
  export const dmmf: runtime.BaseDMMF
}