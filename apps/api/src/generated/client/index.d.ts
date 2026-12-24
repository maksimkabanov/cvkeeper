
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
 * A user of the auth service, who owns their data directly. Name, email and
 * password live in auth only. The row is created with the user's first
 * record and stays after the account is deleted: an access token outlives the
 * account by up to 15 minutes, and `deletedAt` keeps it from storing data.
 */
export type User = $Result.DefaultSelection<Prisma.$UserPayload>
/**
 * Model Organization
 * A company. An individual has none.
 */
export type Organization = $Result.DefaultSelection<Prisma.$OrganizationPayload>
/**
 * Model OrganizationBrand
 * What a company puts above its anonymous resumes, see src/anonymous-resumes.
 * Apart from `Organization`, as the logo is large.
 */
export type OrganizationBrand = $Result.DefaultSelection<Prisma.$OrganizationBrandPayload>
/**
 * Model ClientName
 * What the anonymous resumes of a company say instead of a name, for example
 * "a large bank". One list for all its resumes.
 */
export type ClientName = $Result.DefaultSelection<Prisma.$ClientNamePayload>
/**
 * Model Employee
 * A person a company keeps profiles of.
 */
export type Employee = $Result.DefaultSelection<Prisma.$EmployeePayload>
/**
 * Model OrganizationManager
 * An account that may work on the resumes of other people of its company
 * (`User.organizationId`). The other accounts of the company have no row.
 */
export type OrganizationManager = $Result.DefaultSelection<Prisma.$OrganizationManagerPayload>
/**
 * Model UserPreferences
 * How the user likes the workplace, the same on every device. One row per
 * user, made by their first choice; a part not chosen yet is empty.
 */
export type UserPreferences = $Result.DefaultSelection<Prisma.$UserPreferencesPayload>
/**
 * Model UsageCounter
 * How much of a limit over time a user has used in the current period. One
 * row per metric (`FlowMetric` of src/entitlements/plans.ts), started anew by
 * the first use after the period. Kept when the account is deleted, so a new
 * account of the same email goes on with it.
 */
export type UsageCounter = $Result.DefaultSelection<Prisma.$UsageCounterPayload>
/**
 * Model AccountPlans
 * The plans of an account, as `auth` told them last (src/entitlements). No row:
 * the account has only the Free plan. Kept when the account is deleted, as
 * the counters above.
 */
export type AccountPlans = $Result.DefaultSelection<Prisma.$AccountPlansPayload>
/**
 * Model SiteCount
 * How often something happened on the public site in a day, see
 * src/site-counts. Only totals: no row and no column tells about a person.
 */
export type SiteCount = $Result.DefaultSelection<Prisma.$SiteCountPayload>
/**
 * Model ProfileData
 * 
 */
export type ProfileData = $Result.DefaultSelection<Prisma.$ProfileDataPayload>
/**
 * Model ResumeLink
 * A resume shared by a link: the profile as it was last saved.
 */
export type ResumeLink = $Result.DefaultSelection<Prisma.$ResumeLinkPayload>
/**
 * Model PageTicket
 * A place in the line of readers whose page of a shared resume has to be made,
 * see src/resume-links/page-queue.ts. Gone once the reader has the page.
 */
export type PageTicket = $Result.DefaultSelection<Prisma.$PageTicketPayload>
/**
 * Model Job
 * Work done in the background by `api`, see src/jobs/job-queue.ts.
 * The table is left out of the backups (deploy/docker-compose.yml), as it
 * holds files for a short time.
 */
export type Job = $Result.DefaultSelection<Prisma.$JobPayload>

/**
 * Enums
 */
export namespace $Enums {
  export const ManagerRole: {
  OWNER: 'OWNER',
  MANAGER: 'MANAGER'
};

export type ManagerRole = (typeof ManagerRole)[keyof typeof ManagerRole]


export const ProfileVisibility: {
  INTERNAL: 'INTERNAL',
  SHARED_WITH_EMPLOYEE: 'SHARED_WITH_EMPLOYEE'
};

export type ProfileVisibility = (typeof ProfileVisibility)[keyof typeof ProfileVisibility]


export const LinkAccess: {
  ANYONE: 'ANYONE',
  SIGNED_IN: 'SIGNED_IN'
};

export type LinkAccess = (typeof LinkAccess)[keyof typeof LinkAccess]


export const JobType: {
  PARSE: 'PARSE',
  PRINT: 'PRINT',
  SHARED_PRINT: 'SHARED_PRINT',
  TAILOR: 'TAILOR'
};

export type JobType = (typeof JobType)[keyof typeof JobType]


export const JobStatus: {
  QUEUED: 'QUEUED',
  RUNNING: 'RUNNING',
  DONE: 'DONE',
  FAILED: 'FAILED'
};

export type JobStatus = (typeof JobStatus)[keyof typeof JobStatus]

}

export type ManagerRole = $Enums.ManagerRole

export const ManagerRole: typeof $Enums.ManagerRole

export type ProfileVisibility = $Enums.ProfileVisibility

export const ProfileVisibility: typeof $Enums.ProfileVisibility

export type LinkAccess = $Enums.LinkAccess

export const LinkAccess: typeof $Enums.LinkAccess

export type JobType = $Enums.JobType

export const JobType: typeof $Enums.JobType

export type JobStatus = $Enums.JobStatus

export const JobStatus: typeof $Enums.JobStatus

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
   * `prisma.organization`: Exposes CRUD operations for the **Organization** model.
    * Example usage:
    * ```ts
    * // Fetch zero or more Organizations
    * const organizations = await prisma.organization.findMany()
    * ```
    */
  get organization(): Prisma.OrganizationDelegate<ExtArgs, ClientOptions>;

  /**
   * `prisma.organizationBrand`: Exposes CRUD operations for the **OrganizationBrand** model.
    * Example usage:
    * ```ts
    * // Fetch zero or more OrganizationBrands
    * const organizationBrands = await prisma.organizationBrand.findMany()
    * ```
    */
  get organizationBrand(): Prisma.OrganizationBrandDelegate<ExtArgs, ClientOptions>;

  /**
   * `prisma.clientName`: Exposes CRUD operations for the **ClientName** model.
    * Example usage:
    * ```ts
    * // Fetch zero or more ClientNames
    * const clientNames = await prisma.clientName.findMany()
    * ```
    */
  get clientName(): Prisma.ClientNameDelegate<ExtArgs, ClientOptions>;

  /**
   * `prisma.employee`: Exposes CRUD operations for the **Employee** model.
    * Example usage:
    * ```ts
    * // Fetch zero or more Employees
    * const employees = await prisma.employee.findMany()
    * ```
    */
  get employee(): Prisma.EmployeeDelegate<ExtArgs, ClientOptions>;

  /**
   * `prisma.organizationManager`: Exposes CRUD operations for the **OrganizationManager** model.
    * Example usage:
    * ```ts
    * // Fetch zero or more OrganizationManagers
    * const organizationManagers = await prisma.organizationManager.findMany()
    * ```
    */
  get organizationManager(): Prisma.OrganizationManagerDelegate<ExtArgs, ClientOptions>;

  /**
   * `prisma.userPreferences`: Exposes CRUD operations for the **UserPreferences** model.
    * Example usage:
    * ```ts
    * // Fetch zero or more UserPreferences
    * const userPreferences = await prisma.userPreferences.findMany()
    * ```
    */
  get userPreferences(): Prisma.UserPreferencesDelegate<ExtArgs, ClientOptions>;

  /**
   * `prisma.usageCounter`: Exposes CRUD operations for the **UsageCounter** model.
    * Example usage:
    * ```ts
    * // Fetch zero or more UsageCounters
    * const usageCounters = await prisma.usageCounter.findMany()
    * ```
    */
  get usageCounter(): Prisma.UsageCounterDelegate<ExtArgs, ClientOptions>;

  /**
   * `prisma.accountPlans`: Exposes CRUD operations for the **AccountPlans** model.
    * Example usage:
    * ```ts
    * // Fetch zero or more AccountPlans
    * const accountPlans = await prisma.accountPlans.findMany()
    * ```
    */
  get accountPlans(): Prisma.AccountPlansDelegate<ExtArgs, ClientOptions>;

  /**
   * `prisma.siteCount`: Exposes CRUD operations for the **SiteCount** model.
    * Example usage:
    * ```ts
    * // Fetch zero or more SiteCounts
    * const siteCounts = await prisma.siteCount.findMany()
    * ```
    */
  get siteCount(): Prisma.SiteCountDelegate<ExtArgs, ClientOptions>;

  /**
   * `prisma.profileData`: Exposes CRUD operations for the **ProfileData** model.
    * Example usage:
    * ```ts
    * // Fetch zero or more ProfileData
    * const profileData = await prisma.profileData.findMany()
    * ```
    */
  get profileData(): Prisma.ProfileDataDelegate<ExtArgs, ClientOptions>;

  /**
   * `prisma.resumeLink`: Exposes CRUD operations for the **ResumeLink** model.
    * Example usage:
    * ```ts
    * // Fetch zero or more ResumeLinks
    * const resumeLinks = await prisma.resumeLink.findMany()
    * ```
    */
  get resumeLink(): Prisma.ResumeLinkDelegate<ExtArgs, ClientOptions>;

  /**
   * `prisma.pageTicket`: Exposes CRUD operations for the **PageTicket** model.
    * Example usage:
    * ```ts
    * // Fetch zero or more PageTickets
    * const pageTickets = await prisma.pageTicket.findMany()
    * ```
    */
  get pageTicket(): Prisma.PageTicketDelegate<ExtArgs, ClientOptions>;

  /**
   * `prisma.job`: Exposes CRUD operations for the **Job** model.
    * Example usage:
    * ```ts
    * // Fetch zero or more Jobs
    * const jobs = await prisma.job.findMany()
    * ```
    */
  get job(): Prisma.JobDelegate<ExtArgs, ClientOptions>;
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
    Organization: 'Organization',
    OrganizationBrand: 'OrganizationBrand',
    ClientName: 'ClientName',
    Employee: 'Employee',
    OrganizationManager: 'OrganizationManager',
    UserPreferences: 'UserPreferences',
    UsageCounter: 'UsageCounter',
    AccountPlans: 'AccountPlans',
    SiteCount: 'SiteCount',
    ProfileData: 'ProfileData',
    ResumeLink: 'ResumeLink',
    PageTicket: 'PageTicket',
    Job: 'Job'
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
      modelProps: "user" | "organization" | "organizationBrand" | "clientName" | "employee" | "organizationManager" | "userPreferences" | "usageCounter" | "accountPlans" | "siteCount" | "profileData" | "resumeLink" | "pageTicket" | "job"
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
      Organization: {
        payload: Prisma.$OrganizationPayload<ExtArgs>
        fields: Prisma.OrganizationFieldRefs
        operations: {
          findUnique: {
            args: Prisma.OrganizationFindUniqueArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$OrganizationPayload> | null
          }
          findUniqueOrThrow: {
            args: Prisma.OrganizationFindUniqueOrThrowArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$OrganizationPayload>
          }
          findFirst: {
            args: Prisma.OrganizationFindFirstArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$OrganizationPayload> | null
          }
          findFirstOrThrow: {
            args: Prisma.OrganizationFindFirstOrThrowArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$OrganizationPayload>
          }
          findMany: {
            args: Prisma.OrganizationFindManyArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$OrganizationPayload>[]
          }
          create: {
            args: Prisma.OrganizationCreateArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$OrganizationPayload>
          }
          createMany: {
            args: Prisma.OrganizationCreateManyArgs<ExtArgs>
            result: BatchPayload
          }
          createManyAndReturn: {
            args: Prisma.OrganizationCreateManyAndReturnArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$OrganizationPayload>[]
          }
          delete: {
            args: Prisma.OrganizationDeleteArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$OrganizationPayload>
          }
          update: {
            args: Prisma.OrganizationUpdateArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$OrganizationPayload>
          }
          deleteMany: {
            args: Prisma.OrganizationDeleteManyArgs<ExtArgs>
            result: BatchPayload
          }
          updateMany: {
            args: Prisma.OrganizationUpdateManyArgs<ExtArgs>
            result: BatchPayload
          }
          updateManyAndReturn: {
            args: Prisma.OrganizationUpdateManyAndReturnArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$OrganizationPayload>[]
          }
          upsert: {
            args: Prisma.OrganizationUpsertArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$OrganizationPayload>
          }
          aggregate: {
            args: Prisma.OrganizationAggregateArgs<ExtArgs>
            result: $Utils.Optional<AggregateOrganization>
          }
          groupBy: {
            args: Prisma.OrganizationGroupByArgs<ExtArgs>
            result: $Utils.Optional<OrganizationGroupByOutputType>[]
          }
          count: {
            args: Prisma.OrganizationCountArgs<ExtArgs>
            result: $Utils.Optional<OrganizationCountAggregateOutputType> | number
          }
        }
      }
      OrganizationBrand: {
        payload: Prisma.$OrganizationBrandPayload<ExtArgs>
        fields: Prisma.OrganizationBrandFieldRefs
        operations: {
          findUnique: {
            args: Prisma.OrganizationBrandFindUniqueArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$OrganizationBrandPayload> | null
          }
          findUniqueOrThrow: {
            args: Prisma.OrganizationBrandFindUniqueOrThrowArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$OrganizationBrandPayload>
          }
          findFirst: {
            args: Prisma.OrganizationBrandFindFirstArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$OrganizationBrandPayload> | null
          }
          findFirstOrThrow: {
            args: Prisma.OrganizationBrandFindFirstOrThrowArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$OrganizationBrandPayload>
          }
          findMany: {
            args: Prisma.OrganizationBrandFindManyArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$OrganizationBrandPayload>[]
          }
          create: {
            args: Prisma.OrganizationBrandCreateArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$OrganizationBrandPayload>
          }
          createMany: {
            args: Prisma.OrganizationBrandCreateManyArgs<ExtArgs>
            result: BatchPayload
          }
          createManyAndReturn: {
            args: Prisma.OrganizationBrandCreateManyAndReturnArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$OrganizationBrandPayload>[]
          }
          delete: {
            args: Prisma.OrganizationBrandDeleteArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$OrganizationBrandPayload>
          }
          update: {
            args: Prisma.OrganizationBrandUpdateArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$OrganizationBrandPayload>
          }
          deleteMany: {
            args: Prisma.OrganizationBrandDeleteManyArgs<ExtArgs>
            result: BatchPayload
          }
          updateMany: {
            args: Prisma.OrganizationBrandUpdateManyArgs<ExtArgs>
            result: BatchPayload
          }
          updateManyAndReturn: {
            args: Prisma.OrganizationBrandUpdateManyAndReturnArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$OrganizationBrandPayload>[]
          }
          upsert: {
            args: Prisma.OrganizationBrandUpsertArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$OrganizationBrandPayload>
          }
          aggregate: {
            args: Prisma.OrganizationBrandAggregateArgs<ExtArgs>
            result: $Utils.Optional<AggregateOrganizationBrand>
          }
          groupBy: {
            args: Prisma.OrganizationBrandGroupByArgs<ExtArgs>
            result: $Utils.Optional<OrganizationBrandGroupByOutputType>[]
          }
          count: {
            args: Prisma.OrganizationBrandCountArgs<ExtArgs>
            result: $Utils.Optional<OrganizationBrandCountAggregateOutputType> | number
          }
        }
      }
      ClientName: {
        payload: Prisma.$ClientNamePayload<ExtArgs>
        fields: Prisma.ClientNameFieldRefs
        operations: {
          findUnique: {
            args: Prisma.ClientNameFindUniqueArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$ClientNamePayload> | null
          }
          findUniqueOrThrow: {
            args: Prisma.ClientNameFindUniqueOrThrowArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$ClientNamePayload>
          }
          findFirst: {
            args: Prisma.ClientNameFindFirstArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$ClientNamePayload> | null
          }
          findFirstOrThrow: {
            args: Prisma.ClientNameFindFirstOrThrowArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$ClientNamePayload>
          }
          findMany: {
            args: Prisma.ClientNameFindManyArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$ClientNamePayload>[]
          }
          create: {
            args: Prisma.ClientNameCreateArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$ClientNamePayload>
          }
          createMany: {
            args: Prisma.ClientNameCreateManyArgs<ExtArgs>
            result: BatchPayload
          }
          createManyAndReturn: {
            args: Prisma.ClientNameCreateManyAndReturnArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$ClientNamePayload>[]
          }
          delete: {
            args: Prisma.ClientNameDeleteArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$ClientNamePayload>
          }
          update: {
            args: Prisma.ClientNameUpdateArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$ClientNamePayload>
          }
          deleteMany: {
            args: Prisma.ClientNameDeleteManyArgs<ExtArgs>
            result: BatchPayload
          }
          updateMany: {
            args: Prisma.ClientNameUpdateManyArgs<ExtArgs>
            result: BatchPayload
          }
          updateManyAndReturn: {
            args: Prisma.ClientNameUpdateManyAndReturnArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$ClientNamePayload>[]
          }
          upsert: {
            args: Prisma.ClientNameUpsertArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$ClientNamePayload>
          }
          aggregate: {
            args: Prisma.ClientNameAggregateArgs<ExtArgs>
            result: $Utils.Optional<AggregateClientName>
          }
          groupBy: {
            args: Prisma.ClientNameGroupByArgs<ExtArgs>
            result: $Utils.Optional<ClientNameGroupByOutputType>[]
          }
          count: {
            args: Prisma.ClientNameCountArgs<ExtArgs>
            result: $Utils.Optional<ClientNameCountAggregateOutputType> | number
          }
        }
      }
      Employee: {
        payload: Prisma.$EmployeePayload<ExtArgs>
        fields: Prisma.EmployeeFieldRefs
        operations: {
          findUnique: {
            args: Prisma.EmployeeFindUniqueArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$EmployeePayload> | null
          }
          findUniqueOrThrow: {
            args: Prisma.EmployeeFindUniqueOrThrowArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$EmployeePayload>
          }
          findFirst: {
            args: Prisma.EmployeeFindFirstArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$EmployeePayload> | null
          }
          findFirstOrThrow: {
            args: Prisma.EmployeeFindFirstOrThrowArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$EmployeePayload>
          }
          findMany: {
            args: Prisma.EmployeeFindManyArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$EmployeePayload>[]
          }
          create: {
            args: Prisma.EmployeeCreateArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$EmployeePayload>
          }
          createMany: {
            args: Prisma.EmployeeCreateManyArgs<ExtArgs>
            result: BatchPayload
          }
          createManyAndReturn: {
            args: Prisma.EmployeeCreateManyAndReturnArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$EmployeePayload>[]
          }
          delete: {
            args: Prisma.EmployeeDeleteArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$EmployeePayload>
          }
          update: {
            args: Prisma.EmployeeUpdateArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$EmployeePayload>
          }
          deleteMany: {
            args: Prisma.EmployeeDeleteManyArgs<ExtArgs>
            result: BatchPayload
          }
          updateMany: {
            args: Prisma.EmployeeUpdateManyArgs<ExtArgs>
            result: BatchPayload
          }
          updateManyAndReturn: {
            args: Prisma.EmployeeUpdateManyAndReturnArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$EmployeePayload>[]
          }
          upsert: {
            args: Prisma.EmployeeUpsertArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$EmployeePayload>
          }
          aggregate: {
            args: Prisma.EmployeeAggregateArgs<ExtArgs>
            result: $Utils.Optional<AggregateEmployee>
          }
          groupBy: {
            args: Prisma.EmployeeGroupByArgs<ExtArgs>
            result: $Utils.Optional<EmployeeGroupByOutputType>[]
          }
          count: {
            args: Prisma.EmployeeCountArgs<ExtArgs>
            result: $Utils.Optional<EmployeeCountAggregateOutputType> | number
          }
        }
      }
      OrganizationManager: {
        payload: Prisma.$OrganizationManagerPayload<ExtArgs>
        fields: Prisma.OrganizationManagerFieldRefs
        operations: {
          findUnique: {
            args: Prisma.OrganizationManagerFindUniqueArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$OrganizationManagerPayload> | null
          }
          findUniqueOrThrow: {
            args: Prisma.OrganizationManagerFindUniqueOrThrowArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$OrganizationManagerPayload>
          }
          findFirst: {
            args: Prisma.OrganizationManagerFindFirstArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$OrganizationManagerPayload> | null
          }
          findFirstOrThrow: {
            args: Prisma.OrganizationManagerFindFirstOrThrowArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$OrganizationManagerPayload>
          }
          findMany: {
            args: Prisma.OrganizationManagerFindManyArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$OrganizationManagerPayload>[]
          }
          create: {
            args: Prisma.OrganizationManagerCreateArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$OrganizationManagerPayload>
          }
          createMany: {
            args: Prisma.OrganizationManagerCreateManyArgs<ExtArgs>
            result: BatchPayload
          }
          createManyAndReturn: {
            args: Prisma.OrganizationManagerCreateManyAndReturnArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$OrganizationManagerPayload>[]
          }
          delete: {
            args: Prisma.OrganizationManagerDeleteArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$OrganizationManagerPayload>
          }
          update: {
            args: Prisma.OrganizationManagerUpdateArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$OrganizationManagerPayload>
          }
          deleteMany: {
            args: Prisma.OrganizationManagerDeleteManyArgs<ExtArgs>
            result: BatchPayload
          }
          updateMany: {
            args: Prisma.OrganizationManagerUpdateManyArgs<ExtArgs>
            result: BatchPayload
          }
          updateManyAndReturn: {
            args: Prisma.OrganizationManagerUpdateManyAndReturnArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$OrganizationManagerPayload>[]
          }
          upsert: {
            args: Prisma.OrganizationManagerUpsertArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$OrganizationManagerPayload>
          }
          aggregate: {
            args: Prisma.OrganizationManagerAggregateArgs<ExtArgs>
            result: $Utils.Optional<AggregateOrganizationManager>
          }
          groupBy: {
            args: Prisma.OrganizationManagerGroupByArgs<ExtArgs>
            result: $Utils.Optional<OrganizationManagerGroupByOutputType>[]
          }
          count: {
            args: Prisma.OrganizationManagerCountArgs<ExtArgs>
            result: $Utils.Optional<OrganizationManagerCountAggregateOutputType> | number
          }
        }
      }
      UserPreferences: {
        payload: Prisma.$UserPreferencesPayload<ExtArgs>
        fields: Prisma.UserPreferencesFieldRefs
        operations: {
          findUnique: {
            args: Prisma.UserPreferencesFindUniqueArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$UserPreferencesPayload> | null
          }
          findUniqueOrThrow: {
            args: Prisma.UserPreferencesFindUniqueOrThrowArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$UserPreferencesPayload>
          }
          findFirst: {
            args: Prisma.UserPreferencesFindFirstArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$UserPreferencesPayload> | null
          }
          findFirstOrThrow: {
            args: Prisma.UserPreferencesFindFirstOrThrowArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$UserPreferencesPayload>
          }
          findMany: {
            args: Prisma.UserPreferencesFindManyArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$UserPreferencesPayload>[]
          }
          create: {
            args: Prisma.UserPreferencesCreateArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$UserPreferencesPayload>
          }
          createMany: {
            args: Prisma.UserPreferencesCreateManyArgs<ExtArgs>
            result: BatchPayload
          }
          createManyAndReturn: {
            args: Prisma.UserPreferencesCreateManyAndReturnArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$UserPreferencesPayload>[]
          }
          delete: {
            args: Prisma.UserPreferencesDeleteArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$UserPreferencesPayload>
          }
          update: {
            args: Prisma.UserPreferencesUpdateArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$UserPreferencesPayload>
          }
          deleteMany: {
            args: Prisma.UserPreferencesDeleteManyArgs<ExtArgs>
            result: BatchPayload
          }
          updateMany: {
            args: Prisma.UserPreferencesUpdateManyArgs<ExtArgs>
            result: BatchPayload
          }
          updateManyAndReturn: {
            args: Prisma.UserPreferencesUpdateManyAndReturnArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$UserPreferencesPayload>[]
          }
          upsert: {
            args: Prisma.UserPreferencesUpsertArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$UserPreferencesPayload>
          }
          aggregate: {
            args: Prisma.UserPreferencesAggregateArgs<ExtArgs>
            result: $Utils.Optional<AggregateUserPreferences>
          }
          groupBy: {
            args: Prisma.UserPreferencesGroupByArgs<ExtArgs>
            result: $Utils.Optional<UserPreferencesGroupByOutputType>[]
          }
          count: {
            args: Prisma.UserPreferencesCountArgs<ExtArgs>
            result: $Utils.Optional<UserPreferencesCountAggregateOutputType> | number
          }
        }
      }
      UsageCounter: {
        payload: Prisma.$UsageCounterPayload<ExtArgs>
        fields: Prisma.UsageCounterFieldRefs
        operations: {
          findUnique: {
            args: Prisma.UsageCounterFindUniqueArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$UsageCounterPayload> | null
          }
          findUniqueOrThrow: {
            args: Prisma.UsageCounterFindUniqueOrThrowArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$UsageCounterPayload>
          }
          findFirst: {
            args: Prisma.UsageCounterFindFirstArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$UsageCounterPayload> | null
          }
          findFirstOrThrow: {
            args: Prisma.UsageCounterFindFirstOrThrowArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$UsageCounterPayload>
          }
          findMany: {
            args: Prisma.UsageCounterFindManyArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$UsageCounterPayload>[]
          }
          create: {
            args: Prisma.UsageCounterCreateArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$UsageCounterPayload>
          }
          createMany: {
            args: Prisma.UsageCounterCreateManyArgs<ExtArgs>
            result: BatchPayload
          }
          createManyAndReturn: {
            args: Prisma.UsageCounterCreateManyAndReturnArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$UsageCounterPayload>[]
          }
          delete: {
            args: Prisma.UsageCounterDeleteArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$UsageCounterPayload>
          }
          update: {
            args: Prisma.UsageCounterUpdateArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$UsageCounterPayload>
          }
          deleteMany: {
            args: Prisma.UsageCounterDeleteManyArgs<ExtArgs>
            result: BatchPayload
          }
          updateMany: {
            args: Prisma.UsageCounterUpdateManyArgs<ExtArgs>
            result: BatchPayload
          }
          updateManyAndReturn: {
            args: Prisma.UsageCounterUpdateManyAndReturnArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$UsageCounterPayload>[]
          }
          upsert: {
            args: Prisma.UsageCounterUpsertArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$UsageCounterPayload>
          }
          aggregate: {
            args: Prisma.UsageCounterAggregateArgs<ExtArgs>
            result: $Utils.Optional<AggregateUsageCounter>
          }
          groupBy: {
            args: Prisma.UsageCounterGroupByArgs<ExtArgs>
            result: $Utils.Optional<UsageCounterGroupByOutputType>[]
          }
          count: {
            args: Prisma.UsageCounterCountArgs<ExtArgs>
            result: $Utils.Optional<UsageCounterCountAggregateOutputType> | number
          }
        }
      }
      AccountPlans: {
        payload: Prisma.$AccountPlansPayload<ExtArgs>
        fields: Prisma.AccountPlansFieldRefs
        operations: {
          findUnique: {
            args: Prisma.AccountPlansFindUniqueArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$AccountPlansPayload> | null
          }
          findUniqueOrThrow: {
            args: Prisma.AccountPlansFindUniqueOrThrowArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$AccountPlansPayload>
          }
          findFirst: {
            args: Prisma.AccountPlansFindFirstArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$AccountPlansPayload> | null
          }
          findFirstOrThrow: {
            args: Prisma.AccountPlansFindFirstOrThrowArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$AccountPlansPayload>
          }
          findMany: {
            args: Prisma.AccountPlansFindManyArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$AccountPlansPayload>[]
          }
          create: {
            args: Prisma.AccountPlansCreateArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$AccountPlansPayload>
          }
          createMany: {
            args: Prisma.AccountPlansCreateManyArgs<ExtArgs>
            result: BatchPayload
          }
          createManyAndReturn: {
            args: Prisma.AccountPlansCreateManyAndReturnArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$AccountPlansPayload>[]
          }
          delete: {
            args: Prisma.AccountPlansDeleteArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$AccountPlansPayload>
          }
          update: {
            args: Prisma.AccountPlansUpdateArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$AccountPlansPayload>
          }
          deleteMany: {
            args: Prisma.AccountPlansDeleteManyArgs<ExtArgs>
            result: BatchPayload
          }
          updateMany: {
            args: Prisma.AccountPlansUpdateManyArgs<ExtArgs>
            result: BatchPayload
          }
          updateManyAndReturn: {
            args: Prisma.AccountPlansUpdateManyAndReturnArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$AccountPlansPayload>[]
          }
          upsert: {
            args: Prisma.AccountPlansUpsertArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$AccountPlansPayload>
          }
          aggregate: {
            args: Prisma.AccountPlansAggregateArgs<ExtArgs>
            result: $Utils.Optional<AggregateAccountPlans>
          }
          groupBy: {
            args: Prisma.AccountPlansGroupByArgs<ExtArgs>
            result: $Utils.Optional<AccountPlansGroupByOutputType>[]
          }
          count: {
            args: Prisma.AccountPlansCountArgs<ExtArgs>
            result: $Utils.Optional<AccountPlansCountAggregateOutputType> | number
          }
        }
      }
      SiteCount: {
        payload: Prisma.$SiteCountPayload<ExtArgs>
        fields: Prisma.SiteCountFieldRefs
        operations: {
          findUnique: {
            args: Prisma.SiteCountFindUniqueArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$SiteCountPayload> | null
          }
          findUniqueOrThrow: {
            args: Prisma.SiteCountFindUniqueOrThrowArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$SiteCountPayload>
          }
          findFirst: {
            args: Prisma.SiteCountFindFirstArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$SiteCountPayload> | null
          }
          findFirstOrThrow: {
            args: Prisma.SiteCountFindFirstOrThrowArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$SiteCountPayload>
          }
          findMany: {
            args: Prisma.SiteCountFindManyArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$SiteCountPayload>[]
          }
          create: {
            args: Prisma.SiteCountCreateArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$SiteCountPayload>
          }
          createMany: {
            args: Prisma.SiteCountCreateManyArgs<ExtArgs>
            result: BatchPayload
          }
          createManyAndReturn: {
            args: Prisma.SiteCountCreateManyAndReturnArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$SiteCountPayload>[]
          }
          delete: {
            args: Prisma.SiteCountDeleteArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$SiteCountPayload>
          }
          update: {
            args: Prisma.SiteCountUpdateArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$SiteCountPayload>
          }
          deleteMany: {
            args: Prisma.SiteCountDeleteManyArgs<ExtArgs>
            result: BatchPayload
          }
          updateMany: {
            args: Prisma.SiteCountUpdateManyArgs<ExtArgs>
            result: BatchPayload
          }
          updateManyAndReturn: {
            args: Prisma.SiteCountUpdateManyAndReturnArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$SiteCountPayload>[]
          }
          upsert: {
            args: Prisma.SiteCountUpsertArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$SiteCountPayload>
          }
          aggregate: {
            args: Prisma.SiteCountAggregateArgs<ExtArgs>
            result: $Utils.Optional<AggregateSiteCount>
          }
          groupBy: {
            args: Prisma.SiteCountGroupByArgs<ExtArgs>
            result: $Utils.Optional<SiteCountGroupByOutputType>[]
          }
          count: {
            args: Prisma.SiteCountCountArgs<ExtArgs>
            result: $Utils.Optional<SiteCountCountAggregateOutputType> | number
          }
        }
      }
      ProfileData: {
        payload: Prisma.$ProfileDataPayload<ExtArgs>
        fields: Prisma.ProfileDataFieldRefs
        operations: {
          findUnique: {
            args: Prisma.ProfileDataFindUniqueArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$ProfileDataPayload> | null
          }
          findUniqueOrThrow: {
            args: Prisma.ProfileDataFindUniqueOrThrowArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$ProfileDataPayload>
          }
          findFirst: {
            args: Prisma.ProfileDataFindFirstArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$ProfileDataPayload> | null
          }
          findFirstOrThrow: {
            args: Prisma.ProfileDataFindFirstOrThrowArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$ProfileDataPayload>
          }
          findMany: {
            args: Prisma.ProfileDataFindManyArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$ProfileDataPayload>[]
          }
          create: {
            args: Prisma.ProfileDataCreateArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$ProfileDataPayload>
          }
          createMany: {
            args: Prisma.ProfileDataCreateManyArgs<ExtArgs>
            result: BatchPayload
          }
          createManyAndReturn: {
            args: Prisma.ProfileDataCreateManyAndReturnArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$ProfileDataPayload>[]
          }
          delete: {
            args: Prisma.ProfileDataDeleteArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$ProfileDataPayload>
          }
          update: {
            args: Prisma.ProfileDataUpdateArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$ProfileDataPayload>
          }
          deleteMany: {
            args: Prisma.ProfileDataDeleteManyArgs<ExtArgs>
            result: BatchPayload
          }
          updateMany: {
            args: Prisma.ProfileDataUpdateManyArgs<ExtArgs>
            result: BatchPayload
          }
          updateManyAndReturn: {
            args: Prisma.ProfileDataUpdateManyAndReturnArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$ProfileDataPayload>[]
          }
          upsert: {
            args: Prisma.ProfileDataUpsertArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$ProfileDataPayload>
          }
          aggregate: {
            args: Prisma.ProfileDataAggregateArgs<ExtArgs>
            result: $Utils.Optional<AggregateProfileData>
          }
          groupBy: {
            args: Prisma.ProfileDataGroupByArgs<ExtArgs>
            result: $Utils.Optional<ProfileDataGroupByOutputType>[]
          }
          count: {
            args: Prisma.ProfileDataCountArgs<ExtArgs>
            result: $Utils.Optional<ProfileDataCountAggregateOutputType> | number
          }
        }
      }
      ResumeLink: {
        payload: Prisma.$ResumeLinkPayload<ExtArgs>
        fields: Prisma.ResumeLinkFieldRefs
        operations: {
          findUnique: {
            args: Prisma.ResumeLinkFindUniqueArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$ResumeLinkPayload> | null
          }
          findUniqueOrThrow: {
            args: Prisma.ResumeLinkFindUniqueOrThrowArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$ResumeLinkPayload>
          }
          findFirst: {
            args: Prisma.ResumeLinkFindFirstArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$ResumeLinkPayload> | null
          }
          findFirstOrThrow: {
            args: Prisma.ResumeLinkFindFirstOrThrowArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$ResumeLinkPayload>
          }
          findMany: {
            args: Prisma.ResumeLinkFindManyArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$ResumeLinkPayload>[]
          }
          create: {
            args: Prisma.ResumeLinkCreateArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$ResumeLinkPayload>
          }
          createMany: {
            args: Prisma.ResumeLinkCreateManyArgs<ExtArgs>
            result: BatchPayload
          }
          createManyAndReturn: {
            args: Prisma.ResumeLinkCreateManyAndReturnArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$ResumeLinkPayload>[]
          }
          delete: {
            args: Prisma.ResumeLinkDeleteArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$ResumeLinkPayload>
          }
          update: {
            args: Prisma.ResumeLinkUpdateArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$ResumeLinkPayload>
          }
          deleteMany: {
            args: Prisma.ResumeLinkDeleteManyArgs<ExtArgs>
            result: BatchPayload
          }
          updateMany: {
            args: Prisma.ResumeLinkUpdateManyArgs<ExtArgs>
            result: BatchPayload
          }
          updateManyAndReturn: {
            args: Prisma.ResumeLinkUpdateManyAndReturnArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$ResumeLinkPayload>[]
          }
          upsert: {
            args: Prisma.ResumeLinkUpsertArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$ResumeLinkPayload>
          }
          aggregate: {
            args: Prisma.ResumeLinkAggregateArgs<ExtArgs>
            result: $Utils.Optional<AggregateResumeLink>
          }
          groupBy: {
            args: Prisma.ResumeLinkGroupByArgs<ExtArgs>
            result: $Utils.Optional<ResumeLinkGroupByOutputType>[]
          }
          count: {
            args: Prisma.ResumeLinkCountArgs<ExtArgs>
            result: $Utils.Optional<ResumeLinkCountAggregateOutputType> | number
          }
        }
      }
      PageTicket: {
        payload: Prisma.$PageTicketPayload<ExtArgs>
        fields: Prisma.PageTicketFieldRefs
        operations: {
          findUnique: {
            args: Prisma.PageTicketFindUniqueArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$PageTicketPayload> | null
          }
          findUniqueOrThrow: {
            args: Prisma.PageTicketFindUniqueOrThrowArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$PageTicketPayload>
          }
          findFirst: {
            args: Prisma.PageTicketFindFirstArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$PageTicketPayload> | null
          }
          findFirstOrThrow: {
            args: Prisma.PageTicketFindFirstOrThrowArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$PageTicketPayload>
          }
          findMany: {
            args: Prisma.PageTicketFindManyArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$PageTicketPayload>[]
          }
          create: {
            args: Prisma.PageTicketCreateArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$PageTicketPayload>
          }
          createMany: {
            args: Prisma.PageTicketCreateManyArgs<ExtArgs>
            result: BatchPayload
          }
          createManyAndReturn: {
            args: Prisma.PageTicketCreateManyAndReturnArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$PageTicketPayload>[]
          }
          delete: {
            args: Prisma.PageTicketDeleteArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$PageTicketPayload>
          }
          update: {
            args: Prisma.PageTicketUpdateArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$PageTicketPayload>
          }
          deleteMany: {
            args: Prisma.PageTicketDeleteManyArgs<ExtArgs>
            result: BatchPayload
          }
          updateMany: {
            args: Prisma.PageTicketUpdateManyArgs<ExtArgs>
            result: BatchPayload
          }
          updateManyAndReturn: {
            args: Prisma.PageTicketUpdateManyAndReturnArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$PageTicketPayload>[]
          }
          upsert: {
            args: Prisma.PageTicketUpsertArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$PageTicketPayload>
          }
          aggregate: {
            args: Prisma.PageTicketAggregateArgs<ExtArgs>
            result: $Utils.Optional<AggregatePageTicket>
          }
          groupBy: {
            args: Prisma.PageTicketGroupByArgs<ExtArgs>
            result: $Utils.Optional<PageTicketGroupByOutputType>[]
          }
          count: {
            args: Prisma.PageTicketCountArgs<ExtArgs>
            result: $Utils.Optional<PageTicketCountAggregateOutputType> | number
          }
        }
      }
      Job: {
        payload: Prisma.$JobPayload<ExtArgs>
        fields: Prisma.JobFieldRefs
        operations: {
          findUnique: {
            args: Prisma.JobFindUniqueArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$JobPayload> | null
          }
          findUniqueOrThrow: {
            args: Prisma.JobFindUniqueOrThrowArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$JobPayload>
          }
          findFirst: {
            args: Prisma.JobFindFirstArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$JobPayload> | null
          }
          findFirstOrThrow: {
            args: Prisma.JobFindFirstOrThrowArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$JobPayload>
          }
          findMany: {
            args: Prisma.JobFindManyArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$JobPayload>[]
          }
          create: {
            args: Prisma.JobCreateArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$JobPayload>
          }
          createMany: {
            args: Prisma.JobCreateManyArgs<ExtArgs>
            result: BatchPayload
          }
          createManyAndReturn: {
            args: Prisma.JobCreateManyAndReturnArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$JobPayload>[]
          }
          delete: {
            args: Prisma.JobDeleteArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$JobPayload>
          }
          update: {
            args: Prisma.JobUpdateArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$JobPayload>
          }
          deleteMany: {
            args: Prisma.JobDeleteManyArgs<ExtArgs>
            result: BatchPayload
          }
          updateMany: {
            args: Prisma.JobUpdateManyArgs<ExtArgs>
            result: BatchPayload
          }
          updateManyAndReturn: {
            args: Prisma.JobUpdateManyAndReturnArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$JobPayload>[]
          }
          upsert: {
            args: Prisma.JobUpsertArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$JobPayload>
          }
          aggregate: {
            args: Prisma.JobAggregateArgs<ExtArgs>
            result: $Utils.Optional<AggregateJob>
          }
          groupBy: {
            args: Prisma.JobGroupByArgs<ExtArgs>
            result: $Utils.Optional<JobGroupByOutputType>[]
          }
          count: {
            args: Prisma.JobCountArgs<ExtArgs>
            result: $Utils.Optional<JobCountAggregateOutputType> | number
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
    organization?: OrganizationOmit
    organizationBrand?: OrganizationBrandOmit
    clientName?: ClientNameOmit
    employee?: EmployeeOmit
    organizationManager?: OrganizationManagerOmit
    userPreferences?: UserPreferencesOmit
    usageCounter?: UsageCounterOmit
    accountPlans?: AccountPlansOmit
    siteCount?: SiteCountOmit
    profileData?: ProfileDataOmit
    resumeLink?: ResumeLinkOmit
    pageTicket?: PageTicketOmit
    job?: JobOmit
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
   * Count Type UserCountOutputType
   */

  export type UserCountOutputType = {
    profileData: number
    jobs: number
    resumeLinks: number
  }

  export type UserCountOutputTypeSelect<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    profileData?: boolean | UserCountOutputTypeCountProfileDataArgs
    jobs?: boolean | UserCountOutputTypeCountJobsArgs
    resumeLinks?: boolean | UserCountOutputTypeCountResumeLinksArgs
  }

  // Custom InputTypes
  /**
   * UserCountOutputType without action
   */
  export type UserCountOutputTypeDefaultArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the UserCountOutputType
     */
    select?: UserCountOutputTypeSelect<ExtArgs> | null
  }

  /**
   * UserCountOutputType without action
   */
  export type UserCountOutputTypeCountProfileDataArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    where?: ProfileDataWhereInput
  }

  /**
   * UserCountOutputType without action
   */
  export type UserCountOutputTypeCountJobsArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    where?: JobWhereInput
  }

  /**
   * UserCountOutputType without action
   */
  export type UserCountOutputTypeCountResumeLinksArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    where?: ResumeLinkWhereInput
  }


  /**
   * Count Type OrganizationCountOutputType
   */

  export type OrganizationCountOutputType = {
    users: number
    managers: number
    employees: number
    profileData: number
    clientNames: number
  }

  export type OrganizationCountOutputTypeSelect<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    users?: boolean | OrganizationCountOutputTypeCountUsersArgs
    managers?: boolean | OrganizationCountOutputTypeCountManagersArgs
    employees?: boolean | OrganizationCountOutputTypeCountEmployeesArgs
    profileData?: boolean | OrganizationCountOutputTypeCountProfileDataArgs
    clientNames?: boolean | OrganizationCountOutputTypeCountClientNamesArgs
  }

  // Custom InputTypes
  /**
   * OrganizationCountOutputType without action
   */
  export type OrganizationCountOutputTypeDefaultArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the OrganizationCountOutputType
     */
    select?: OrganizationCountOutputTypeSelect<ExtArgs> | null
  }

  /**
   * OrganizationCountOutputType without action
   */
  export type OrganizationCountOutputTypeCountUsersArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    where?: UserWhereInput
  }

  /**
   * OrganizationCountOutputType without action
   */
  export type OrganizationCountOutputTypeCountManagersArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    where?: OrganizationManagerWhereInput
  }

  /**
   * OrganizationCountOutputType without action
   */
  export type OrganizationCountOutputTypeCountEmployeesArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    where?: EmployeeWhereInput
  }

  /**
   * OrganizationCountOutputType without action
   */
  export type OrganizationCountOutputTypeCountProfileDataArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    where?: ProfileDataWhereInput
  }

  /**
   * OrganizationCountOutputType without action
   */
  export type OrganizationCountOutputTypeCountClientNamesArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    where?: ClientNameWhereInput
  }


  /**
   * Count Type EmployeeCountOutputType
   */

  export type EmployeeCountOutputType = {
    profileData: number
  }

  export type EmployeeCountOutputTypeSelect<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    profileData?: boolean | EmployeeCountOutputTypeCountProfileDataArgs
  }

  // Custom InputTypes
  /**
   * EmployeeCountOutputType without action
   */
  export type EmployeeCountOutputTypeDefaultArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the EmployeeCountOutputType
     */
    select?: EmployeeCountOutputTypeSelect<ExtArgs> | null
  }

  /**
   * EmployeeCountOutputType without action
   */
  export type EmployeeCountOutputTypeCountProfileDataArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    where?: ProfileDataWhereInput
  }


  /**
   * Count Type ProfileDataCountOutputType
   */

  export type ProfileDataCountOutputType = {
    links: number
    jobs: number
  }

  export type ProfileDataCountOutputTypeSelect<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    links?: boolean | ProfileDataCountOutputTypeCountLinksArgs
    jobs?: boolean | ProfileDataCountOutputTypeCountJobsArgs
  }

  // Custom InputTypes
  /**
   * ProfileDataCountOutputType without action
   */
  export type ProfileDataCountOutputTypeDefaultArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the ProfileDataCountOutputType
     */
    select?: ProfileDataCountOutputTypeSelect<ExtArgs> | null
  }

  /**
   * ProfileDataCountOutputType without action
   */
  export type ProfileDataCountOutputTypeCountLinksArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    where?: ResumeLinkWhereInput
  }

  /**
   * ProfileDataCountOutputType without action
   */
  export type ProfileDataCountOutputTypeCountJobsArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    where?: JobWhereInput
  }


  /**
   * Count Type ResumeLinkCountOutputType
   */

  export type ResumeLinkCountOutputType = {
    tickets: number
    jobs: number
  }

  export type ResumeLinkCountOutputTypeSelect<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    tickets?: boolean | ResumeLinkCountOutputTypeCountTicketsArgs
    jobs?: boolean | ResumeLinkCountOutputTypeCountJobsArgs
  }

  // Custom InputTypes
  /**
   * ResumeLinkCountOutputType without action
   */
  export type ResumeLinkCountOutputTypeDefaultArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the ResumeLinkCountOutputType
     */
    select?: ResumeLinkCountOutputTypeSelect<ExtArgs> | null
  }

  /**
   * ResumeLinkCountOutputType without action
   */
  export type ResumeLinkCountOutputTypeCountTicketsArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    where?: PageTicketWhereInput
  }

  /**
   * ResumeLinkCountOutputType without action
   */
  export type ResumeLinkCountOutputTypeCountJobsArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    where?: JobWhereInput
  }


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
    createdAt: Date | null
    deletedAt: Date | null
    sharingBlockedAt: Date | null
    organizationId: string | null
    deactivatedAt: Date | null
  }

  export type UserMaxAggregateOutputType = {
    id: string | null
    createdAt: Date | null
    deletedAt: Date | null
    sharingBlockedAt: Date | null
    organizationId: string | null
    deactivatedAt: Date | null
  }

  export type UserCountAggregateOutputType = {
    id: number
    createdAt: number
    deletedAt: number
    sharingBlockedAt: number
    organizationId: number
    deactivatedAt: number
    _all: number
  }


  export type UserMinAggregateInputType = {
    id?: true
    createdAt?: true
    deletedAt?: true
    sharingBlockedAt?: true
    organizationId?: true
    deactivatedAt?: true
  }

  export type UserMaxAggregateInputType = {
    id?: true
    createdAt?: true
    deletedAt?: true
    sharingBlockedAt?: true
    organizationId?: true
    deactivatedAt?: true
  }

  export type UserCountAggregateInputType = {
    id?: true
    createdAt?: true
    deletedAt?: true
    sharingBlockedAt?: true
    organizationId?: true
    deactivatedAt?: true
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
    createdAt: Date
    deletedAt: Date | null
    sharingBlockedAt: Date | null
    organizationId: string | null
    deactivatedAt: Date | null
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
    createdAt?: boolean
    deletedAt?: boolean
    sharingBlockedAt?: boolean
    organizationId?: boolean
    deactivatedAt?: boolean
    organization?: boolean | User$organizationArgs<ExtArgs>
    employee?: boolean | User$employeeArgs<ExtArgs>
    manager?: boolean | User$managerArgs<ExtArgs>
    profileData?: boolean | User$profileDataArgs<ExtArgs>
    jobs?: boolean | User$jobsArgs<ExtArgs>
    preferences?: boolean | User$preferencesArgs<ExtArgs>
    resumeLinks?: boolean | User$resumeLinksArgs<ExtArgs>
    _count?: boolean | UserCountOutputTypeDefaultArgs<ExtArgs>
  }, ExtArgs["result"]["user"]>

  export type UserSelectCreateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetSelect<{
    id?: boolean
    createdAt?: boolean
    deletedAt?: boolean
    sharingBlockedAt?: boolean
    organizationId?: boolean
    deactivatedAt?: boolean
    organization?: boolean | User$organizationArgs<ExtArgs>
  }, ExtArgs["result"]["user"]>

  export type UserSelectUpdateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetSelect<{
    id?: boolean
    createdAt?: boolean
    deletedAt?: boolean
    sharingBlockedAt?: boolean
    organizationId?: boolean
    deactivatedAt?: boolean
    organization?: boolean | User$organizationArgs<ExtArgs>
  }, ExtArgs["result"]["user"]>

  export type UserSelectScalar = {
    id?: boolean
    createdAt?: boolean
    deletedAt?: boolean
    sharingBlockedAt?: boolean
    organizationId?: boolean
    deactivatedAt?: boolean
  }

  export type UserOmit<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetOmit<"id" | "createdAt" | "deletedAt" | "sharingBlockedAt" | "organizationId" | "deactivatedAt", ExtArgs["result"]["user"]>
  export type UserInclude<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    organization?: boolean | User$organizationArgs<ExtArgs>
    employee?: boolean | User$employeeArgs<ExtArgs>
    manager?: boolean | User$managerArgs<ExtArgs>
    profileData?: boolean | User$profileDataArgs<ExtArgs>
    jobs?: boolean | User$jobsArgs<ExtArgs>
    preferences?: boolean | User$preferencesArgs<ExtArgs>
    resumeLinks?: boolean | User$resumeLinksArgs<ExtArgs>
    _count?: boolean | UserCountOutputTypeDefaultArgs<ExtArgs>
  }
  export type UserIncludeCreateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    organization?: boolean | User$organizationArgs<ExtArgs>
  }
  export type UserIncludeUpdateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    organization?: boolean | User$organizationArgs<ExtArgs>
  }

  export type $UserPayload<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    name: "User"
    objects: {
      organization: Prisma.$OrganizationPayload<ExtArgs> | null
      employee: Prisma.$EmployeePayload<ExtArgs> | null
      manager: Prisma.$OrganizationManagerPayload<ExtArgs> | null
      profileData: Prisma.$ProfileDataPayload<ExtArgs>[]
      jobs: Prisma.$JobPayload<ExtArgs>[]
      preferences: Prisma.$UserPreferencesPayload<ExtArgs> | null
      resumeLinks: Prisma.$ResumeLinkPayload<ExtArgs>[]
    }
    scalars: $Extensions.GetPayloadResult<{
      /**
       * The id issued by the auth service.
       */
      id: string
      createdAt: Date
      deletedAt: Date | null
      /**
       * When an admin stopped the user from sharing resumes: their links open for
       * nobody and new ones are refused.
       */
      sharingBlockedAt: Date | null
      /**
       * The company the account belongs to, for good; empty for an individual.
       */
      organizationId: string | null
      /**
       * When the company stopped the account. `auth` lets nobody sign in to it, and
       * this ends what an access token would still allow.
       */
      deactivatedAt: Date | null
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
    organization<T extends User$organizationArgs<ExtArgs> = {}>(args?: Subset<T, User$organizationArgs<ExtArgs>>): Prisma__OrganizationClient<$Result.GetResult<Prisma.$OrganizationPayload<ExtArgs>, T, "findUniqueOrThrow", GlobalOmitOptions> | null, null, ExtArgs, GlobalOmitOptions>
    employee<T extends User$employeeArgs<ExtArgs> = {}>(args?: Subset<T, User$employeeArgs<ExtArgs>>): Prisma__EmployeeClient<$Result.GetResult<Prisma.$EmployeePayload<ExtArgs>, T, "findUniqueOrThrow", GlobalOmitOptions> | null, null, ExtArgs, GlobalOmitOptions>
    manager<T extends User$managerArgs<ExtArgs> = {}>(args?: Subset<T, User$managerArgs<ExtArgs>>): Prisma__OrganizationManagerClient<$Result.GetResult<Prisma.$OrganizationManagerPayload<ExtArgs>, T, "findUniqueOrThrow", GlobalOmitOptions> | null, null, ExtArgs, GlobalOmitOptions>
    profileData<T extends User$profileDataArgs<ExtArgs> = {}>(args?: Subset<T, User$profileDataArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$ProfileDataPayload<ExtArgs>, T, "findMany", GlobalOmitOptions> | Null>
    jobs<T extends User$jobsArgs<ExtArgs> = {}>(args?: Subset<T, User$jobsArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$JobPayload<ExtArgs>, T, "findMany", GlobalOmitOptions> | Null>
    preferences<T extends User$preferencesArgs<ExtArgs> = {}>(args?: Subset<T, User$preferencesArgs<ExtArgs>>): Prisma__UserPreferencesClient<$Result.GetResult<Prisma.$UserPreferencesPayload<ExtArgs>, T, "findUniqueOrThrow", GlobalOmitOptions> | null, null, ExtArgs, GlobalOmitOptions>
    resumeLinks<T extends User$resumeLinksArgs<ExtArgs> = {}>(args?: Subset<T, User$resumeLinksArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$ResumeLinkPayload<ExtArgs>, T, "findMany", GlobalOmitOptions> | Null>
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
    readonly createdAt: FieldRef<"User", 'DateTime'>
    readonly deletedAt: FieldRef<"User", 'DateTime'>
    readonly sharingBlockedAt: FieldRef<"User", 'DateTime'>
    readonly organizationId: FieldRef<"User", 'String'>
    readonly deactivatedAt: FieldRef<"User", 'DateTime'>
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
     * Choose, which related nodes to fetch as well
     */
    include?: UserInclude<ExtArgs> | null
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
     * Choose, which related nodes to fetch as well
     */
    include?: UserInclude<ExtArgs> | null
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
     * Choose, which related nodes to fetch as well
     */
    include?: UserInclude<ExtArgs> | null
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
     * Choose, which related nodes to fetch as well
     */
    include?: UserInclude<ExtArgs> | null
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
     * Choose, which related nodes to fetch as well
     */
    include?: UserInclude<ExtArgs> | null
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
     * Choose, which related nodes to fetch as well
     */
    include?: UserInclude<ExtArgs> | null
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
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: UserIncludeCreateManyAndReturn<ExtArgs> | null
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
     * Choose, which related nodes to fetch as well
     */
    include?: UserInclude<ExtArgs> | null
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
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: UserIncludeUpdateManyAndReturn<ExtArgs> | null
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
     * Choose, which related nodes to fetch as well
     */
    include?: UserInclude<ExtArgs> | null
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
     * Choose, which related nodes to fetch as well
     */
    include?: UserInclude<ExtArgs> | null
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
   * User.organization
   */
  export type User$organizationArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Organization
     */
    select?: OrganizationSelect<ExtArgs> | null
    /**
     * Omit specific fields from the Organization
     */
    omit?: OrganizationOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: OrganizationInclude<ExtArgs> | null
    where?: OrganizationWhereInput
  }

  /**
   * User.employee
   */
  export type User$employeeArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Employee
     */
    select?: EmployeeSelect<ExtArgs> | null
    /**
     * Omit specific fields from the Employee
     */
    omit?: EmployeeOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: EmployeeInclude<ExtArgs> | null
    where?: EmployeeWhereInput
  }

  /**
   * User.manager
   */
  export type User$managerArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the OrganizationManager
     */
    select?: OrganizationManagerSelect<ExtArgs> | null
    /**
     * Omit specific fields from the OrganizationManager
     */
    omit?: OrganizationManagerOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: OrganizationManagerInclude<ExtArgs> | null
    where?: OrganizationManagerWhereInput
  }

  /**
   * User.profileData
   */
  export type User$profileDataArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the ProfileData
     */
    select?: ProfileDataSelect<ExtArgs> | null
    /**
     * Omit specific fields from the ProfileData
     */
    omit?: ProfileDataOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: ProfileDataInclude<ExtArgs> | null
    where?: ProfileDataWhereInput
    orderBy?: ProfileDataOrderByWithRelationInput | ProfileDataOrderByWithRelationInput[]
    cursor?: ProfileDataWhereUniqueInput
    take?: number
    skip?: number
    distinct?: ProfileDataScalarFieldEnum | ProfileDataScalarFieldEnum[]
  }

  /**
   * User.jobs
   */
  export type User$jobsArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Job
     */
    select?: JobSelect<ExtArgs> | null
    /**
     * Omit specific fields from the Job
     */
    omit?: JobOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: JobInclude<ExtArgs> | null
    where?: JobWhereInput
    orderBy?: JobOrderByWithRelationInput | JobOrderByWithRelationInput[]
    cursor?: JobWhereUniqueInput
    take?: number
    skip?: number
    distinct?: JobScalarFieldEnum | JobScalarFieldEnum[]
  }

  /**
   * User.preferences
   */
  export type User$preferencesArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the UserPreferences
     */
    select?: UserPreferencesSelect<ExtArgs> | null
    /**
     * Omit specific fields from the UserPreferences
     */
    omit?: UserPreferencesOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: UserPreferencesInclude<ExtArgs> | null
    where?: UserPreferencesWhereInput
  }

  /**
   * User.resumeLinks
   */
  export type User$resumeLinksArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the ResumeLink
     */
    select?: ResumeLinkSelect<ExtArgs> | null
    /**
     * Omit specific fields from the ResumeLink
     */
    omit?: ResumeLinkOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: ResumeLinkInclude<ExtArgs> | null
    where?: ResumeLinkWhereInput
    orderBy?: ResumeLinkOrderByWithRelationInput | ResumeLinkOrderByWithRelationInput[]
    cursor?: ResumeLinkWhereUniqueInput
    take?: number
    skip?: number
    distinct?: ResumeLinkScalarFieldEnum | ResumeLinkScalarFieldEnum[]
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
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: UserInclude<ExtArgs> | null
  }


  /**
   * Model Organization
   */

  export type AggregateOrganization = {
    _count: OrganizationCountAggregateOutputType | null
    _min: OrganizationMinAggregateOutputType | null
    _max: OrganizationMaxAggregateOutputType | null
  }

  export type OrganizationMinAggregateOutputType = {
    id: string | null
    name: string | null
    limitsId: string | null
    createdAt: Date | null
  }

  export type OrganizationMaxAggregateOutputType = {
    id: string | null
    name: string | null
    limitsId: string | null
    createdAt: Date | null
  }

  export type OrganizationCountAggregateOutputType = {
    id: number
    name: number
    limitsId: number
    createdAt: number
    _all: number
  }


  export type OrganizationMinAggregateInputType = {
    id?: true
    name?: true
    limitsId?: true
    createdAt?: true
  }

  export type OrganizationMaxAggregateInputType = {
    id?: true
    name?: true
    limitsId?: true
    createdAt?: true
  }

  export type OrganizationCountAggregateInputType = {
    id?: true
    name?: true
    limitsId?: true
    createdAt?: true
    _all?: true
  }

  export type OrganizationAggregateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Filter which Organization to aggregate.
     */
    where?: OrganizationWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of Organizations to fetch.
     */
    orderBy?: OrganizationOrderByWithRelationInput | OrganizationOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the start position
     */
    cursor?: OrganizationWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` Organizations from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` Organizations.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Count returned Organizations
    **/
    _count?: true | OrganizationCountAggregateInputType
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Select which fields to find the minimum value
    **/
    _min?: OrganizationMinAggregateInputType
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Select which fields to find the maximum value
    **/
    _max?: OrganizationMaxAggregateInputType
  }

  export type GetOrganizationAggregateType<T extends OrganizationAggregateArgs> = {
        [P in keyof T & keyof AggregateOrganization]: P extends '_count' | 'count'
      ? T[P] extends true
        ? number
        : GetScalarType<T[P], AggregateOrganization[P]>
      : GetScalarType<T[P], AggregateOrganization[P]>
  }




  export type OrganizationGroupByArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    where?: OrganizationWhereInput
    orderBy?: OrganizationOrderByWithAggregationInput | OrganizationOrderByWithAggregationInput[]
    by: OrganizationScalarFieldEnum[] | OrganizationScalarFieldEnum
    having?: OrganizationScalarWhereWithAggregatesInput
    take?: number
    skip?: number
    _count?: OrganizationCountAggregateInputType | true
    _min?: OrganizationMinAggregateInputType
    _max?: OrganizationMaxAggregateInputType
  }

  export type OrganizationGroupByOutputType = {
    id: string
    name: string
    limitsId: string
    createdAt: Date
    _count: OrganizationCountAggregateOutputType | null
    _min: OrganizationMinAggregateOutputType | null
    _max: OrganizationMaxAggregateOutputType | null
  }

  type GetOrganizationGroupByPayload<T extends OrganizationGroupByArgs> = Prisma.PrismaPromise<
    Array<
      PickEnumerable<OrganizationGroupByOutputType, T['by']> &
        {
          [P in ((keyof T) & (keyof OrganizationGroupByOutputType))]: P extends '_count'
            ? T[P] extends boolean
              ? number
              : GetScalarType<T[P], OrganizationGroupByOutputType[P]>
            : GetScalarType<T[P], OrganizationGroupByOutputType[P]>
        }
      >
    >


  export type OrganizationSelect<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetSelect<{
    id?: boolean
    name?: boolean
    limitsId?: boolean
    createdAt?: boolean
    users?: boolean | Organization$usersArgs<ExtArgs>
    managers?: boolean | Organization$managersArgs<ExtArgs>
    employees?: boolean | Organization$employeesArgs<ExtArgs>
    profileData?: boolean | Organization$profileDataArgs<ExtArgs>
    brand?: boolean | Organization$brandArgs<ExtArgs>
    clientNames?: boolean | Organization$clientNamesArgs<ExtArgs>
    _count?: boolean | OrganizationCountOutputTypeDefaultArgs<ExtArgs>
  }, ExtArgs["result"]["organization"]>

  export type OrganizationSelectCreateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetSelect<{
    id?: boolean
    name?: boolean
    limitsId?: boolean
    createdAt?: boolean
  }, ExtArgs["result"]["organization"]>

  export type OrganizationSelectUpdateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetSelect<{
    id?: boolean
    name?: boolean
    limitsId?: boolean
    createdAt?: boolean
  }, ExtArgs["result"]["organization"]>

  export type OrganizationSelectScalar = {
    id?: boolean
    name?: boolean
    limitsId?: boolean
    createdAt?: boolean
  }

  export type OrganizationOmit<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetOmit<"id" | "name" | "limitsId" | "createdAt", ExtArgs["result"]["organization"]>
  export type OrganizationInclude<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    users?: boolean | Organization$usersArgs<ExtArgs>
    managers?: boolean | Organization$managersArgs<ExtArgs>
    employees?: boolean | Organization$employeesArgs<ExtArgs>
    profileData?: boolean | Organization$profileDataArgs<ExtArgs>
    brand?: boolean | Organization$brandArgs<ExtArgs>
    clientNames?: boolean | Organization$clientNamesArgs<ExtArgs>
    _count?: boolean | OrganizationCountOutputTypeDefaultArgs<ExtArgs>
  }
  export type OrganizationIncludeCreateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {}
  export type OrganizationIncludeUpdateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {}

  export type $OrganizationPayload<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    name: "Organization"
    objects: {
      users: Prisma.$UserPayload<ExtArgs>[]
      managers: Prisma.$OrganizationManagerPayload<ExtArgs>[]
      employees: Prisma.$EmployeePayload<ExtArgs>[]
      profileData: Prisma.$ProfileDataPayload<ExtArgs>[]
      brand: Prisma.$OrganizationBrandPayload<ExtArgs> | null
      clientNames: Prisma.$ClientNamePayload<ExtArgs>[]
    }
    scalars: $Extensions.GetPayloadResult<{
      id: string
      name: string
      /**
       * The `limitsId` of its owner, under which the uses of all its people count: a
       * new company of the same person goes on with them.
       */
      limitsId: string
      createdAt: Date
    }, ExtArgs["result"]["organization"]>
    composites: {}
  }

  type OrganizationGetPayload<S extends boolean | null | undefined | OrganizationDefaultArgs> = $Result.GetResult<Prisma.$OrganizationPayload, S>

  type OrganizationCountArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> =
    Omit<OrganizationFindManyArgs, 'select' | 'include' | 'distinct' | 'omit'> & {
      select?: OrganizationCountAggregateInputType | true
    }

  export interface OrganizationDelegate<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs, GlobalOmitOptions = {}> {
    [K: symbol]: { types: Prisma.TypeMap<ExtArgs>['model']['Organization'], meta: { name: 'Organization' } }
    /**
     * Find zero or one Organization that matches the filter.
     * @param {OrganizationFindUniqueArgs} args - Arguments to find a Organization
     * @example
     * // Get one Organization
     * const organization = await prisma.organization.findUnique({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findUnique<T extends OrganizationFindUniqueArgs>(args: SelectSubset<T, OrganizationFindUniqueArgs<ExtArgs>>): Prisma__OrganizationClient<$Result.GetResult<Prisma.$OrganizationPayload<ExtArgs>, T, "findUnique", GlobalOmitOptions> | null, null, ExtArgs, GlobalOmitOptions>

    /**
     * Find one Organization that matches the filter or throw an error with `error.code='P2025'`
     * if no matches were found.
     * @param {OrganizationFindUniqueOrThrowArgs} args - Arguments to find a Organization
     * @example
     * // Get one Organization
     * const organization = await prisma.organization.findUniqueOrThrow({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findUniqueOrThrow<T extends OrganizationFindUniqueOrThrowArgs>(args: SelectSubset<T, OrganizationFindUniqueOrThrowArgs<ExtArgs>>): Prisma__OrganizationClient<$Result.GetResult<Prisma.$OrganizationPayload<ExtArgs>, T, "findUniqueOrThrow", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Find the first Organization that matches the filter.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {OrganizationFindFirstArgs} args - Arguments to find a Organization
     * @example
     * // Get one Organization
     * const organization = await prisma.organization.findFirst({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findFirst<T extends OrganizationFindFirstArgs>(args?: SelectSubset<T, OrganizationFindFirstArgs<ExtArgs>>): Prisma__OrganizationClient<$Result.GetResult<Prisma.$OrganizationPayload<ExtArgs>, T, "findFirst", GlobalOmitOptions> | null, null, ExtArgs, GlobalOmitOptions>

    /**
     * Find the first Organization that matches the filter or
     * throw `PrismaKnownClientError` with `P2025` code if no matches were found.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {OrganizationFindFirstOrThrowArgs} args - Arguments to find a Organization
     * @example
     * // Get one Organization
     * const organization = await prisma.organization.findFirstOrThrow({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findFirstOrThrow<T extends OrganizationFindFirstOrThrowArgs>(args?: SelectSubset<T, OrganizationFindFirstOrThrowArgs<ExtArgs>>): Prisma__OrganizationClient<$Result.GetResult<Prisma.$OrganizationPayload<ExtArgs>, T, "findFirstOrThrow", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Find zero or more Organizations that matches the filter.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {OrganizationFindManyArgs} args - Arguments to filter and select certain fields only.
     * @example
     * // Get all Organizations
     * const organizations = await prisma.organization.findMany()
     * 
     * // Get first 10 Organizations
     * const organizations = await prisma.organization.findMany({ take: 10 })
     * 
     * // Only select the `id`
     * const organizationWithIdOnly = await prisma.organization.findMany({ select: { id: true } })
     * 
     */
    findMany<T extends OrganizationFindManyArgs>(args?: SelectSubset<T, OrganizationFindManyArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$OrganizationPayload<ExtArgs>, T, "findMany", GlobalOmitOptions>>

    /**
     * Create a Organization.
     * @param {OrganizationCreateArgs} args - Arguments to create a Organization.
     * @example
     * // Create one Organization
     * const Organization = await prisma.organization.create({
     *   data: {
     *     // ... data to create a Organization
     *   }
     * })
     * 
     */
    create<T extends OrganizationCreateArgs>(args: SelectSubset<T, OrganizationCreateArgs<ExtArgs>>): Prisma__OrganizationClient<$Result.GetResult<Prisma.$OrganizationPayload<ExtArgs>, T, "create", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Create many Organizations.
     * @param {OrganizationCreateManyArgs} args - Arguments to create many Organizations.
     * @example
     * // Create many Organizations
     * const organization = await prisma.organization.createMany({
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     *     
     */
    createMany<T extends OrganizationCreateManyArgs>(args?: SelectSubset<T, OrganizationCreateManyArgs<ExtArgs>>): Prisma.PrismaPromise<BatchPayload>

    /**
     * Create many Organizations and returns the data saved in the database.
     * @param {OrganizationCreateManyAndReturnArgs} args - Arguments to create many Organizations.
     * @example
     * // Create many Organizations
     * const organization = await prisma.organization.createManyAndReturn({
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * 
     * // Create many Organizations and only return the `id`
     * const organizationWithIdOnly = await prisma.organization.createManyAndReturn({
     *   select: { id: true },
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * 
     */
    createManyAndReturn<T extends OrganizationCreateManyAndReturnArgs>(args?: SelectSubset<T, OrganizationCreateManyAndReturnArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$OrganizationPayload<ExtArgs>, T, "createManyAndReturn", GlobalOmitOptions>>

    /**
     * Delete a Organization.
     * @param {OrganizationDeleteArgs} args - Arguments to delete one Organization.
     * @example
     * // Delete one Organization
     * const Organization = await prisma.organization.delete({
     *   where: {
     *     // ... filter to delete one Organization
     *   }
     * })
     * 
     */
    delete<T extends OrganizationDeleteArgs>(args: SelectSubset<T, OrganizationDeleteArgs<ExtArgs>>): Prisma__OrganizationClient<$Result.GetResult<Prisma.$OrganizationPayload<ExtArgs>, T, "delete", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Update one Organization.
     * @param {OrganizationUpdateArgs} args - Arguments to update one Organization.
     * @example
     * // Update one Organization
     * const organization = await prisma.organization.update({
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: {
     *     // ... provide data here
     *   }
     * })
     * 
     */
    update<T extends OrganizationUpdateArgs>(args: SelectSubset<T, OrganizationUpdateArgs<ExtArgs>>): Prisma__OrganizationClient<$Result.GetResult<Prisma.$OrganizationPayload<ExtArgs>, T, "update", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Delete zero or more Organizations.
     * @param {OrganizationDeleteManyArgs} args - Arguments to filter Organizations to delete.
     * @example
     * // Delete a few Organizations
     * const { count } = await prisma.organization.deleteMany({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     * 
     */
    deleteMany<T extends OrganizationDeleteManyArgs>(args?: SelectSubset<T, OrganizationDeleteManyArgs<ExtArgs>>): Prisma.PrismaPromise<BatchPayload>

    /**
     * Update zero or more Organizations.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {OrganizationUpdateManyArgs} args - Arguments to update one or more rows.
     * @example
     * // Update many Organizations
     * const organization = await prisma.organization.updateMany({
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: {
     *     // ... provide data here
     *   }
     * })
     * 
     */
    updateMany<T extends OrganizationUpdateManyArgs>(args: SelectSubset<T, OrganizationUpdateManyArgs<ExtArgs>>): Prisma.PrismaPromise<BatchPayload>

    /**
     * Update zero or more Organizations and returns the data updated in the database.
     * @param {OrganizationUpdateManyAndReturnArgs} args - Arguments to update many Organizations.
     * @example
     * // Update many Organizations
     * const organization = await prisma.organization.updateManyAndReturn({
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * 
     * // Update zero or more Organizations and only return the `id`
     * const organizationWithIdOnly = await prisma.organization.updateManyAndReturn({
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
    updateManyAndReturn<T extends OrganizationUpdateManyAndReturnArgs>(args: SelectSubset<T, OrganizationUpdateManyAndReturnArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$OrganizationPayload<ExtArgs>, T, "updateManyAndReturn", GlobalOmitOptions>>

    /**
     * Create or update one Organization.
     * @param {OrganizationUpsertArgs} args - Arguments to update or create a Organization.
     * @example
     * // Update or create a Organization
     * const organization = await prisma.organization.upsert({
     *   create: {
     *     // ... data to create a Organization
     *   },
     *   update: {
     *     // ... in case it already exists, update
     *   },
     *   where: {
     *     // ... the filter for the Organization we want to update
     *   }
     * })
     */
    upsert<T extends OrganizationUpsertArgs>(args: SelectSubset<T, OrganizationUpsertArgs<ExtArgs>>): Prisma__OrganizationClient<$Result.GetResult<Prisma.$OrganizationPayload<ExtArgs>, T, "upsert", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>


    /**
     * Count the number of Organizations.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {OrganizationCountArgs} args - Arguments to filter Organizations to count.
     * @example
     * // Count the number of Organizations
     * const count = await prisma.organization.count({
     *   where: {
     *     // ... the filter for the Organizations we want to count
     *   }
     * })
    **/
    count<T extends OrganizationCountArgs>(
      args?: Subset<T, OrganizationCountArgs>,
    ): Prisma.PrismaPromise<
      T extends $Utils.Record<'select', any>
        ? T['select'] extends true
          ? number
          : GetScalarType<T['select'], OrganizationCountAggregateOutputType>
        : number
    >

    /**
     * Allows you to perform aggregations operations on a Organization.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {OrganizationAggregateArgs} args - Select which aggregations you would like to apply and on what fields.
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
    aggregate<T extends OrganizationAggregateArgs>(args: Subset<T, OrganizationAggregateArgs>): Prisma.PrismaPromise<GetOrganizationAggregateType<T>>

    /**
     * Group by Organization.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {OrganizationGroupByArgs} args - Group by arguments.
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
      T extends OrganizationGroupByArgs,
      HasSelectOrTake extends Or<
        Extends<'skip', Keys<T>>,
        Extends<'take', Keys<T>>
      >,
      OrderByArg extends True extends HasSelectOrTake
        ? { orderBy: OrganizationGroupByArgs['orderBy'] }
        : { orderBy?: OrganizationGroupByArgs['orderBy'] },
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
    >(args: SubsetIntersection<T, OrganizationGroupByArgs, OrderByArg> & InputErrors): {} extends InputErrors ? GetOrganizationGroupByPayload<T> : Prisma.PrismaPromise<InputErrors>
  /**
   * Fields of the Organization model
   */
  readonly fields: OrganizationFieldRefs;
  }

  /**
   * The delegate class that acts as a "Promise-like" for Organization.
   * Why is this prefixed with `Prisma__`?
   * Because we want to prevent naming conflicts as mentioned in
   * https://github.com/prisma/prisma-client-js/issues/707
   */
  export interface Prisma__OrganizationClient<T, Null = never, ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs, GlobalOmitOptions = {}> extends Prisma.PrismaPromise<T> {
    readonly [Symbol.toStringTag]: "PrismaPromise"
    users<T extends Organization$usersArgs<ExtArgs> = {}>(args?: Subset<T, Organization$usersArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$UserPayload<ExtArgs>, T, "findMany", GlobalOmitOptions> | Null>
    managers<T extends Organization$managersArgs<ExtArgs> = {}>(args?: Subset<T, Organization$managersArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$OrganizationManagerPayload<ExtArgs>, T, "findMany", GlobalOmitOptions> | Null>
    employees<T extends Organization$employeesArgs<ExtArgs> = {}>(args?: Subset<T, Organization$employeesArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$EmployeePayload<ExtArgs>, T, "findMany", GlobalOmitOptions> | Null>
    profileData<T extends Organization$profileDataArgs<ExtArgs> = {}>(args?: Subset<T, Organization$profileDataArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$ProfileDataPayload<ExtArgs>, T, "findMany", GlobalOmitOptions> | Null>
    brand<T extends Organization$brandArgs<ExtArgs> = {}>(args?: Subset<T, Organization$brandArgs<ExtArgs>>): Prisma__OrganizationBrandClient<$Result.GetResult<Prisma.$OrganizationBrandPayload<ExtArgs>, T, "findUniqueOrThrow", GlobalOmitOptions> | null, null, ExtArgs, GlobalOmitOptions>
    clientNames<T extends Organization$clientNamesArgs<ExtArgs> = {}>(args?: Subset<T, Organization$clientNamesArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$ClientNamePayload<ExtArgs>, T, "findMany", GlobalOmitOptions> | Null>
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
   * Fields of the Organization model
   */
  interface OrganizationFieldRefs {
    readonly id: FieldRef<"Organization", 'String'>
    readonly name: FieldRef<"Organization", 'String'>
    readonly limitsId: FieldRef<"Organization", 'String'>
    readonly createdAt: FieldRef<"Organization", 'DateTime'>
  }
    

  // Custom InputTypes
  /**
   * Organization findUnique
   */
  export type OrganizationFindUniqueArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Organization
     */
    select?: OrganizationSelect<ExtArgs> | null
    /**
     * Omit specific fields from the Organization
     */
    omit?: OrganizationOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: OrganizationInclude<ExtArgs> | null
    /**
     * Filter, which Organization to fetch.
     */
    where: OrganizationWhereUniqueInput
  }

  /**
   * Organization findUniqueOrThrow
   */
  export type OrganizationFindUniqueOrThrowArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Organization
     */
    select?: OrganizationSelect<ExtArgs> | null
    /**
     * Omit specific fields from the Organization
     */
    omit?: OrganizationOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: OrganizationInclude<ExtArgs> | null
    /**
     * Filter, which Organization to fetch.
     */
    where: OrganizationWhereUniqueInput
  }

  /**
   * Organization findFirst
   */
  export type OrganizationFindFirstArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Organization
     */
    select?: OrganizationSelect<ExtArgs> | null
    /**
     * Omit specific fields from the Organization
     */
    omit?: OrganizationOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: OrganizationInclude<ExtArgs> | null
    /**
     * Filter, which Organization to fetch.
     */
    where?: OrganizationWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of Organizations to fetch.
     */
    orderBy?: OrganizationOrderByWithRelationInput | OrganizationOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for searching for Organizations.
     */
    cursor?: OrganizationWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` Organizations from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` Organizations.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/distinct Distinct Docs}
     * 
     * Filter by unique combinations of Organizations.
     */
    distinct?: OrganizationScalarFieldEnum | OrganizationScalarFieldEnum[]
  }

  /**
   * Organization findFirstOrThrow
   */
  export type OrganizationFindFirstOrThrowArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Organization
     */
    select?: OrganizationSelect<ExtArgs> | null
    /**
     * Omit specific fields from the Organization
     */
    omit?: OrganizationOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: OrganizationInclude<ExtArgs> | null
    /**
     * Filter, which Organization to fetch.
     */
    where?: OrganizationWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of Organizations to fetch.
     */
    orderBy?: OrganizationOrderByWithRelationInput | OrganizationOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for searching for Organizations.
     */
    cursor?: OrganizationWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` Organizations from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` Organizations.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/distinct Distinct Docs}
     * 
     * Filter by unique combinations of Organizations.
     */
    distinct?: OrganizationScalarFieldEnum | OrganizationScalarFieldEnum[]
  }

  /**
   * Organization findMany
   */
  export type OrganizationFindManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Organization
     */
    select?: OrganizationSelect<ExtArgs> | null
    /**
     * Omit specific fields from the Organization
     */
    omit?: OrganizationOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: OrganizationInclude<ExtArgs> | null
    /**
     * Filter, which Organizations to fetch.
     */
    where?: OrganizationWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of Organizations to fetch.
     */
    orderBy?: OrganizationOrderByWithRelationInput | OrganizationOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for listing Organizations.
     */
    cursor?: OrganizationWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` Organizations from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` Organizations.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/distinct Distinct Docs}
     * 
     * Filter by unique combinations of Organizations.
     */
    distinct?: OrganizationScalarFieldEnum | OrganizationScalarFieldEnum[]
  }

  /**
   * Organization create
   */
  export type OrganizationCreateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Organization
     */
    select?: OrganizationSelect<ExtArgs> | null
    /**
     * Omit specific fields from the Organization
     */
    omit?: OrganizationOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: OrganizationInclude<ExtArgs> | null
    /**
     * The data needed to create a Organization.
     */
    data: XOR<OrganizationCreateInput, OrganizationUncheckedCreateInput>
  }

  /**
   * Organization createMany
   */
  export type OrganizationCreateManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * The data used to create many Organizations.
     */
    data: OrganizationCreateManyInput | OrganizationCreateManyInput[]
    skipDuplicates?: boolean
  }

  /**
   * Organization createManyAndReturn
   */
  export type OrganizationCreateManyAndReturnArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Organization
     */
    select?: OrganizationSelectCreateManyAndReturn<ExtArgs> | null
    /**
     * Omit specific fields from the Organization
     */
    omit?: OrganizationOmit<ExtArgs> | null
    /**
     * The data used to create many Organizations.
     */
    data: OrganizationCreateManyInput | OrganizationCreateManyInput[]
    skipDuplicates?: boolean
  }

  /**
   * Organization update
   */
  export type OrganizationUpdateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Organization
     */
    select?: OrganizationSelect<ExtArgs> | null
    /**
     * Omit specific fields from the Organization
     */
    omit?: OrganizationOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: OrganizationInclude<ExtArgs> | null
    /**
     * The data needed to update a Organization.
     */
    data: XOR<OrganizationUpdateInput, OrganizationUncheckedUpdateInput>
    /**
     * Choose, which Organization to update.
     */
    where: OrganizationWhereUniqueInput
  }

  /**
   * Organization updateMany
   */
  export type OrganizationUpdateManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * The data used to update Organizations.
     */
    data: XOR<OrganizationUpdateManyMutationInput, OrganizationUncheckedUpdateManyInput>
    /**
     * Filter which Organizations to update
     */
    where?: OrganizationWhereInput
    /**
     * Limit how many Organizations to update.
     */
    limit?: number
  }

  /**
   * Organization updateManyAndReturn
   */
  export type OrganizationUpdateManyAndReturnArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Organization
     */
    select?: OrganizationSelectUpdateManyAndReturn<ExtArgs> | null
    /**
     * Omit specific fields from the Organization
     */
    omit?: OrganizationOmit<ExtArgs> | null
    /**
     * The data used to update Organizations.
     */
    data: XOR<OrganizationUpdateManyMutationInput, OrganizationUncheckedUpdateManyInput>
    /**
     * Filter which Organizations to update
     */
    where?: OrganizationWhereInput
    /**
     * Limit how many Organizations to update.
     */
    limit?: number
  }

  /**
   * Organization upsert
   */
  export type OrganizationUpsertArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Organization
     */
    select?: OrganizationSelect<ExtArgs> | null
    /**
     * Omit specific fields from the Organization
     */
    omit?: OrganizationOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: OrganizationInclude<ExtArgs> | null
    /**
     * The filter to search for the Organization to update in case it exists.
     */
    where: OrganizationWhereUniqueInput
    /**
     * In case the Organization found by the `where` argument doesn't exist, create a new Organization with this data.
     */
    create: XOR<OrganizationCreateInput, OrganizationUncheckedCreateInput>
    /**
     * In case the Organization was found with the provided `where` argument, update it with this data.
     */
    update: XOR<OrganizationUpdateInput, OrganizationUncheckedUpdateInput>
  }

  /**
   * Organization delete
   */
  export type OrganizationDeleteArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Organization
     */
    select?: OrganizationSelect<ExtArgs> | null
    /**
     * Omit specific fields from the Organization
     */
    omit?: OrganizationOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: OrganizationInclude<ExtArgs> | null
    /**
     * Filter which Organization to delete.
     */
    where: OrganizationWhereUniqueInput
  }

  /**
   * Organization deleteMany
   */
  export type OrganizationDeleteManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Filter which Organizations to delete
     */
    where?: OrganizationWhereInput
    /**
     * Limit how many Organizations to delete.
     */
    limit?: number
  }

  /**
   * Organization.users
   */
  export type Organization$usersArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the User
     */
    select?: UserSelect<ExtArgs> | null
    /**
     * Omit specific fields from the User
     */
    omit?: UserOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: UserInclude<ExtArgs> | null
    where?: UserWhereInput
    orderBy?: UserOrderByWithRelationInput | UserOrderByWithRelationInput[]
    cursor?: UserWhereUniqueInput
    take?: number
    skip?: number
    distinct?: UserScalarFieldEnum | UserScalarFieldEnum[]
  }

  /**
   * Organization.managers
   */
  export type Organization$managersArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the OrganizationManager
     */
    select?: OrganizationManagerSelect<ExtArgs> | null
    /**
     * Omit specific fields from the OrganizationManager
     */
    omit?: OrganizationManagerOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: OrganizationManagerInclude<ExtArgs> | null
    where?: OrganizationManagerWhereInput
    orderBy?: OrganizationManagerOrderByWithRelationInput | OrganizationManagerOrderByWithRelationInput[]
    cursor?: OrganizationManagerWhereUniqueInput
    take?: number
    skip?: number
    distinct?: OrganizationManagerScalarFieldEnum | OrganizationManagerScalarFieldEnum[]
  }

  /**
   * Organization.employees
   */
  export type Organization$employeesArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Employee
     */
    select?: EmployeeSelect<ExtArgs> | null
    /**
     * Omit specific fields from the Employee
     */
    omit?: EmployeeOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: EmployeeInclude<ExtArgs> | null
    where?: EmployeeWhereInput
    orderBy?: EmployeeOrderByWithRelationInput | EmployeeOrderByWithRelationInput[]
    cursor?: EmployeeWhereUniqueInput
    take?: number
    skip?: number
    distinct?: EmployeeScalarFieldEnum | EmployeeScalarFieldEnum[]
  }

  /**
   * Organization.profileData
   */
  export type Organization$profileDataArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the ProfileData
     */
    select?: ProfileDataSelect<ExtArgs> | null
    /**
     * Omit specific fields from the ProfileData
     */
    omit?: ProfileDataOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: ProfileDataInclude<ExtArgs> | null
    where?: ProfileDataWhereInput
    orderBy?: ProfileDataOrderByWithRelationInput | ProfileDataOrderByWithRelationInput[]
    cursor?: ProfileDataWhereUniqueInput
    take?: number
    skip?: number
    distinct?: ProfileDataScalarFieldEnum | ProfileDataScalarFieldEnum[]
  }

  /**
   * Organization.brand
   */
  export type Organization$brandArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the OrganizationBrand
     */
    select?: OrganizationBrandSelect<ExtArgs> | null
    /**
     * Omit specific fields from the OrganizationBrand
     */
    omit?: OrganizationBrandOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: OrganizationBrandInclude<ExtArgs> | null
    where?: OrganizationBrandWhereInput
  }

  /**
   * Organization.clientNames
   */
  export type Organization$clientNamesArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the ClientName
     */
    select?: ClientNameSelect<ExtArgs> | null
    /**
     * Omit specific fields from the ClientName
     */
    omit?: ClientNameOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: ClientNameInclude<ExtArgs> | null
    where?: ClientNameWhereInput
    orderBy?: ClientNameOrderByWithRelationInput | ClientNameOrderByWithRelationInput[]
    cursor?: ClientNameWhereUniqueInput
    take?: number
    skip?: number
    distinct?: ClientNameScalarFieldEnum | ClientNameScalarFieldEnum[]
  }

  /**
   * Organization without action
   */
  export type OrganizationDefaultArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Organization
     */
    select?: OrganizationSelect<ExtArgs> | null
    /**
     * Omit specific fields from the Organization
     */
    omit?: OrganizationOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: OrganizationInclude<ExtArgs> | null
  }


  /**
   * Model OrganizationBrand
   */

  export type AggregateOrganizationBrand = {
    _count: OrganizationBrandCountAggregateOutputType | null
    _min: OrganizationBrandMinAggregateOutputType | null
    _max: OrganizationBrandMaxAggregateOutputType | null
  }

  export type OrganizationBrandMinAggregateOutputType = {
    organizationId: string | null
    logo: string | null
    website: string | null
    email: string | null
    phone: string | null
  }

  export type OrganizationBrandMaxAggregateOutputType = {
    organizationId: string | null
    logo: string | null
    website: string | null
    email: string | null
    phone: string | null
  }

  export type OrganizationBrandCountAggregateOutputType = {
    organizationId: number
    logo: number
    website: number
    email: number
    phone: number
    _all: number
  }


  export type OrganizationBrandMinAggregateInputType = {
    organizationId?: true
    logo?: true
    website?: true
    email?: true
    phone?: true
  }

  export type OrganizationBrandMaxAggregateInputType = {
    organizationId?: true
    logo?: true
    website?: true
    email?: true
    phone?: true
  }

  export type OrganizationBrandCountAggregateInputType = {
    organizationId?: true
    logo?: true
    website?: true
    email?: true
    phone?: true
    _all?: true
  }

  export type OrganizationBrandAggregateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Filter which OrganizationBrand to aggregate.
     */
    where?: OrganizationBrandWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of OrganizationBrands to fetch.
     */
    orderBy?: OrganizationBrandOrderByWithRelationInput | OrganizationBrandOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the start position
     */
    cursor?: OrganizationBrandWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` OrganizationBrands from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` OrganizationBrands.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Count returned OrganizationBrands
    **/
    _count?: true | OrganizationBrandCountAggregateInputType
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Select which fields to find the minimum value
    **/
    _min?: OrganizationBrandMinAggregateInputType
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Select which fields to find the maximum value
    **/
    _max?: OrganizationBrandMaxAggregateInputType
  }

  export type GetOrganizationBrandAggregateType<T extends OrganizationBrandAggregateArgs> = {
        [P in keyof T & keyof AggregateOrganizationBrand]: P extends '_count' | 'count'
      ? T[P] extends true
        ? number
        : GetScalarType<T[P], AggregateOrganizationBrand[P]>
      : GetScalarType<T[P], AggregateOrganizationBrand[P]>
  }




  export type OrganizationBrandGroupByArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    where?: OrganizationBrandWhereInput
    orderBy?: OrganizationBrandOrderByWithAggregationInput | OrganizationBrandOrderByWithAggregationInput[]
    by: OrganizationBrandScalarFieldEnum[] | OrganizationBrandScalarFieldEnum
    having?: OrganizationBrandScalarWhereWithAggregatesInput
    take?: number
    skip?: number
    _count?: OrganizationBrandCountAggregateInputType | true
    _min?: OrganizationBrandMinAggregateInputType
    _max?: OrganizationBrandMaxAggregateInputType
  }

  export type OrganizationBrandGroupByOutputType = {
    organizationId: string
    logo: string | null
    website: string
    email: string
    phone: string
    _count: OrganizationBrandCountAggregateOutputType | null
    _min: OrganizationBrandMinAggregateOutputType | null
    _max: OrganizationBrandMaxAggregateOutputType | null
  }

  type GetOrganizationBrandGroupByPayload<T extends OrganizationBrandGroupByArgs> = Prisma.PrismaPromise<
    Array<
      PickEnumerable<OrganizationBrandGroupByOutputType, T['by']> &
        {
          [P in ((keyof T) & (keyof OrganizationBrandGroupByOutputType))]: P extends '_count'
            ? T[P] extends boolean
              ? number
              : GetScalarType<T[P], OrganizationBrandGroupByOutputType[P]>
            : GetScalarType<T[P], OrganizationBrandGroupByOutputType[P]>
        }
      >
    >


  export type OrganizationBrandSelect<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetSelect<{
    organizationId?: boolean
    logo?: boolean
    website?: boolean
    email?: boolean
    phone?: boolean
    organization?: boolean | OrganizationDefaultArgs<ExtArgs>
  }, ExtArgs["result"]["organizationBrand"]>

  export type OrganizationBrandSelectCreateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetSelect<{
    organizationId?: boolean
    logo?: boolean
    website?: boolean
    email?: boolean
    phone?: boolean
    organization?: boolean | OrganizationDefaultArgs<ExtArgs>
  }, ExtArgs["result"]["organizationBrand"]>

  export type OrganizationBrandSelectUpdateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetSelect<{
    organizationId?: boolean
    logo?: boolean
    website?: boolean
    email?: boolean
    phone?: boolean
    organization?: boolean | OrganizationDefaultArgs<ExtArgs>
  }, ExtArgs["result"]["organizationBrand"]>

  export type OrganizationBrandSelectScalar = {
    organizationId?: boolean
    logo?: boolean
    website?: boolean
    email?: boolean
    phone?: boolean
  }

  export type OrganizationBrandOmit<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetOmit<"organizationId" | "logo" | "website" | "email" | "phone", ExtArgs["result"]["organizationBrand"]>
  export type OrganizationBrandInclude<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    organization?: boolean | OrganizationDefaultArgs<ExtArgs>
  }
  export type OrganizationBrandIncludeCreateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    organization?: boolean | OrganizationDefaultArgs<ExtArgs>
  }
  export type OrganizationBrandIncludeUpdateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    organization?: boolean | OrganizationDefaultArgs<ExtArgs>
  }

  export type $OrganizationBrandPayload<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    name: "OrganizationBrand"
    objects: {
      organization: Prisma.$OrganizationPayload<ExtArgs>
    }
    scalars: $Extensions.GetPayloadResult<{
      organizationId: string
      /**
       * A PNG or JPEG as a `data:` URL.
       */
      logo: string | null
      website: string
      email: string
      phone: string
    }, ExtArgs["result"]["organizationBrand"]>
    composites: {}
  }

  type OrganizationBrandGetPayload<S extends boolean | null | undefined | OrganizationBrandDefaultArgs> = $Result.GetResult<Prisma.$OrganizationBrandPayload, S>

  type OrganizationBrandCountArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> =
    Omit<OrganizationBrandFindManyArgs, 'select' | 'include' | 'distinct' | 'omit'> & {
      select?: OrganizationBrandCountAggregateInputType | true
    }

  export interface OrganizationBrandDelegate<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs, GlobalOmitOptions = {}> {
    [K: symbol]: { types: Prisma.TypeMap<ExtArgs>['model']['OrganizationBrand'], meta: { name: 'OrganizationBrand' } }
    /**
     * Find zero or one OrganizationBrand that matches the filter.
     * @param {OrganizationBrandFindUniqueArgs} args - Arguments to find a OrganizationBrand
     * @example
     * // Get one OrganizationBrand
     * const organizationBrand = await prisma.organizationBrand.findUnique({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findUnique<T extends OrganizationBrandFindUniqueArgs>(args: SelectSubset<T, OrganizationBrandFindUniqueArgs<ExtArgs>>): Prisma__OrganizationBrandClient<$Result.GetResult<Prisma.$OrganizationBrandPayload<ExtArgs>, T, "findUnique", GlobalOmitOptions> | null, null, ExtArgs, GlobalOmitOptions>

    /**
     * Find one OrganizationBrand that matches the filter or throw an error with `error.code='P2025'`
     * if no matches were found.
     * @param {OrganizationBrandFindUniqueOrThrowArgs} args - Arguments to find a OrganizationBrand
     * @example
     * // Get one OrganizationBrand
     * const organizationBrand = await prisma.organizationBrand.findUniqueOrThrow({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findUniqueOrThrow<T extends OrganizationBrandFindUniqueOrThrowArgs>(args: SelectSubset<T, OrganizationBrandFindUniqueOrThrowArgs<ExtArgs>>): Prisma__OrganizationBrandClient<$Result.GetResult<Prisma.$OrganizationBrandPayload<ExtArgs>, T, "findUniqueOrThrow", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Find the first OrganizationBrand that matches the filter.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {OrganizationBrandFindFirstArgs} args - Arguments to find a OrganizationBrand
     * @example
     * // Get one OrganizationBrand
     * const organizationBrand = await prisma.organizationBrand.findFirst({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findFirst<T extends OrganizationBrandFindFirstArgs>(args?: SelectSubset<T, OrganizationBrandFindFirstArgs<ExtArgs>>): Prisma__OrganizationBrandClient<$Result.GetResult<Prisma.$OrganizationBrandPayload<ExtArgs>, T, "findFirst", GlobalOmitOptions> | null, null, ExtArgs, GlobalOmitOptions>

    /**
     * Find the first OrganizationBrand that matches the filter or
     * throw `PrismaKnownClientError` with `P2025` code if no matches were found.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {OrganizationBrandFindFirstOrThrowArgs} args - Arguments to find a OrganizationBrand
     * @example
     * // Get one OrganizationBrand
     * const organizationBrand = await prisma.organizationBrand.findFirstOrThrow({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findFirstOrThrow<T extends OrganizationBrandFindFirstOrThrowArgs>(args?: SelectSubset<T, OrganizationBrandFindFirstOrThrowArgs<ExtArgs>>): Prisma__OrganizationBrandClient<$Result.GetResult<Prisma.$OrganizationBrandPayload<ExtArgs>, T, "findFirstOrThrow", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Find zero or more OrganizationBrands that matches the filter.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {OrganizationBrandFindManyArgs} args - Arguments to filter and select certain fields only.
     * @example
     * // Get all OrganizationBrands
     * const organizationBrands = await prisma.organizationBrand.findMany()
     * 
     * // Get first 10 OrganizationBrands
     * const organizationBrands = await prisma.organizationBrand.findMany({ take: 10 })
     * 
     * // Only select the `organizationId`
     * const organizationBrandWithOrganizationIdOnly = await prisma.organizationBrand.findMany({ select: { organizationId: true } })
     * 
     */
    findMany<T extends OrganizationBrandFindManyArgs>(args?: SelectSubset<T, OrganizationBrandFindManyArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$OrganizationBrandPayload<ExtArgs>, T, "findMany", GlobalOmitOptions>>

    /**
     * Create a OrganizationBrand.
     * @param {OrganizationBrandCreateArgs} args - Arguments to create a OrganizationBrand.
     * @example
     * // Create one OrganizationBrand
     * const OrganizationBrand = await prisma.organizationBrand.create({
     *   data: {
     *     // ... data to create a OrganizationBrand
     *   }
     * })
     * 
     */
    create<T extends OrganizationBrandCreateArgs>(args: SelectSubset<T, OrganizationBrandCreateArgs<ExtArgs>>): Prisma__OrganizationBrandClient<$Result.GetResult<Prisma.$OrganizationBrandPayload<ExtArgs>, T, "create", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Create many OrganizationBrands.
     * @param {OrganizationBrandCreateManyArgs} args - Arguments to create many OrganizationBrands.
     * @example
     * // Create many OrganizationBrands
     * const organizationBrand = await prisma.organizationBrand.createMany({
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     *     
     */
    createMany<T extends OrganizationBrandCreateManyArgs>(args?: SelectSubset<T, OrganizationBrandCreateManyArgs<ExtArgs>>): Prisma.PrismaPromise<BatchPayload>

    /**
     * Create many OrganizationBrands and returns the data saved in the database.
     * @param {OrganizationBrandCreateManyAndReturnArgs} args - Arguments to create many OrganizationBrands.
     * @example
     * // Create many OrganizationBrands
     * const organizationBrand = await prisma.organizationBrand.createManyAndReturn({
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * 
     * // Create many OrganizationBrands and only return the `organizationId`
     * const organizationBrandWithOrganizationIdOnly = await prisma.organizationBrand.createManyAndReturn({
     *   select: { organizationId: true },
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * 
     */
    createManyAndReturn<T extends OrganizationBrandCreateManyAndReturnArgs>(args?: SelectSubset<T, OrganizationBrandCreateManyAndReturnArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$OrganizationBrandPayload<ExtArgs>, T, "createManyAndReturn", GlobalOmitOptions>>

    /**
     * Delete a OrganizationBrand.
     * @param {OrganizationBrandDeleteArgs} args - Arguments to delete one OrganizationBrand.
     * @example
     * // Delete one OrganizationBrand
     * const OrganizationBrand = await prisma.organizationBrand.delete({
     *   where: {
     *     // ... filter to delete one OrganizationBrand
     *   }
     * })
     * 
     */
    delete<T extends OrganizationBrandDeleteArgs>(args: SelectSubset<T, OrganizationBrandDeleteArgs<ExtArgs>>): Prisma__OrganizationBrandClient<$Result.GetResult<Prisma.$OrganizationBrandPayload<ExtArgs>, T, "delete", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Update one OrganizationBrand.
     * @param {OrganizationBrandUpdateArgs} args - Arguments to update one OrganizationBrand.
     * @example
     * // Update one OrganizationBrand
     * const organizationBrand = await prisma.organizationBrand.update({
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: {
     *     // ... provide data here
     *   }
     * })
     * 
     */
    update<T extends OrganizationBrandUpdateArgs>(args: SelectSubset<T, OrganizationBrandUpdateArgs<ExtArgs>>): Prisma__OrganizationBrandClient<$Result.GetResult<Prisma.$OrganizationBrandPayload<ExtArgs>, T, "update", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Delete zero or more OrganizationBrands.
     * @param {OrganizationBrandDeleteManyArgs} args - Arguments to filter OrganizationBrands to delete.
     * @example
     * // Delete a few OrganizationBrands
     * const { count } = await prisma.organizationBrand.deleteMany({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     * 
     */
    deleteMany<T extends OrganizationBrandDeleteManyArgs>(args?: SelectSubset<T, OrganizationBrandDeleteManyArgs<ExtArgs>>): Prisma.PrismaPromise<BatchPayload>

    /**
     * Update zero or more OrganizationBrands.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {OrganizationBrandUpdateManyArgs} args - Arguments to update one or more rows.
     * @example
     * // Update many OrganizationBrands
     * const organizationBrand = await prisma.organizationBrand.updateMany({
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: {
     *     // ... provide data here
     *   }
     * })
     * 
     */
    updateMany<T extends OrganizationBrandUpdateManyArgs>(args: SelectSubset<T, OrganizationBrandUpdateManyArgs<ExtArgs>>): Prisma.PrismaPromise<BatchPayload>

    /**
     * Update zero or more OrganizationBrands and returns the data updated in the database.
     * @param {OrganizationBrandUpdateManyAndReturnArgs} args - Arguments to update many OrganizationBrands.
     * @example
     * // Update many OrganizationBrands
     * const organizationBrand = await prisma.organizationBrand.updateManyAndReturn({
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * 
     * // Update zero or more OrganizationBrands and only return the `organizationId`
     * const organizationBrandWithOrganizationIdOnly = await prisma.organizationBrand.updateManyAndReturn({
     *   select: { organizationId: true },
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
    updateManyAndReturn<T extends OrganizationBrandUpdateManyAndReturnArgs>(args: SelectSubset<T, OrganizationBrandUpdateManyAndReturnArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$OrganizationBrandPayload<ExtArgs>, T, "updateManyAndReturn", GlobalOmitOptions>>

    /**
     * Create or update one OrganizationBrand.
     * @param {OrganizationBrandUpsertArgs} args - Arguments to update or create a OrganizationBrand.
     * @example
     * // Update or create a OrganizationBrand
     * const organizationBrand = await prisma.organizationBrand.upsert({
     *   create: {
     *     // ... data to create a OrganizationBrand
     *   },
     *   update: {
     *     // ... in case it already exists, update
     *   },
     *   where: {
     *     // ... the filter for the OrganizationBrand we want to update
     *   }
     * })
     */
    upsert<T extends OrganizationBrandUpsertArgs>(args: SelectSubset<T, OrganizationBrandUpsertArgs<ExtArgs>>): Prisma__OrganizationBrandClient<$Result.GetResult<Prisma.$OrganizationBrandPayload<ExtArgs>, T, "upsert", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>


    /**
     * Count the number of OrganizationBrands.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {OrganizationBrandCountArgs} args - Arguments to filter OrganizationBrands to count.
     * @example
     * // Count the number of OrganizationBrands
     * const count = await prisma.organizationBrand.count({
     *   where: {
     *     // ... the filter for the OrganizationBrands we want to count
     *   }
     * })
    **/
    count<T extends OrganizationBrandCountArgs>(
      args?: Subset<T, OrganizationBrandCountArgs>,
    ): Prisma.PrismaPromise<
      T extends $Utils.Record<'select', any>
        ? T['select'] extends true
          ? number
          : GetScalarType<T['select'], OrganizationBrandCountAggregateOutputType>
        : number
    >

    /**
     * Allows you to perform aggregations operations on a OrganizationBrand.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {OrganizationBrandAggregateArgs} args - Select which aggregations you would like to apply and on what fields.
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
    aggregate<T extends OrganizationBrandAggregateArgs>(args: Subset<T, OrganizationBrandAggregateArgs>): Prisma.PrismaPromise<GetOrganizationBrandAggregateType<T>>

    /**
     * Group by OrganizationBrand.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {OrganizationBrandGroupByArgs} args - Group by arguments.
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
      T extends OrganizationBrandGroupByArgs,
      HasSelectOrTake extends Or<
        Extends<'skip', Keys<T>>,
        Extends<'take', Keys<T>>
      >,
      OrderByArg extends True extends HasSelectOrTake
        ? { orderBy: OrganizationBrandGroupByArgs['orderBy'] }
        : { orderBy?: OrganizationBrandGroupByArgs['orderBy'] },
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
    >(args: SubsetIntersection<T, OrganizationBrandGroupByArgs, OrderByArg> & InputErrors): {} extends InputErrors ? GetOrganizationBrandGroupByPayload<T> : Prisma.PrismaPromise<InputErrors>
  /**
   * Fields of the OrganizationBrand model
   */
  readonly fields: OrganizationBrandFieldRefs;
  }

  /**
   * The delegate class that acts as a "Promise-like" for OrganizationBrand.
   * Why is this prefixed with `Prisma__`?
   * Because we want to prevent naming conflicts as mentioned in
   * https://github.com/prisma/prisma-client-js/issues/707
   */
  export interface Prisma__OrganizationBrandClient<T, Null = never, ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs, GlobalOmitOptions = {}> extends Prisma.PrismaPromise<T> {
    readonly [Symbol.toStringTag]: "PrismaPromise"
    organization<T extends OrganizationDefaultArgs<ExtArgs> = {}>(args?: Subset<T, OrganizationDefaultArgs<ExtArgs>>): Prisma__OrganizationClient<$Result.GetResult<Prisma.$OrganizationPayload<ExtArgs>, T, "findUniqueOrThrow", GlobalOmitOptions> | Null, Null, ExtArgs, GlobalOmitOptions>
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
   * Fields of the OrganizationBrand model
   */
  interface OrganizationBrandFieldRefs {
    readonly organizationId: FieldRef<"OrganizationBrand", 'String'>
    readonly logo: FieldRef<"OrganizationBrand", 'String'>
    readonly website: FieldRef<"OrganizationBrand", 'String'>
    readonly email: FieldRef<"OrganizationBrand", 'String'>
    readonly phone: FieldRef<"OrganizationBrand", 'String'>
  }
    

  // Custom InputTypes
  /**
   * OrganizationBrand findUnique
   */
  export type OrganizationBrandFindUniqueArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the OrganizationBrand
     */
    select?: OrganizationBrandSelect<ExtArgs> | null
    /**
     * Omit specific fields from the OrganizationBrand
     */
    omit?: OrganizationBrandOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: OrganizationBrandInclude<ExtArgs> | null
    /**
     * Filter, which OrganizationBrand to fetch.
     */
    where: OrganizationBrandWhereUniqueInput
  }

  /**
   * OrganizationBrand findUniqueOrThrow
   */
  export type OrganizationBrandFindUniqueOrThrowArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the OrganizationBrand
     */
    select?: OrganizationBrandSelect<ExtArgs> | null
    /**
     * Omit specific fields from the OrganizationBrand
     */
    omit?: OrganizationBrandOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: OrganizationBrandInclude<ExtArgs> | null
    /**
     * Filter, which OrganizationBrand to fetch.
     */
    where: OrganizationBrandWhereUniqueInput
  }

  /**
   * OrganizationBrand findFirst
   */
  export type OrganizationBrandFindFirstArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the OrganizationBrand
     */
    select?: OrganizationBrandSelect<ExtArgs> | null
    /**
     * Omit specific fields from the OrganizationBrand
     */
    omit?: OrganizationBrandOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: OrganizationBrandInclude<ExtArgs> | null
    /**
     * Filter, which OrganizationBrand to fetch.
     */
    where?: OrganizationBrandWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of OrganizationBrands to fetch.
     */
    orderBy?: OrganizationBrandOrderByWithRelationInput | OrganizationBrandOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for searching for OrganizationBrands.
     */
    cursor?: OrganizationBrandWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` OrganizationBrands from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` OrganizationBrands.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/distinct Distinct Docs}
     * 
     * Filter by unique combinations of OrganizationBrands.
     */
    distinct?: OrganizationBrandScalarFieldEnum | OrganizationBrandScalarFieldEnum[]
  }

  /**
   * OrganizationBrand findFirstOrThrow
   */
  export type OrganizationBrandFindFirstOrThrowArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the OrganizationBrand
     */
    select?: OrganizationBrandSelect<ExtArgs> | null
    /**
     * Omit specific fields from the OrganizationBrand
     */
    omit?: OrganizationBrandOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: OrganizationBrandInclude<ExtArgs> | null
    /**
     * Filter, which OrganizationBrand to fetch.
     */
    where?: OrganizationBrandWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of OrganizationBrands to fetch.
     */
    orderBy?: OrganizationBrandOrderByWithRelationInput | OrganizationBrandOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for searching for OrganizationBrands.
     */
    cursor?: OrganizationBrandWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` OrganizationBrands from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` OrganizationBrands.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/distinct Distinct Docs}
     * 
     * Filter by unique combinations of OrganizationBrands.
     */
    distinct?: OrganizationBrandScalarFieldEnum | OrganizationBrandScalarFieldEnum[]
  }

  /**
   * OrganizationBrand findMany
   */
  export type OrganizationBrandFindManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the OrganizationBrand
     */
    select?: OrganizationBrandSelect<ExtArgs> | null
    /**
     * Omit specific fields from the OrganizationBrand
     */
    omit?: OrganizationBrandOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: OrganizationBrandInclude<ExtArgs> | null
    /**
     * Filter, which OrganizationBrands to fetch.
     */
    where?: OrganizationBrandWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of OrganizationBrands to fetch.
     */
    orderBy?: OrganizationBrandOrderByWithRelationInput | OrganizationBrandOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for listing OrganizationBrands.
     */
    cursor?: OrganizationBrandWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` OrganizationBrands from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` OrganizationBrands.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/distinct Distinct Docs}
     * 
     * Filter by unique combinations of OrganizationBrands.
     */
    distinct?: OrganizationBrandScalarFieldEnum | OrganizationBrandScalarFieldEnum[]
  }

  /**
   * OrganizationBrand create
   */
  export type OrganizationBrandCreateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the OrganizationBrand
     */
    select?: OrganizationBrandSelect<ExtArgs> | null
    /**
     * Omit specific fields from the OrganizationBrand
     */
    omit?: OrganizationBrandOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: OrganizationBrandInclude<ExtArgs> | null
    /**
     * The data needed to create a OrganizationBrand.
     */
    data: XOR<OrganizationBrandCreateInput, OrganizationBrandUncheckedCreateInput>
  }

  /**
   * OrganizationBrand createMany
   */
  export type OrganizationBrandCreateManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * The data used to create many OrganizationBrands.
     */
    data: OrganizationBrandCreateManyInput | OrganizationBrandCreateManyInput[]
    skipDuplicates?: boolean
  }

  /**
   * OrganizationBrand createManyAndReturn
   */
  export type OrganizationBrandCreateManyAndReturnArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the OrganizationBrand
     */
    select?: OrganizationBrandSelectCreateManyAndReturn<ExtArgs> | null
    /**
     * Omit specific fields from the OrganizationBrand
     */
    omit?: OrganizationBrandOmit<ExtArgs> | null
    /**
     * The data used to create many OrganizationBrands.
     */
    data: OrganizationBrandCreateManyInput | OrganizationBrandCreateManyInput[]
    skipDuplicates?: boolean
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: OrganizationBrandIncludeCreateManyAndReturn<ExtArgs> | null
  }

  /**
   * OrganizationBrand update
   */
  export type OrganizationBrandUpdateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the OrganizationBrand
     */
    select?: OrganizationBrandSelect<ExtArgs> | null
    /**
     * Omit specific fields from the OrganizationBrand
     */
    omit?: OrganizationBrandOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: OrganizationBrandInclude<ExtArgs> | null
    /**
     * The data needed to update a OrganizationBrand.
     */
    data: XOR<OrganizationBrandUpdateInput, OrganizationBrandUncheckedUpdateInput>
    /**
     * Choose, which OrganizationBrand to update.
     */
    where: OrganizationBrandWhereUniqueInput
  }

  /**
   * OrganizationBrand updateMany
   */
  export type OrganizationBrandUpdateManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * The data used to update OrganizationBrands.
     */
    data: XOR<OrganizationBrandUpdateManyMutationInput, OrganizationBrandUncheckedUpdateManyInput>
    /**
     * Filter which OrganizationBrands to update
     */
    where?: OrganizationBrandWhereInput
    /**
     * Limit how many OrganizationBrands to update.
     */
    limit?: number
  }

  /**
   * OrganizationBrand updateManyAndReturn
   */
  export type OrganizationBrandUpdateManyAndReturnArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the OrganizationBrand
     */
    select?: OrganizationBrandSelectUpdateManyAndReturn<ExtArgs> | null
    /**
     * Omit specific fields from the OrganizationBrand
     */
    omit?: OrganizationBrandOmit<ExtArgs> | null
    /**
     * The data used to update OrganizationBrands.
     */
    data: XOR<OrganizationBrandUpdateManyMutationInput, OrganizationBrandUncheckedUpdateManyInput>
    /**
     * Filter which OrganizationBrands to update
     */
    where?: OrganizationBrandWhereInput
    /**
     * Limit how many OrganizationBrands to update.
     */
    limit?: number
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: OrganizationBrandIncludeUpdateManyAndReturn<ExtArgs> | null
  }

  /**
   * OrganizationBrand upsert
   */
  export type OrganizationBrandUpsertArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the OrganizationBrand
     */
    select?: OrganizationBrandSelect<ExtArgs> | null
    /**
     * Omit specific fields from the OrganizationBrand
     */
    omit?: OrganizationBrandOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: OrganizationBrandInclude<ExtArgs> | null
    /**
     * The filter to search for the OrganizationBrand to update in case it exists.
     */
    where: OrganizationBrandWhereUniqueInput
    /**
     * In case the OrganizationBrand found by the `where` argument doesn't exist, create a new OrganizationBrand with this data.
     */
    create: XOR<OrganizationBrandCreateInput, OrganizationBrandUncheckedCreateInput>
    /**
     * In case the OrganizationBrand was found with the provided `where` argument, update it with this data.
     */
    update: XOR<OrganizationBrandUpdateInput, OrganizationBrandUncheckedUpdateInput>
  }

  /**
   * OrganizationBrand delete
   */
  export type OrganizationBrandDeleteArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the OrganizationBrand
     */
    select?: OrganizationBrandSelect<ExtArgs> | null
    /**
     * Omit specific fields from the OrganizationBrand
     */
    omit?: OrganizationBrandOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: OrganizationBrandInclude<ExtArgs> | null
    /**
     * Filter which OrganizationBrand to delete.
     */
    where: OrganizationBrandWhereUniqueInput
  }

  /**
   * OrganizationBrand deleteMany
   */
  export type OrganizationBrandDeleteManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Filter which OrganizationBrands to delete
     */
    where?: OrganizationBrandWhereInput
    /**
     * Limit how many OrganizationBrands to delete.
     */
    limit?: number
  }

  /**
   * OrganizationBrand without action
   */
  export type OrganizationBrandDefaultArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the OrganizationBrand
     */
    select?: OrganizationBrandSelect<ExtArgs> | null
    /**
     * Omit specific fields from the OrganizationBrand
     */
    omit?: OrganizationBrandOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: OrganizationBrandInclude<ExtArgs> | null
  }


  /**
   * Model ClientName
   */

  export type AggregateClientName = {
    _count: ClientNameCountAggregateOutputType | null
    _min: ClientNameMinAggregateOutputType | null
    _max: ClientNameMaxAggregateOutputType | null
  }

  export type ClientNameMinAggregateOutputType = {
    organizationId: string | null
    key: string | null
    name: string | null
    shownAs: string | null
  }

  export type ClientNameMaxAggregateOutputType = {
    organizationId: string | null
    key: string | null
    name: string | null
    shownAs: string | null
  }

  export type ClientNameCountAggregateOutputType = {
    organizationId: number
    key: number
    name: number
    shownAs: number
    _all: number
  }


  export type ClientNameMinAggregateInputType = {
    organizationId?: true
    key?: true
    name?: true
    shownAs?: true
  }

  export type ClientNameMaxAggregateInputType = {
    organizationId?: true
    key?: true
    name?: true
    shownAs?: true
  }

  export type ClientNameCountAggregateInputType = {
    organizationId?: true
    key?: true
    name?: true
    shownAs?: true
    _all?: true
  }

  export type ClientNameAggregateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Filter which ClientName to aggregate.
     */
    where?: ClientNameWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of ClientNames to fetch.
     */
    orderBy?: ClientNameOrderByWithRelationInput | ClientNameOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the start position
     */
    cursor?: ClientNameWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` ClientNames from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` ClientNames.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Count returned ClientNames
    **/
    _count?: true | ClientNameCountAggregateInputType
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Select which fields to find the minimum value
    **/
    _min?: ClientNameMinAggregateInputType
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Select which fields to find the maximum value
    **/
    _max?: ClientNameMaxAggregateInputType
  }

  export type GetClientNameAggregateType<T extends ClientNameAggregateArgs> = {
        [P in keyof T & keyof AggregateClientName]: P extends '_count' | 'count'
      ? T[P] extends true
        ? number
        : GetScalarType<T[P], AggregateClientName[P]>
      : GetScalarType<T[P], AggregateClientName[P]>
  }




  export type ClientNameGroupByArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    where?: ClientNameWhereInput
    orderBy?: ClientNameOrderByWithAggregationInput | ClientNameOrderByWithAggregationInput[]
    by: ClientNameScalarFieldEnum[] | ClientNameScalarFieldEnum
    having?: ClientNameScalarWhereWithAggregatesInput
    take?: number
    skip?: number
    _count?: ClientNameCountAggregateInputType | true
    _min?: ClientNameMinAggregateInputType
    _max?: ClientNameMaxAggregateInputType
  }

  export type ClientNameGroupByOutputType = {
    organizationId: string
    key: string
    name: string
    shownAs: string
    _count: ClientNameCountAggregateOutputType | null
    _min: ClientNameMinAggregateOutputType | null
    _max: ClientNameMaxAggregateOutputType | null
  }

  type GetClientNameGroupByPayload<T extends ClientNameGroupByArgs> = Prisma.PrismaPromise<
    Array<
      PickEnumerable<ClientNameGroupByOutputType, T['by']> &
        {
          [P in ((keyof T) & (keyof ClientNameGroupByOutputType))]: P extends '_count'
            ? T[P] extends boolean
              ? number
              : GetScalarType<T[P], ClientNameGroupByOutputType[P]>
            : GetScalarType<T[P], ClientNameGroupByOutputType[P]>
        }
      >
    >


  export type ClientNameSelect<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetSelect<{
    organizationId?: boolean
    key?: boolean
    name?: boolean
    shownAs?: boolean
    organization?: boolean | OrganizationDefaultArgs<ExtArgs>
  }, ExtArgs["result"]["clientName"]>

  export type ClientNameSelectCreateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetSelect<{
    organizationId?: boolean
    key?: boolean
    name?: boolean
    shownAs?: boolean
    organization?: boolean | OrganizationDefaultArgs<ExtArgs>
  }, ExtArgs["result"]["clientName"]>

  export type ClientNameSelectUpdateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetSelect<{
    organizationId?: boolean
    key?: boolean
    name?: boolean
    shownAs?: boolean
    organization?: boolean | OrganizationDefaultArgs<ExtArgs>
  }, ExtArgs["result"]["clientName"]>

  export type ClientNameSelectScalar = {
    organizationId?: boolean
    key?: boolean
    name?: boolean
    shownAs?: boolean
  }

  export type ClientNameOmit<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetOmit<"organizationId" | "key" | "name" | "shownAs", ExtArgs["result"]["clientName"]>
  export type ClientNameInclude<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    organization?: boolean | OrganizationDefaultArgs<ExtArgs>
  }
  export type ClientNameIncludeCreateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    organization?: boolean | OrganizationDefaultArgs<ExtArgs>
  }
  export type ClientNameIncludeUpdateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    organization?: boolean | OrganizationDefaultArgs<ExtArgs>
  }

  export type $ClientNamePayload<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    name: "ClientName"
    objects: {
      organization: Prisma.$OrganizationPayload<ExtArgs>
    }
    scalars: $Extensions.GetPayloadResult<{
      organizationId: string
      /**
       * The name in lower case.
       */
      key: string
      name: string
      shownAs: string
    }, ExtArgs["result"]["clientName"]>
    composites: {}
  }

  type ClientNameGetPayload<S extends boolean | null | undefined | ClientNameDefaultArgs> = $Result.GetResult<Prisma.$ClientNamePayload, S>

  type ClientNameCountArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> =
    Omit<ClientNameFindManyArgs, 'select' | 'include' | 'distinct' | 'omit'> & {
      select?: ClientNameCountAggregateInputType | true
    }

  export interface ClientNameDelegate<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs, GlobalOmitOptions = {}> {
    [K: symbol]: { types: Prisma.TypeMap<ExtArgs>['model']['ClientName'], meta: { name: 'ClientName' } }
    /**
     * Find zero or one ClientName that matches the filter.
     * @param {ClientNameFindUniqueArgs} args - Arguments to find a ClientName
     * @example
     * // Get one ClientName
     * const clientName = await prisma.clientName.findUnique({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findUnique<T extends ClientNameFindUniqueArgs>(args: SelectSubset<T, ClientNameFindUniqueArgs<ExtArgs>>): Prisma__ClientNameClient<$Result.GetResult<Prisma.$ClientNamePayload<ExtArgs>, T, "findUnique", GlobalOmitOptions> | null, null, ExtArgs, GlobalOmitOptions>

    /**
     * Find one ClientName that matches the filter or throw an error with `error.code='P2025'`
     * if no matches were found.
     * @param {ClientNameFindUniqueOrThrowArgs} args - Arguments to find a ClientName
     * @example
     * // Get one ClientName
     * const clientName = await prisma.clientName.findUniqueOrThrow({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findUniqueOrThrow<T extends ClientNameFindUniqueOrThrowArgs>(args: SelectSubset<T, ClientNameFindUniqueOrThrowArgs<ExtArgs>>): Prisma__ClientNameClient<$Result.GetResult<Prisma.$ClientNamePayload<ExtArgs>, T, "findUniqueOrThrow", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Find the first ClientName that matches the filter.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {ClientNameFindFirstArgs} args - Arguments to find a ClientName
     * @example
     * // Get one ClientName
     * const clientName = await prisma.clientName.findFirst({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findFirst<T extends ClientNameFindFirstArgs>(args?: SelectSubset<T, ClientNameFindFirstArgs<ExtArgs>>): Prisma__ClientNameClient<$Result.GetResult<Prisma.$ClientNamePayload<ExtArgs>, T, "findFirst", GlobalOmitOptions> | null, null, ExtArgs, GlobalOmitOptions>

    /**
     * Find the first ClientName that matches the filter or
     * throw `PrismaKnownClientError` with `P2025` code if no matches were found.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {ClientNameFindFirstOrThrowArgs} args - Arguments to find a ClientName
     * @example
     * // Get one ClientName
     * const clientName = await prisma.clientName.findFirstOrThrow({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findFirstOrThrow<T extends ClientNameFindFirstOrThrowArgs>(args?: SelectSubset<T, ClientNameFindFirstOrThrowArgs<ExtArgs>>): Prisma__ClientNameClient<$Result.GetResult<Prisma.$ClientNamePayload<ExtArgs>, T, "findFirstOrThrow", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Find zero or more ClientNames that matches the filter.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {ClientNameFindManyArgs} args - Arguments to filter and select certain fields only.
     * @example
     * // Get all ClientNames
     * const clientNames = await prisma.clientName.findMany()
     * 
     * // Get first 10 ClientNames
     * const clientNames = await prisma.clientName.findMany({ take: 10 })
     * 
     * // Only select the `organizationId`
     * const clientNameWithOrganizationIdOnly = await prisma.clientName.findMany({ select: { organizationId: true } })
     * 
     */
    findMany<T extends ClientNameFindManyArgs>(args?: SelectSubset<T, ClientNameFindManyArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$ClientNamePayload<ExtArgs>, T, "findMany", GlobalOmitOptions>>

    /**
     * Create a ClientName.
     * @param {ClientNameCreateArgs} args - Arguments to create a ClientName.
     * @example
     * // Create one ClientName
     * const ClientName = await prisma.clientName.create({
     *   data: {
     *     // ... data to create a ClientName
     *   }
     * })
     * 
     */
    create<T extends ClientNameCreateArgs>(args: SelectSubset<T, ClientNameCreateArgs<ExtArgs>>): Prisma__ClientNameClient<$Result.GetResult<Prisma.$ClientNamePayload<ExtArgs>, T, "create", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Create many ClientNames.
     * @param {ClientNameCreateManyArgs} args - Arguments to create many ClientNames.
     * @example
     * // Create many ClientNames
     * const clientName = await prisma.clientName.createMany({
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     *     
     */
    createMany<T extends ClientNameCreateManyArgs>(args?: SelectSubset<T, ClientNameCreateManyArgs<ExtArgs>>): Prisma.PrismaPromise<BatchPayload>

    /**
     * Create many ClientNames and returns the data saved in the database.
     * @param {ClientNameCreateManyAndReturnArgs} args - Arguments to create many ClientNames.
     * @example
     * // Create many ClientNames
     * const clientName = await prisma.clientName.createManyAndReturn({
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * 
     * // Create many ClientNames and only return the `organizationId`
     * const clientNameWithOrganizationIdOnly = await prisma.clientName.createManyAndReturn({
     *   select: { organizationId: true },
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * 
     */
    createManyAndReturn<T extends ClientNameCreateManyAndReturnArgs>(args?: SelectSubset<T, ClientNameCreateManyAndReturnArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$ClientNamePayload<ExtArgs>, T, "createManyAndReturn", GlobalOmitOptions>>

    /**
     * Delete a ClientName.
     * @param {ClientNameDeleteArgs} args - Arguments to delete one ClientName.
     * @example
     * // Delete one ClientName
     * const ClientName = await prisma.clientName.delete({
     *   where: {
     *     // ... filter to delete one ClientName
     *   }
     * })
     * 
     */
    delete<T extends ClientNameDeleteArgs>(args: SelectSubset<T, ClientNameDeleteArgs<ExtArgs>>): Prisma__ClientNameClient<$Result.GetResult<Prisma.$ClientNamePayload<ExtArgs>, T, "delete", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Update one ClientName.
     * @param {ClientNameUpdateArgs} args - Arguments to update one ClientName.
     * @example
     * // Update one ClientName
     * const clientName = await prisma.clientName.update({
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: {
     *     // ... provide data here
     *   }
     * })
     * 
     */
    update<T extends ClientNameUpdateArgs>(args: SelectSubset<T, ClientNameUpdateArgs<ExtArgs>>): Prisma__ClientNameClient<$Result.GetResult<Prisma.$ClientNamePayload<ExtArgs>, T, "update", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Delete zero or more ClientNames.
     * @param {ClientNameDeleteManyArgs} args - Arguments to filter ClientNames to delete.
     * @example
     * // Delete a few ClientNames
     * const { count } = await prisma.clientName.deleteMany({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     * 
     */
    deleteMany<T extends ClientNameDeleteManyArgs>(args?: SelectSubset<T, ClientNameDeleteManyArgs<ExtArgs>>): Prisma.PrismaPromise<BatchPayload>

    /**
     * Update zero or more ClientNames.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {ClientNameUpdateManyArgs} args - Arguments to update one or more rows.
     * @example
     * // Update many ClientNames
     * const clientName = await prisma.clientName.updateMany({
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: {
     *     // ... provide data here
     *   }
     * })
     * 
     */
    updateMany<T extends ClientNameUpdateManyArgs>(args: SelectSubset<T, ClientNameUpdateManyArgs<ExtArgs>>): Prisma.PrismaPromise<BatchPayload>

    /**
     * Update zero or more ClientNames and returns the data updated in the database.
     * @param {ClientNameUpdateManyAndReturnArgs} args - Arguments to update many ClientNames.
     * @example
     * // Update many ClientNames
     * const clientName = await prisma.clientName.updateManyAndReturn({
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * 
     * // Update zero or more ClientNames and only return the `organizationId`
     * const clientNameWithOrganizationIdOnly = await prisma.clientName.updateManyAndReturn({
     *   select: { organizationId: true },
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
    updateManyAndReturn<T extends ClientNameUpdateManyAndReturnArgs>(args: SelectSubset<T, ClientNameUpdateManyAndReturnArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$ClientNamePayload<ExtArgs>, T, "updateManyAndReturn", GlobalOmitOptions>>

    /**
     * Create or update one ClientName.
     * @param {ClientNameUpsertArgs} args - Arguments to update or create a ClientName.
     * @example
     * // Update or create a ClientName
     * const clientName = await prisma.clientName.upsert({
     *   create: {
     *     // ... data to create a ClientName
     *   },
     *   update: {
     *     // ... in case it already exists, update
     *   },
     *   where: {
     *     // ... the filter for the ClientName we want to update
     *   }
     * })
     */
    upsert<T extends ClientNameUpsertArgs>(args: SelectSubset<T, ClientNameUpsertArgs<ExtArgs>>): Prisma__ClientNameClient<$Result.GetResult<Prisma.$ClientNamePayload<ExtArgs>, T, "upsert", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>


    /**
     * Count the number of ClientNames.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {ClientNameCountArgs} args - Arguments to filter ClientNames to count.
     * @example
     * // Count the number of ClientNames
     * const count = await prisma.clientName.count({
     *   where: {
     *     // ... the filter for the ClientNames we want to count
     *   }
     * })
    **/
    count<T extends ClientNameCountArgs>(
      args?: Subset<T, ClientNameCountArgs>,
    ): Prisma.PrismaPromise<
      T extends $Utils.Record<'select', any>
        ? T['select'] extends true
          ? number
          : GetScalarType<T['select'], ClientNameCountAggregateOutputType>
        : number
    >

    /**
     * Allows you to perform aggregations operations on a ClientName.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {ClientNameAggregateArgs} args - Select which aggregations you would like to apply and on what fields.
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
    aggregate<T extends ClientNameAggregateArgs>(args: Subset<T, ClientNameAggregateArgs>): Prisma.PrismaPromise<GetClientNameAggregateType<T>>

    /**
     * Group by ClientName.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {ClientNameGroupByArgs} args - Group by arguments.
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
      T extends ClientNameGroupByArgs,
      HasSelectOrTake extends Or<
        Extends<'skip', Keys<T>>,
        Extends<'take', Keys<T>>
      >,
      OrderByArg extends True extends HasSelectOrTake
        ? { orderBy: ClientNameGroupByArgs['orderBy'] }
        : { orderBy?: ClientNameGroupByArgs['orderBy'] },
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
    >(args: SubsetIntersection<T, ClientNameGroupByArgs, OrderByArg> & InputErrors): {} extends InputErrors ? GetClientNameGroupByPayload<T> : Prisma.PrismaPromise<InputErrors>
  /**
   * Fields of the ClientName model
   */
  readonly fields: ClientNameFieldRefs;
  }

  /**
   * The delegate class that acts as a "Promise-like" for ClientName.
   * Why is this prefixed with `Prisma__`?
   * Because we want to prevent naming conflicts as mentioned in
   * https://github.com/prisma/prisma-client-js/issues/707
   */
  export interface Prisma__ClientNameClient<T, Null = never, ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs, GlobalOmitOptions = {}> extends Prisma.PrismaPromise<T> {
    readonly [Symbol.toStringTag]: "PrismaPromise"
    organization<T extends OrganizationDefaultArgs<ExtArgs> = {}>(args?: Subset<T, OrganizationDefaultArgs<ExtArgs>>): Prisma__OrganizationClient<$Result.GetResult<Prisma.$OrganizationPayload<ExtArgs>, T, "findUniqueOrThrow", GlobalOmitOptions> | Null, Null, ExtArgs, GlobalOmitOptions>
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
   * Fields of the ClientName model
   */
  interface ClientNameFieldRefs {
    readonly organizationId: FieldRef<"ClientName", 'String'>
    readonly key: FieldRef<"ClientName", 'String'>
    readonly name: FieldRef<"ClientName", 'String'>
    readonly shownAs: FieldRef<"ClientName", 'String'>
  }
    

  // Custom InputTypes
  /**
   * ClientName findUnique
   */
  export type ClientNameFindUniqueArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the ClientName
     */
    select?: ClientNameSelect<ExtArgs> | null
    /**
     * Omit specific fields from the ClientName
     */
    omit?: ClientNameOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: ClientNameInclude<ExtArgs> | null
    /**
     * Filter, which ClientName to fetch.
     */
    where: ClientNameWhereUniqueInput
  }

  /**
   * ClientName findUniqueOrThrow
   */
  export type ClientNameFindUniqueOrThrowArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the ClientName
     */
    select?: ClientNameSelect<ExtArgs> | null
    /**
     * Omit specific fields from the ClientName
     */
    omit?: ClientNameOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: ClientNameInclude<ExtArgs> | null
    /**
     * Filter, which ClientName to fetch.
     */
    where: ClientNameWhereUniqueInput
  }

  /**
   * ClientName findFirst
   */
  export type ClientNameFindFirstArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the ClientName
     */
    select?: ClientNameSelect<ExtArgs> | null
    /**
     * Omit specific fields from the ClientName
     */
    omit?: ClientNameOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: ClientNameInclude<ExtArgs> | null
    /**
     * Filter, which ClientName to fetch.
     */
    where?: ClientNameWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of ClientNames to fetch.
     */
    orderBy?: ClientNameOrderByWithRelationInput | ClientNameOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for searching for ClientNames.
     */
    cursor?: ClientNameWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` ClientNames from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` ClientNames.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/distinct Distinct Docs}
     * 
     * Filter by unique combinations of ClientNames.
     */
    distinct?: ClientNameScalarFieldEnum | ClientNameScalarFieldEnum[]
  }

  /**
   * ClientName findFirstOrThrow
   */
  export type ClientNameFindFirstOrThrowArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the ClientName
     */
    select?: ClientNameSelect<ExtArgs> | null
    /**
     * Omit specific fields from the ClientName
     */
    omit?: ClientNameOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: ClientNameInclude<ExtArgs> | null
    /**
     * Filter, which ClientName to fetch.
     */
    where?: ClientNameWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of ClientNames to fetch.
     */
    orderBy?: ClientNameOrderByWithRelationInput | ClientNameOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for searching for ClientNames.
     */
    cursor?: ClientNameWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` ClientNames from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` ClientNames.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/distinct Distinct Docs}
     * 
     * Filter by unique combinations of ClientNames.
     */
    distinct?: ClientNameScalarFieldEnum | ClientNameScalarFieldEnum[]
  }

  /**
   * ClientName findMany
   */
  export type ClientNameFindManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the ClientName
     */
    select?: ClientNameSelect<ExtArgs> | null
    /**
     * Omit specific fields from the ClientName
     */
    omit?: ClientNameOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: ClientNameInclude<ExtArgs> | null
    /**
     * Filter, which ClientNames to fetch.
     */
    where?: ClientNameWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of ClientNames to fetch.
     */
    orderBy?: ClientNameOrderByWithRelationInput | ClientNameOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for listing ClientNames.
     */
    cursor?: ClientNameWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` ClientNames from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` ClientNames.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/distinct Distinct Docs}
     * 
     * Filter by unique combinations of ClientNames.
     */
    distinct?: ClientNameScalarFieldEnum | ClientNameScalarFieldEnum[]
  }

  /**
   * ClientName create
   */
  export type ClientNameCreateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the ClientName
     */
    select?: ClientNameSelect<ExtArgs> | null
    /**
     * Omit specific fields from the ClientName
     */
    omit?: ClientNameOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: ClientNameInclude<ExtArgs> | null
    /**
     * The data needed to create a ClientName.
     */
    data: XOR<ClientNameCreateInput, ClientNameUncheckedCreateInput>
  }

  /**
   * ClientName createMany
   */
  export type ClientNameCreateManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * The data used to create many ClientNames.
     */
    data: ClientNameCreateManyInput | ClientNameCreateManyInput[]
    skipDuplicates?: boolean
  }

  /**
   * ClientName createManyAndReturn
   */
  export type ClientNameCreateManyAndReturnArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the ClientName
     */
    select?: ClientNameSelectCreateManyAndReturn<ExtArgs> | null
    /**
     * Omit specific fields from the ClientName
     */
    omit?: ClientNameOmit<ExtArgs> | null
    /**
     * The data used to create many ClientNames.
     */
    data: ClientNameCreateManyInput | ClientNameCreateManyInput[]
    skipDuplicates?: boolean
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: ClientNameIncludeCreateManyAndReturn<ExtArgs> | null
  }

  /**
   * ClientName update
   */
  export type ClientNameUpdateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the ClientName
     */
    select?: ClientNameSelect<ExtArgs> | null
    /**
     * Omit specific fields from the ClientName
     */
    omit?: ClientNameOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: ClientNameInclude<ExtArgs> | null
    /**
     * The data needed to update a ClientName.
     */
    data: XOR<ClientNameUpdateInput, ClientNameUncheckedUpdateInput>
    /**
     * Choose, which ClientName to update.
     */
    where: ClientNameWhereUniqueInput
  }

  /**
   * ClientName updateMany
   */
  export type ClientNameUpdateManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * The data used to update ClientNames.
     */
    data: XOR<ClientNameUpdateManyMutationInput, ClientNameUncheckedUpdateManyInput>
    /**
     * Filter which ClientNames to update
     */
    where?: ClientNameWhereInput
    /**
     * Limit how many ClientNames to update.
     */
    limit?: number
  }

  /**
   * ClientName updateManyAndReturn
   */
  export type ClientNameUpdateManyAndReturnArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the ClientName
     */
    select?: ClientNameSelectUpdateManyAndReturn<ExtArgs> | null
    /**
     * Omit specific fields from the ClientName
     */
    omit?: ClientNameOmit<ExtArgs> | null
    /**
     * The data used to update ClientNames.
     */
    data: XOR<ClientNameUpdateManyMutationInput, ClientNameUncheckedUpdateManyInput>
    /**
     * Filter which ClientNames to update
     */
    where?: ClientNameWhereInput
    /**
     * Limit how many ClientNames to update.
     */
    limit?: number
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: ClientNameIncludeUpdateManyAndReturn<ExtArgs> | null
  }

  /**
   * ClientName upsert
   */
  export type ClientNameUpsertArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the ClientName
     */
    select?: ClientNameSelect<ExtArgs> | null
    /**
     * Omit specific fields from the ClientName
     */
    omit?: ClientNameOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: ClientNameInclude<ExtArgs> | null
    /**
     * The filter to search for the ClientName to update in case it exists.
     */
    where: ClientNameWhereUniqueInput
    /**
     * In case the ClientName found by the `where` argument doesn't exist, create a new ClientName with this data.
     */
    create: XOR<ClientNameCreateInput, ClientNameUncheckedCreateInput>
    /**
     * In case the ClientName was found with the provided `where` argument, update it with this data.
     */
    update: XOR<ClientNameUpdateInput, ClientNameUncheckedUpdateInput>
  }

  /**
   * ClientName delete
   */
  export type ClientNameDeleteArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the ClientName
     */
    select?: ClientNameSelect<ExtArgs> | null
    /**
     * Omit specific fields from the ClientName
     */
    omit?: ClientNameOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: ClientNameInclude<ExtArgs> | null
    /**
     * Filter which ClientName to delete.
     */
    where: ClientNameWhereUniqueInput
  }

  /**
   * ClientName deleteMany
   */
  export type ClientNameDeleteManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Filter which ClientNames to delete
     */
    where?: ClientNameWhereInput
    /**
     * Limit how many ClientNames to delete.
     */
    limit?: number
  }

  /**
   * ClientName without action
   */
  export type ClientNameDefaultArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the ClientName
     */
    select?: ClientNameSelect<ExtArgs> | null
    /**
     * Omit specific fields from the ClientName
     */
    omit?: ClientNameOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: ClientNameInclude<ExtArgs> | null
  }


  /**
   * Model Employee
   */

  export type AggregateEmployee = {
    _count: EmployeeCountAggregateOutputType | null
    _min: EmployeeMinAggregateOutputType | null
    _max: EmployeeMaxAggregateOutputType | null
  }

  export type EmployeeMinAggregateOutputType = {
    id: string | null
    organizationId: string | null
    fullName: string | null
    email: string | null
    userId: string | null
    createdAt: Date | null
  }

  export type EmployeeMaxAggregateOutputType = {
    id: string | null
    organizationId: string | null
    fullName: string | null
    email: string | null
    userId: string | null
    createdAt: Date | null
  }

  export type EmployeeCountAggregateOutputType = {
    id: number
    organizationId: number
    fullName: number
    email: number
    userId: number
    createdAt: number
    _all: number
  }


  export type EmployeeMinAggregateInputType = {
    id?: true
    organizationId?: true
    fullName?: true
    email?: true
    userId?: true
    createdAt?: true
  }

  export type EmployeeMaxAggregateInputType = {
    id?: true
    organizationId?: true
    fullName?: true
    email?: true
    userId?: true
    createdAt?: true
  }

  export type EmployeeCountAggregateInputType = {
    id?: true
    organizationId?: true
    fullName?: true
    email?: true
    userId?: true
    createdAt?: true
    _all?: true
  }

  export type EmployeeAggregateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Filter which Employee to aggregate.
     */
    where?: EmployeeWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of Employees to fetch.
     */
    orderBy?: EmployeeOrderByWithRelationInput | EmployeeOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the start position
     */
    cursor?: EmployeeWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` Employees from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` Employees.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Count returned Employees
    **/
    _count?: true | EmployeeCountAggregateInputType
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Select which fields to find the minimum value
    **/
    _min?: EmployeeMinAggregateInputType
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Select which fields to find the maximum value
    **/
    _max?: EmployeeMaxAggregateInputType
  }

  export type GetEmployeeAggregateType<T extends EmployeeAggregateArgs> = {
        [P in keyof T & keyof AggregateEmployee]: P extends '_count' | 'count'
      ? T[P] extends true
        ? number
        : GetScalarType<T[P], AggregateEmployee[P]>
      : GetScalarType<T[P], AggregateEmployee[P]>
  }




  export type EmployeeGroupByArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    where?: EmployeeWhereInput
    orderBy?: EmployeeOrderByWithAggregationInput | EmployeeOrderByWithAggregationInput[]
    by: EmployeeScalarFieldEnum[] | EmployeeScalarFieldEnum
    having?: EmployeeScalarWhereWithAggregatesInput
    take?: number
    skip?: number
    _count?: EmployeeCountAggregateInputType | true
    _min?: EmployeeMinAggregateInputType
    _max?: EmployeeMaxAggregateInputType
  }

  export type EmployeeGroupByOutputType = {
    id: string
    organizationId: string
    fullName: string
    email: string | null
    userId: string | null
    createdAt: Date
    _count: EmployeeCountAggregateOutputType | null
    _min: EmployeeMinAggregateOutputType | null
    _max: EmployeeMaxAggregateOutputType | null
  }

  type GetEmployeeGroupByPayload<T extends EmployeeGroupByArgs> = Prisma.PrismaPromise<
    Array<
      PickEnumerable<EmployeeGroupByOutputType, T['by']> &
        {
          [P in ((keyof T) & (keyof EmployeeGroupByOutputType))]: P extends '_count'
            ? T[P] extends boolean
              ? number
              : GetScalarType<T[P], EmployeeGroupByOutputType[P]>
            : GetScalarType<T[P], EmployeeGroupByOutputType[P]>
        }
      >
    >


  export type EmployeeSelect<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetSelect<{
    id?: boolean
    organizationId?: boolean
    fullName?: boolean
    email?: boolean
    userId?: boolean
    createdAt?: boolean
    organization?: boolean | OrganizationDefaultArgs<ExtArgs>
    user?: boolean | Employee$userArgs<ExtArgs>
    profileData?: boolean | Employee$profileDataArgs<ExtArgs>
    _count?: boolean | EmployeeCountOutputTypeDefaultArgs<ExtArgs>
  }, ExtArgs["result"]["employee"]>

  export type EmployeeSelectCreateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetSelect<{
    id?: boolean
    organizationId?: boolean
    fullName?: boolean
    email?: boolean
    userId?: boolean
    createdAt?: boolean
    organization?: boolean | OrganizationDefaultArgs<ExtArgs>
    user?: boolean | Employee$userArgs<ExtArgs>
  }, ExtArgs["result"]["employee"]>

  export type EmployeeSelectUpdateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetSelect<{
    id?: boolean
    organizationId?: boolean
    fullName?: boolean
    email?: boolean
    userId?: boolean
    createdAt?: boolean
    organization?: boolean | OrganizationDefaultArgs<ExtArgs>
    user?: boolean | Employee$userArgs<ExtArgs>
  }, ExtArgs["result"]["employee"]>

  export type EmployeeSelectScalar = {
    id?: boolean
    organizationId?: boolean
    fullName?: boolean
    email?: boolean
    userId?: boolean
    createdAt?: boolean
  }

  export type EmployeeOmit<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetOmit<"id" | "organizationId" | "fullName" | "email" | "userId" | "createdAt", ExtArgs["result"]["employee"]>
  export type EmployeeInclude<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    organization?: boolean | OrganizationDefaultArgs<ExtArgs>
    user?: boolean | Employee$userArgs<ExtArgs>
    profileData?: boolean | Employee$profileDataArgs<ExtArgs>
    _count?: boolean | EmployeeCountOutputTypeDefaultArgs<ExtArgs>
  }
  export type EmployeeIncludeCreateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    organization?: boolean | OrganizationDefaultArgs<ExtArgs>
    user?: boolean | Employee$userArgs<ExtArgs>
  }
  export type EmployeeIncludeUpdateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    organization?: boolean | OrganizationDefaultArgs<ExtArgs>
    user?: boolean | Employee$userArgs<ExtArgs>
  }

  export type $EmployeePayload<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    name: "Employee"
    objects: {
      organization: Prisma.$OrganizationPayload<ExtArgs>
      user: Prisma.$UserPayload<ExtArgs> | null
      profileData: Prisma.$ProfileDataPayload<ExtArgs>[]
    }
    scalars: $Extensions.GetPayloadResult<{
      id: string
      organizationId: string
      fullName: string
      /**
       * The work email; empty when not given.
       */
      email: string | null
      /**
       * The account the company made for them; empty while there is none.
       */
      userId: string | null
      createdAt: Date
    }, ExtArgs["result"]["employee"]>
    composites: {}
  }

  type EmployeeGetPayload<S extends boolean | null | undefined | EmployeeDefaultArgs> = $Result.GetResult<Prisma.$EmployeePayload, S>

  type EmployeeCountArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> =
    Omit<EmployeeFindManyArgs, 'select' | 'include' | 'distinct' | 'omit'> & {
      select?: EmployeeCountAggregateInputType | true
    }

  export interface EmployeeDelegate<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs, GlobalOmitOptions = {}> {
    [K: symbol]: { types: Prisma.TypeMap<ExtArgs>['model']['Employee'], meta: { name: 'Employee' } }
    /**
     * Find zero or one Employee that matches the filter.
     * @param {EmployeeFindUniqueArgs} args - Arguments to find a Employee
     * @example
     * // Get one Employee
     * const employee = await prisma.employee.findUnique({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findUnique<T extends EmployeeFindUniqueArgs>(args: SelectSubset<T, EmployeeFindUniqueArgs<ExtArgs>>): Prisma__EmployeeClient<$Result.GetResult<Prisma.$EmployeePayload<ExtArgs>, T, "findUnique", GlobalOmitOptions> | null, null, ExtArgs, GlobalOmitOptions>

    /**
     * Find one Employee that matches the filter or throw an error with `error.code='P2025'`
     * if no matches were found.
     * @param {EmployeeFindUniqueOrThrowArgs} args - Arguments to find a Employee
     * @example
     * // Get one Employee
     * const employee = await prisma.employee.findUniqueOrThrow({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findUniqueOrThrow<T extends EmployeeFindUniqueOrThrowArgs>(args: SelectSubset<T, EmployeeFindUniqueOrThrowArgs<ExtArgs>>): Prisma__EmployeeClient<$Result.GetResult<Prisma.$EmployeePayload<ExtArgs>, T, "findUniqueOrThrow", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Find the first Employee that matches the filter.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {EmployeeFindFirstArgs} args - Arguments to find a Employee
     * @example
     * // Get one Employee
     * const employee = await prisma.employee.findFirst({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findFirst<T extends EmployeeFindFirstArgs>(args?: SelectSubset<T, EmployeeFindFirstArgs<ExtArgs>>): Prisma__EmployeeClient<$Result.GetResult<Prisma.$EmployeePayload<ExtArgs>, T, "findFirst", GlobalOmitOptions> | null, null, ExtArgs, GlobalOmitOptions>

    /**
     * Find the first Employee that matches the filter or
     * throw `PrismaKnownClientError` with `P2025` code if no matches were found.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {EmployeeFindFirstOrThrowArgs} args - Arguments to find a Employee
     * @example
     * // Get one Employee
     * const employee = await prisma.employee.findFirstOrThrow({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findFirstOrThrow<T extends EmployeeFindFirstOrThrowArgs>(args?: SelectSubset<T, EmployeeFindFirstOrThrowArgs<ExtArgs>>): Prisma__EmployeeClient<$Result.GetResult<Prisma.$EmployeePayload<ExtArgs>, T, "findFirstOrThrow", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Find zero or more Employees that matches the filter.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {EmployeeFindManyArgs} args - Arguments to filter and select certain fields only.
     * @example
     * // Get all Employees
     * const employees = await prisma.employee.findMany()
     * 
     * // Get first 10 Employees
     * const employees = await prisma.employee.findMany({ take: 10 })
     * 
     * // Only select the `id`
     * const employeeWithIdOnly = await prisma.employee.findMany({ select: { id: true } })
     * 
     */
    findMany<T extends EmployeeFindManyArgs>(args?: SelectSubset<T, EmployeeFindManyArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$EmployeePayload<ExtArgs>, T, "findMany", GlobalOmitOptions>>

    /**
     * Create a Employee.
     * @param {EmployeeCreateArgs} args - Arguments to create a Employee.
     * @example
     * // Create one Employee
     * const Employee = await prisma.employee.create({
     *   data: {
     *     // ... data to create a Employee
     *   }
     * })
     * 
     */
    create<T extends EmployeeCreateArgs>(args: SelectSubset<T, EmployeeCreateArgs<ExtArgs>>): Prisma__EmployeeClient<$Result.GetResult<Prisma.$EmployeePayload<ExtArgs>, T, "create", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Create many Employees.
     * @param {EmployeeCreateManyArgs} args - Arguments to create many Employees.
     * @example
     * // Create many Employees
     * const employee = await prisma.employee.createMany({
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     *     
     */
    createMany<T extends EmployeeCreateManyArgs>(args?: SelectSubset<T, EmployeeCreateManyArgs<ExtArgs>>): Prisma.PrismaPromise<BatchPayload>

    /**
     * Create many Employees and returns the data saved in the database.
     * @param {EmployeeCreateManyAndReturnArgs} args - Arguments to create many Employees.
     * @example
     * // Create many Employees
     * const employee = await prisma.employee.createManyAndReturn({
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * 
     * // Create many Employees and only return the `id`
     * const employeeWithIdOnly = await prisma.employee.createManyAndReturn({
     *   select: { id: true },
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * 
     */
    createManyAndReturn<T extends EmployeeCreateManyAndReturnArgs>(args?: SelectSubset<T, EmployeeCreateManyAndReturnArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$EmployeePayload<ExtArgs>, T, "createManyAndReturn", GlobalOmitOptions>>

    /**
     * Delete a Employee.
     * @param {EmployeeDeleteArgs} args - Arguments to delete one Employee.
     * @example
     * // Delete one Employee
     * const Employee = await prisma.employee.delete({
     *   where: {
     *     // ... filter to delete one Employee
     *   }
     * })
     * 
     */
    delete<T extends EmployeeDeleteArgs>(args: SelectSubset<T, EmployeeDeleteArgs<ExtArgs>>): Prisma__EmployeeClient<$Result.GetResult<Prisma.$EmployeePayload<ExtArgs>, T, "delete", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Update one Employee.
     * @param {EmployeeUpdateArgs} args - Arguments to update one Employee.
     * @example
     * // Update one Employee
     * const employee = await prisma.employee.update({
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: {
     *     // ... provide data here
     *   }
     * })
     * 
     */
    update<T extends EmployeeUpdateArgs>(args: SelectSubset<T, EmployeeUpdateArgs<ExtArgs>>): Prisma__EmployeeClient<$Result.GetResult<Prisma.$EmployeePayload<ExtArgs>, T, "update", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Delete zero or more Employees.
     * @param {EmployeeDeleteManyArgs} args - Arguments to filter Employees to delete.
     * @example
     * // Delete a few Employees
     * const { count } = await prisma.employee.deleteMany({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     * 
     */
    deleteMany<T extends EmployeeDeleteManyArgs>(args?: SelectSubset<T, EmployeeDeleteManyArgs<ExtArgs>>): Prisma.PrismaPromise<BatchPayload>

    /**
     * Update zero or more Employees.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {EmployeeUpdateManyArgs} args - Arguments to update one or more rows.
     * @example
     * // Update many Employees
     * const employee = await prisma.employee.updateMany({
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: {
     *     // ... provide data here
     *   }
     * })
     * 
     */
    updateMany<T extends EmployeeUpdateManyArgs>(args: SelectSubset<T, EmployeeUpdateManyArgs<ExtArgs>>): Prisma.PrismaPromise<BatchPayload>

    /**
     * Update zero or more Employees and returns the data updated in the database.
     * @param {EmployeeUpdateManyAndReturnArgs} args - Arguments to update many Employees.
     * @example
     * // Update many Employees
     * const employee = await prisma.employee.updateManyAndReturn({
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * 
     * // Update zero or more Employees and only return the `id`
     * const employeeWithIdOnly = await prisma.employee.updateManyAndReturn({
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
    updateManyAndReturn<T extends EmployeeUpdateManyAndReturnArgs>(args: SelectSubset<T, EmployeeUpdateManyAndReturnArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$EmployeePayload<ExtArgs>, T, "updateManyAndReturn", GlobalOmitOptions>>

    /**
     * Create or update one Employee.
     * @param {EmployeeUpsertArgs} args - Arguments to update or create a Employee.
     * @example
     * // Update or create a Employee
     * const employee = await prisma.employee.upsert({
     *   create: {
     *     // ... data to create a Employee
     *   },
     *   update: {
     *     // ... in case it already exists, update
     *   },
     *   where: {
     *     // ... the filter for the Employee we want to update
     *   }
     * })
     */
    upsert<T extends EmployeeUpsertArgs>(args: SelectSubset<T, EmployeeUpsertArgs<ExtArgs>>): Prisma__EmployeeClient<$Result.GetResult<Prisma.$EmployeePayload<ExtArgs>, T, "upsert", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>


    /**
     * Count the number of Employees.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {EmployeeCountArgs} args - Arguments to filter Employees to count.
     * @example
     * // Count the number of Employees
     * const count = await prisma.employee.count({
     *   where: {
     *     // ... the filter for the Employees we want to count
     *   }
     * })
    **/
    count<T extends EmployeeCountArgs>(
      args?: Subset<T, EmployeeCountArgs>,
    ): Prisma.PrismaPromise<
      T extends $Utils.Record<'select', any>
        ? T['select'] extends true
          ? number
          : GetScalarType<T['select'], EmployeeCountAggregateOutputType>
        : number
    >

    /**
     * Allows you to perform aggregations operations on a Employee.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {EmployeeAggregateArgs} args - Select which aggregations you would like to apply and on what fields.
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
    aggregate<T extends EmployeeAggregateArgs>(args: Subset<T, EmployeeAggregateArgs>): Prisma.PrismaPromise<GetEmployeeAggregateType<T>>

    /**
     * Group by Employee.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {EmployeeGroupByArgs} args - Group by arguments.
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
      T extends EmployeeGroupByArgs,
      HasSelectOrTake extends Or<
        Extends<'skip', Keys<T>>,
        Extends<'take', Keys<T>>
      >,
      OrderByArg extends True extends HasSelectOrTake
        ? { orderBy: EmployeeGroupByArgs['orderBy'] }
        : { orderBy?: EmployeeGroupByArgs['orderBy'] },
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
    >(args: SubsetIntersection<T, EmployeeGroupByArgs, OrderByArg> & InputErrors): {} extends InputErrors ? GetEmployeeGroupByPayload<T> : Prisma.PrismaPromise<InputErrors>
  /**
   * Fields of the Employee model
   */
  readonly fields: EmployeeFieldRefs;
  }

  /**
   * The delegate class that acts as a "Promise-like" for Employee.
   * Why is this prefixed with `Prisma__`?
   * Because we want to prevent naming conflicts as mentioned in
   * https://github.com/prisma/prisma-client-js/issues/707
   */
  export interface Prisma__EmployeeClient<T, Null = never, ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs, GlobalOmitOptions = {}> extends Prisma.PrismaPromise<T> {
    readonly [Symbol.toStringTag]: "PrismaPromise"
    organization<T extends OrganizationDefaultArgs<ExtArgs> = {}>(args?: Subset<T, OrganizationDefaultArgs<ExtArgs>>): Prisma__OrganizationClient<$Result.GetResult<Prisma.$OrganizationPayload<ExtArgs>, T, "findUniqueOrThrow", GlobalOmitOptions> | Null, Null, ExtArgs, GlobalOmitOptions>
    user<T extends Employee$userArgs<ExtArgs> = {}>(args?: Subset<T, Employee$userArgs<ExtArgs>>): Prisma__UserClient<$Result.GetResult<Prisma.$UserPayload<ExtArgs>, T, "findUniqueOrThrow", GlobalOmitOptions> | null, null, ExtArgs, GlobalOmitOptions>
    profileData<T extends Employee$profileDataArgs<ExtArgs> = {}>(args?: Subset<T, Employee$profileDataArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$ProfileDataPayload<ExtArgs>, T, "findMany", GlobalOmitOptions> | Null>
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
   * Fields of the Employee model
   */
  interface EmployeeFieldRefs {
    readonly id: FieldRef<"Employee", 'String'>
    readonly organizationId: FieldRef<"Employee", 'String'>
    readonly fullName: FieldRef<"Employee", 'String'>
    readonly email: FieldRef<"Employee", 'String'>
    readonly userId: FieldRef<"Employee", 'String'>
    readonly createdAt: FieldRef<"Employee", 'DateTime'>
  }
    

  // Custom InputTypes
  /**
   * Employee findUnique
   */
  export type EmployeeFindUniqueArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Employee
     */
    select?: EmployeeSelect<ExtArgs> | null
    /**
     * Omit specific fields from the Employee
     */
    omit?: EmployeeOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: EmployeeInclude<ExtArgs> | null
    /**
     * Filter, which Employee to fetch.
     */
    where: EmployeeWhereUniqueInput
  }

  /**
   * Employee findUniqueOrThrow
   */
  export type EmployeeFindUniqueOrThrowArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Employee
     */
    select?: EmployeeSelect<ExtArgs> | null
    /**
     * Omit specific fields from the Employee
     */
    omit?: EmployeeOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: EmployeeInclude<ExtArgs> | null
    /**
     * Filter, which Employee to fetch.
     */
    where: EmployeeWhereUniqueInput
  }

  /**
   * Employee findFirst
   */
  export type EmployeeFindFirstArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Employee
     */
    select?: EmployeeSelect<ExtArgs> | null
    /**
     * Omit specific fields from the Employee
     */
    omit?: EmployeeOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: EmployeeInclude<ExtArgs> | null
    /**
     * Filter, which Employee to fetch.
     */
    where?: EmployeeWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of Employees to fetch.
     */
    orderBy?: EmployeeOrderByWithRelationInput | EmployeeOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for searching for Employees.
     */
    cursor?: EmployeeWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` Employees from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` Employees.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/distinct Distinct Docs}
     * 
     * Filter by unique combinations of Employees.
     */
    distinct?: EmployeeScalarFieldEnum | EmployeeScalarFieldEnum[]
  }

  /**
   * Employee findFirstOrThrow
   */
  export type EmployeeFindFirstOrThrowArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Employee
     */
    select?: EmployeeSelect<ExtArgs> | null
    /**
     * Omit specific fields from the Employee
     */
    omit?: EmployeeOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: EmployeeInclude<ExtArgs> | null
    /**
     * Filter, which Employee to fetch.
     */
    where?: EmployeeWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of Employees to fetch.
     */
    orderBy?: EmployeeOrderByWithRelationInput | EmployeeOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for searching for Employees.
     */
    cursor?: EmployeeWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` Employees from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` Employees.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/distinct Distinct Docs}
     * 
     * Filter by unique combinations of Employees.
     */
    distinct?: EmployeeScalarFieldEnum | EmployeeScalarFieldEnum[]
  }

  /**
   * Employee findMany
   */
  export type EmployeeFindManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Employee
     */
    select?: EmployeeSelect<ExtArgs> | null
    /**
     * Omit specific fields from the Employee
     */
    omit?: EmployeeOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: EmployeeInclude<ExtArgs> | null
    /**
     * Filter, which Employees to fetch.
     */
    where?: EmployeeWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of Employees to fetch.
     */
    orderBy?: EmployeeOrderByWithRelationInput | EmployeeOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for listing Employees.
     */
    cursor?: EmployeeWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` Employees from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` Employees.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/distinct Distinct Docs}
     * 
     * Filter by unique combinations of Employees.
     */
    distinct?: EmployeeScalarFieldEnum | EmployeeScalarFieldEnum[]
  }

  /**
   * Employee create
   */
  export type EmployeeCreateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Employee
     */
    select?: EmployeeSelect<ExtArgs> | null
    /**
     * Omit specific fields from the Employee
     */
    omit?: EmployeeOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: EmployeeInclude<ExtArgs> | null
    /**
     * The data needed to create a Employee.
     */
    data: XOR<EmployeeCreateInput, EmployeeUncheckedCreateInput>
  }

  /**
   * Employee createMany
   */
  export type EmployeeCreateManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * The data used to create many Employees.
     */
    data: EmployeeCreateManyInput | EmployeeCreateManyInput[]
    skipDuplicates?: boolean
  }

  /**
   * Employee createManyAndReturn
   */
  export type EmployeeCreateManyAndReturnArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Employee
     */
    select?: EmployeeSelectCreateManyAndReturn<ExtArgs> | null
    /**
     * Omit specific fields from the Employee
     */
    omit?: EmployeeOmit<ExtArgs> | null
    /**
     * The data used to create many Employees.
     */
    data: EmployeeCreateManyInput | EmployeeCreateManyInput[]
    skipDuplicates?: boolean
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: EmployeeIncludeCreateManyAndReturn<ExtArgs> | null
  }

  /**
   * Employee update
   */
  export type EmployeeUpdateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Employee
     */
    select?: EmployeeSelect<ExtArgs> | null
    /**
     * Omit specific fields from the Employee
     */
    omit?: EmployeeOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: EmployeeInclude<ExtArgs> | null
    /**
     * The data needed to update a Employee.
     */
    data: XOR<EmployeeUpdateInput, EmployeeUncheckedUpdateInput>
    /**
     * Choose, which Employee to update.
     */
    where: EmployeeWhereUniqueInput
  }

  /**
   * Employee updateMany
   */
  export type EmployeeUpdateManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * The data used to update Employees.
     */
    data: XOR<EmployeeUpdateManyMutationInput, EmployeeUncheckedUpdateManyInput>
    /**
     * Filter which Employees to update
     */
    where?: EmployeeWhereInput
    /**
     * Limit how many Employees to update.
     */
    limit?: number
  }

  /**
   * Employee updateManyAndReturn
   */
  export type EmployeeUpdateManyAndReturnArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Employee
     */
    select?: EmployeeSelectUpdateManyAndReturn<ExtArgs> | null
    /**
     * Omit specific fields from the Employee
     */
    omit?: EmployeeOmit<ExtArgs> | null
    /**
     * The data used to update Employees.
     */
    data: XOR<EmployeeUpdateManyMutationInput, EmployeeUncheckedUpdateManyInput>
    /**
     * Filter which Employees to update
     */
    where?: EmployeeWhereInput
    /**
     * Limit how many Employees to update.
     */
    limit?: number
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: EmployeeIncludeUpdateManyAndReturn<ExtArgs> | null
  }

  /**
   * Employee upsert
   */
  export type EmployeeUpsertArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Employee
     */
    select?: EmployeeSelect<ExtArgs> | null
    /**
     * Omit specific fields from the Employee
     */
    omit?: EmployeeOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: EmployeeInclude<ExtArgs> | null
    /**
     * The filter to search for the Employee to update in case it exists.
     */
    where: EmployeeWhereUniqueInput
    /**
     * In case the Employee found by the `where` argument doesn't exist, create a new Employee with this data.
     */
    create: XOR<EmployeeCreateInput, EmployeeUncheckedCreateInput>
    /**
     * In case the Employee was found with the provided `where` argument, update it with this data.
     */
    update: XOR<EmployeeUpdateInput, EmployeeUncheckedUpdateInput>
  }

  /**
   * Employee delete
   */
  export type EmployeeDeleteArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Employee
     */
    select?: EmployeeSelect<ExtArgs> | null
    /**
     * Omit specific fields from the Employee
     */
    omit?: EmployeeOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: EmployeeInclude<ExtArgs> | null
    /**
     * Filter which Employee to delete.
     */
    where: EmployeeWhereUniqueInput
  }

  /**
   * Employee deleteMany
   */
  export type EmployeeDeleteManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Filter which Employees to delete
     */
    where?: EmployeeWhereInput
    /**
     * Limit how many Employees to delete.
     */
    limit?: number
  }

  /**
   * Employee.user
   */
  export type Employee$userArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the User
     */
    select?: UserSelect<ExtArgs> | null
    /**
     * Omit specific fields from the User
     */
    omit?: UserOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: UserInclude<ExtArgs> | null
    where?: UserWhereInput
  }

  /**
   * Employee.profileData
   */
  export type Employee$profileDataArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the ProfileData
     */
    select?: ProfileDataSelect<ExtArgs> | null
    /**
     * Omit specific fields from the ProfileData
     */
    omit?: ProfileDataOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: ProfileDataInclude<ExtArgs> | null
    where?: ProfileDataWhereInput
    orderBy?: ProfileDataOrderByWithRelationInput | ProfileDataOrderByWithRelationInput[]
    cursor?: ProfileDataWhereUniqueInput
    take?: number
    skip?: number
    distinct?: ProfileDataScalarFieldEnum | ProfileDataScalarFieldEnum[]
  }

  /**
   * Employee without action
   */
  export type EmployeeDefaultArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Employee
     */
    select?: EmployeeSelect<ExtArgs> | null
    /**
     * Omit specific fields from the Employee
     */
    omit?: EmployeeOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: EmployeeInclude<ExtArgs> | null
  }


  /**
   * Model OrganizationManager
   */

  export type AggregateOrganizationManager = {
    _count: OrganizationManagerCountAggregateOutputType | null
    _min: OrganizationManagerMinAggregateOutputType | null
    _max: OrganizationManagerMaxAggregateOutputType | null
  }

  export type OrganizationManagerMinAggregateOutputType = {
    userId: string | null
    organizationId: string | null
    role: $Enums.ManagerRole | null
  }

  export type OrganizationManagerMaxAggregateOutputType = {
    userId: string | null
    organizationId: string | null
    role: $Enums.ManagerRole | null
  }

  export type OrganizationManagerCountAggregateOutputType = {
    userId: number
    organizationId: number
    role: number
    _all: number
  }


  export type OrganizationManagerMinAggregateInputType = {
    userId?: true
    organizationId?: true
    role?: true
  }

  export type OrganizationManagerMaxAggregateInputType = {
    userId?: true
    organizationId?: true
    role?: true
  }

  export type OrganizationManagerCountAggregateInputType = {
    userId?: true
    organizationId?: true
    role?: true
    _all?: true
  }

  export type OrganizationManagerAggregateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Filter which OrganizationManager to aggregate.
     */
    where?: OrganizationManagerWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of OrganizationManagers to fetch.
     */
    orderBy?: OrganizationManagerOrderByWithRelationInput | OrganizationManagerOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the start position
     */
    cursor?: OrganizationManagerWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` OrganizationManagers from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` OrganizationManagers.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Count returned OrganizationManagers
    **/
    _count?: true | OrganizationManagerCountAggregateInputType
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Select which fields to find the minimum value
    **/
    _min?: OrganizationManagerMinAggregateInputType
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Select which fields to find the maximum value
    **/
    _max?: OrganizationManagerMaxAggregateInputType
  }

  export type GetOrganizationManagerAggregateType<T extends OrganizationManagerAggregateArgs> = {
        [P in keyof T & keyof AggregateOrganizationManager]: P extends '_count' | 'count'
      ? T[P] extends true
        ? number
        : GetScalarType<T[P], AggregateOrganizationManager[P]>
      : GetScalarType<T[P], AggregateOrganizationManager[P]>
  }




  export type OrganizationManagerGroupByArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    where?: OrganizationManagerWhereInput
    orderBy?: OrganizationManagerOrderByWithAggregationInput | OrganizationManagerOrderByWithAggregationInput[]
    by: OrganizationManagerScalarFieldEnum[] | OrganizationManagerScalarFieldEnum
    having?: OrganizationManagerScalarWhereWithAggregatesInput
    take?: number
    skip?: number
    _count?: OrganizationManagerCountAggregateInputType | true
    _min?: OrganizationManagerMinAggregateInputType
    _max?: OrganizationManagerMaxAggregateInputType
  }

  export type OrganizationManagerGroupByOutputType = {
    userId: string
    organizationId: string
    role: $Enums.ManagerRole
    _count: OrganizationManagerCountAggregateOutputType | null
    _min: OrganizationManagerMinAggregateOutputType | null
    _max: OrganizationManagerMaxAggregateOutputType | null
  }

  type GetOrganizationManagerGroupByPayload<T extends OrganizationManagerGroupByArgs> = Prisma.PrismaPromise<
    Array<
      PickEnumerable<OrganizationManagerGroupByOutputType, T['by']> &
        {
          [P in ((keyof T) & (keyof OrganizationManagerGroupByOutputType))]: P extends '_count'
            ? T[P] extends boolean
              ? number
              : GetScalarType<T[P], OrganizationManagerGroupByOutputType[P]>
            : GetScalarType<T[P], OrganizationManagerGroupByOutputType[P]>
        }
      >
    >


  export type OrganizationManagerSelect<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetSelect<{
    userId?: boolean
    organizationId?: boolean
    role?: boolean
    user?: boolean | UserDefaultArgs<ExtArgs>
    organization?: boolean | OrganizationDefaultArgs<ExtArgs>
  }, ExtArgs["result"]["organizationManager"]>

  export type OrganizationManagerSelectCreateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetSelect<{
    userId?: boolean
    organizationId?: boolean
    role?: boolean
    user?: boolean | UserDefaultArgs<ExtArgs>
    organization?: boolean | OrganizationDefaultArgs<ExtArgs>
  }, ExtArgs["result"]["organizationManager"]>

  export type OrganizationManagerSelectUpdateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetSelect<{
    userId?: boolean
    organizationId?: boolean
    role?: boolean
    user?: boolean | UserDefaultArgs<ExtArgs>
    organization?: boolean | OrganizationDefaultArgs<ExtArgs>
  }, ExtArgs["result"]["organizationManager"]>

  export type OrganizationManagerSelectScalar = {
    userId?: boolean
    organizationId?: boolean
    role?: boolean
  }

  export type OrganizationManagerOmit<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetOmit<"userId" | "organizationId" | "role", ExtArgs["result"]["organizationManager"]>
  export type OrganizationManagerInclude<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    user?: boolean | UserDefaultArgs<ExtArgs>
    organization?: boolean | OrganizationDefaultArgs<ExtArgs>
  }
  export type OrganizationManagerIncludeCreateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    user?: boolean | UserDefaultArgs<ExtArgs>
    organization?: boolean | OrganizationDefaultArgs<ExtArgs>
  }
  export type OrganizationManagerIncludeUpdateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    user?: boolean | UserDefaultArgs<ExtArgs>
    organization?: boolean | OrganizationDefaultArgs<ExtArgs>
  }

  export type $OrganizationManagerPayload<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    name: "OrganizationManager"
    objects: {
      user: Prisma.$UserPayload<ExtArgs>
      organization: Prisma.$OrganizationPayload<ExtArgs>
    }
    scalars: $Extensions.GetPayloadResult<{
      userId: string
      organizationId: string
      role: $Enums.ManagerRole
    }, ExtArgs["result"]["organizationManager"]>
    composites: {}
  }

  type OrganizationManagerGetPayload<S extends boolean | null | undefined | OrganizationManagerDefaultArgs> = $Result.GetResult<Prisma.$OrganizationManagerPayload, S>

  type OrganizationManagerCountArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> =
    Omit<OrganizationManagerFindManyArgs, 'select' | 'include' | 'distinct' | 'omit'> & {
      select?: OrganizationManagerCountAggregateInputType | true
    }

  export interface OrganizationManagerDelegate<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs, GlobalOmitOptions = {}> {
    [K: symbol]: { types: Prisma.TypeMap<ExtArgs>['model']['OrganizationManager'], meta: { name: 'OrganizationManager' } }
    /**
     * Find zero or one OrganizationManager that matches the filter.
     * @param {OrganizationManagerFindUniqueArgs} args - Arguments to find a OrganizationManager
     * @example
     * // Get one OrganizationManager
     * const organizationManager = await prisma.organizationManager.findUnique({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findUnique<T extends OrganizationManagerFindUniqueArgs>(args: SelectSubset<T, OrganizationManagerFindUniqueArgs<ExtArgs>>): Prisma__OrganizationManagerClient<$Result.GetResult<Prisma.$OrganizationManagerPayload<ExtArgs>, T, "findUnique", GlobalOmitOptions> | null, null, ExtArgs, GlobalOmitOptions>

    /**
     * Find one OrganizationManager that matches the filter or throw an error with `error.code='P2025'`
     * if no matches were found.
     * @param {OrganizationManagerFindUniqueOrThrowArgs} args - Arguments to find a OrganizationManager
     * @example
     * // Get one OrganizationManager
     * const organizationManager = await prisma.organizationManager.findUniqueOrThrow({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findUniqueOrThrow<T extends OrganizationManagerFindUniqueOrThrowArgs>(args: SelectSubset<T, OrganizationManagerFindUniqueOrThrowArgs<ExtArgs>>): Prisma__OrganizationManagerClient<$Result.GetResult<Prisma.$OrganizationManagerPayload<ExtArgs>, T, "findUniqueOrThrow", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Find the first OrganizationManager that matches the filter.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {OrganizationManagerFindFirstArgs} args - Arguments to find a OrganizationManager
     * @example
     * // Get one OrganizationManager
     * const organizationManager = await prisma.organizationManager.findFirst({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findFirst<T extends OrganizationManagerFindFirstArgs>(args?: SelectSubset<T, OrganizationManagerFindFirstArgs<ExtArgs>>): Prisma__OrganizationManagerClient<$Result.GetResult<Prisma.$OrganizationManagerPayload<ExtArgs>, T, "findFirst", GlobalOmitOptions> | null, null, ExtArgs, GlobalOmitOptions>

    /**
     * Find the first OrganizationManager that matches the filter or
     * throw `PrismaKnownClientError` with `P2025` code if no matches were found.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {OrganizationManagerFindFirstOrThrowArgs} args - Arguments to find a OrganizationManager
     * @example
     * // Get one OrganizationManager
     * const organizationManager = await prisma.organizationManager.findFirstOrThrow({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findFirstOrThrow<T extends OrganizationManagerFindFirstOrThrowArgs>(args?: SelectSubset<T, OrganizationManagerFindFirstOrThrowArgs<ExtArgs>>): Prisma__OrganizationManagerClient<$Result.GetResult<Prisma.$OrganizationManagerPayload<ExtArgs>, T, "findFirstOrThrow", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Find zero or more OrganizationManagers that matches the filter.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {OrganizationManagerFindManyArgs} args - Arguments to filter and select certain fields only.
     * @example
     * // Get all OrganizationManagers
     * const organizationManagers = await prisma.organizationManager.findMany()
     * 
     * // Get first 10 OrganizationManagers
     * const organizationManagers = await prisma.organizationManager.findMany({ take: 10 })
     * 
     * // Only select the `userId`
     * const organizationManagerWithUserIdOnly = await prisma.organizationManager.findMany({ select: { userId: true } })
     * 
     */
    findMany<T extends OrganizationManagerFindManyArgs>(args?: SelectSubset<T, OrganizationManagerFindManyArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$OrganizationManagerPayload<ExtArgs>, T, "findMany", GlobalOmitOptions>>

    /**
     * Create a OrganizationManager.
     * @param {OrganizationManagerCreateArgs} args - Arguments to create a OrganizationManager.
     * @example
     * // Create one OrganizationManager
     * const OrganizationManager = await prisma.organizationManager.create({
     *   data: {
     *     // ... data to create a OrganizationManager
     *   }
     * })
     * 
     */
    create<T extends OrganizationManagerCreateArgs>(args: SelectSubset<T, OrganizationManagerCreateArgs<ExtArgs>>): Prisma__OrganizationManagerClient<$Result.GetResult<Prisma.$OrganizationManagerPayload<ExtArgs>, T, "create", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Create many OrganizationManagers.
     * @param {OrganizationManagerCreateManyArgs} args - Arguments to create many OrganizationManagers.
     * @example
     * // Create many OrganizationManagers
     * const organizationManager = await prisma.organizationManager.createMany({
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     *     
     */
    createMany<T extends OrganizationManagerCreateManyArgs>(args?: SelectSubset<T, OrganizationManagerCreateManyArgs<ExtArgs>>): Prisma.PrismaPromise<BatchPayload>

    /**
     * Create many OrganizationManagers and returns the data saved in the database.
     * @param {OrganizationManagerCreateManyAndReturnArgs} args - Arguments to create many OrganizationManagers.
     * @example
     * // Create many OrganizationManagers
     * const organizationManager = await prisma.organizationManager.createManyAndReturn({
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * 
     * // Create many OrganizationManagers and only return the `userId`
     * const organizationManagerWithUserIdOnly = await prisma.organizationManager.createManyAndReturn({
     *   select: { userId: true },
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * 
     */
    createManyAndReturn<T extends OrganizationManagerCreateManyAndReturnArgs>(args?: SelectSubset<T, OrganizationManagerCreateManyAndReturnArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$OrganizationManagerPayload<ExtArgs>, T, "createManyAndReturn", GlobalOmitOptions>>

    /**
     * Delete a OrganizationManager.
     * @param {OrganizationManagerDeleteArgs} args - Arguments to delete one OrganizationManager.
     * @example
     * // Delete one OrganizationManager
     * const OrganizationManager = await prisma.organizationManager.delete({
     *   where: {
     *     // ... filter to delete one OrganizationManager
     *   }
     * })
     * 
     */
    delete<T extends OrganizationManagerDeleteArgs>(args: SelectSubset<T, OrganizationManagerDeleteArgs<ExtArgs>>): Prisma__OrganizationManagerClient<$Result.GetResult<Prisma.$OrganizationManagerPayload<ExtArgs>, T, "delete", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Update one OrganizationManager.
     * @param {OrganizationManagerUpdateArgs} args - Arguments to update one OrganizationManager.
     * @example
     * // Update one OrganizationManager
     * const organizationManager = await prisma.organizationManager.update({
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: {
     *     // ... provide data here
     *   }
     * })
     * 
     */
    update<T extends OrganizationManagerUpdateArgs>(args: SelectSubset<T, OrganizationManagerUpdateArgs<ExtArgs>>): Prisma__OrganizationManagerClient<$Result.GetResult<Prisma.$OrganizationManagerPayload<ExtArgs>, T, "update", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Delete zero or more OrganizationManagers.
     * @param {OrganizationManagerDeleteManyArgs} args - Arguments to filter OrganizationManagers to delete.
     * @example
     * // Delete a few OrganizationManagers
     * const { count } = await prisma.organizationManager.deleteMany({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     * 
     */
    deleteMany<T extends OrganizationManagerDeleteManyArgs>(args?: SelectSubset<T, OrganizationManagerDeleteManyArgs<ExtArgs>>): Prisma.PrismaPromise<BatchPayload>

    /**
     * Update zero or more OrganizationManagers.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {OrganizationManagerUpdateManyArgs} args - Arguments to update one or more rows.
     * @example
     * // Update many OrganizationManagers
     * const organizationManager = await prisma.organizationManager.updateMany({
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: {
     *     // ... provide data here
     *   }
     * })
     * 
     */
    updateMany<T extends OrganizationManagerUpdateManyArgs>(args: SelectSubset<T, OrganizationManagerUpdateManyArgs<ExtArgs>>): Prisma.PrismaPromise<BatchPayload>

    /**
     * Update zero or more OrganizationManagers and returns the data updated in the database.
     * @param {OrganizationManagerUpdateManyAndReturnArgs} args - Arguments to update many OrganizationManagers.
     * @example
     * // Update many OrganizationManagers
     * const organizationManager = await prisma.organizationManager.updateManyAndReturn({
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * 
     * // Update zero or more OrganizationManagers and only return the `userId`
     * const organizationManagerWithUserIdOnly = await prisma.organizationManager.updateManyAndReturn({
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
    updateManyAndReturn<T extends OrganizationManagerUpdateManyAndReturnArgs>(args: SelectSubset<T, OrganizationManagerUpdateManyAndReturnArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$OrganizationManagerPayload<ExtArgs>, T, "updateManyAndReturn", GlobalOmitOptions>>

    /**
     * Create or update one OrganizationManager.
     * @param {OrganizationManagerUpsertArgs} args - Arguments to update or create a OrganizationManager.
     * @example
     * // Update or create a OrganizationManager
     * const organizationManager = await prisma.organizationManager.upsert({
     *   create: {
     *     // ... data to create a OrganizationManager
     *   },
     *   update: {
     *     // ... in case it already exists, update
     *   },
     *   where: {
     *     // ... the filter for the OrganizationManager we want to update
     *   }
     * })
     */
    upsert<T extends OrganizationManagerUpsertArgs>(args: SelectSubset<T, OrganizationManagerUpsertArgs<ExtArgs>>): Prisma__OrganizationManagerClient<$Result.GetResult<Prisma.$OrganizationManagerPayload<ExtArgs>, T, "upsert", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>


    /**
     * Count the number of OrganizationManagers.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {OrganizationManagerCountArgs} args - Arguments to filter OrganizationManagers to count.
     * @example
     * // Count the number of OrganizationManagers
     * const count = await prisma.organizationManager.count({
     *   where: {
     *     // ... the filter for the OrganizationManagers we want to count
     *   }
     * })
    **/
    count<T extends OrganizationManagerCountArgs>(
      args?: Subset<T, OrganizationManagerCountArgs>,
    ): Prisma.PrismaPromise<
      T extends $Utils.Record<'select', any>
        ? T['select'] extends true
          ? number
          : GetScalarType<T['select'], OrganizationManagerCountAggregateOutputType>
        : number
    >

    /**
     * Allows you to perform aggregations operations on a OrganizationManager.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {OrganizationManagerAggregateArgs} args - Select which aggregations you would like to apply and on what fields.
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
    aggregate<T extends OrganizationManagerAggregateArgs>(args: Subset<T, OrganizationManagerAggregateArgs>): Prisma.PrismaPromise<GetOrganizationManagerAggregateType<T>>

    /**
     * Group by OrganizationManager.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {OrganizationManagerGroupByArgs} args - Group by arguments.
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
      T extends OrganizationManagerGroupByArgs,
      HasSelectOrTake extends Or<
        Extends<'skip', Keys<T>>,
        Extends<'take', Keys<T>>
      >,
      OrderByArg extends True extends HasSelectOrTake
        ? { orderBy: OrganizationManagerGroupByArgs['orderBy'] }
        : { orderBy?: OrganizationManagerGroupByArgs['orderBy'] },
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
    >(args: SubsetIntersection<T, OrganizationManagerGroupByArgs, OrderByArg> & InputErrors): {} extends InputErrors ? GetOrganizationManagerGroupByPayload<T> : Prisma.PrismaPromise<InputErrors>
  /**
   * Fields of the OrganizationManager model
   */
  readonly fields: OrganizationManagerFieldRefs;
  }

  /**
   * The delegate class that acts as a "Promise-like" for OrganizationManager.
   * Why is this prefixed with `Prisma__`?
   * Because we want to prevent naming conflicts as mentioned in
   * https://github.com/prisma/prisma-client-js/issues/707
   */
  export interface Prisma__OrganizationManagerClient<T, Null = never, ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs, GlobalOmitOptions = {}> extends Prisma.PrismaPromise<T> {
    readonly [Symbol.toStringTag]: "PrismaPromise"
    user<T extends UserDefaultArgs<ExtArgs> = {}>(args?: Subset<T, UserDefaultArgs<ExtArgs>>): Prisma__UserClient<$Result.GetResult<Prisma.$UserPayload<ExtArgs>, T, "findUniqueOrThrow", GlobalOmitOptions> | Null, Null, ExtArgs, GlobalOmitOptions>
    organization<T extends OrganizationDefaultArgs<ExtArgs> = {}>(args?: Subset<T, OrganizationDefaultArgs<ExtArgs>>): Prisma__OrganizationClient<$Result.GetResult<Prisma.$OrganizationPayload<ExtArgs>, T, "findUniqueOrThrow", GlobalOmitOptions> | Null, Null, ExtArgs, GlobalOmitOptions>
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
   * Fields of the OrganizationManager model
   */
  interface OrganizationManagerFieldRefs {
    readonly userId: FieldRef<"OrganizationManager", 'String'>
    readonly organizationId: FieldRef<"OrganizationManager", 'String'>
    readonly role: FieldRef<"OrganizationManager", 'ManagerRole'>
  }
    

  // Custom InputTypes
  /**
   * OrganizationManager findUnique
   */
  export type OrganizationManagerFindUniqueArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the OrganizationManager
     */
    select?: OrganizationManagerSelect<ExtArgs> | null
    /**
     * Omit specific fields from the OrganizationManager
     */
    omit?: OrganizationManagerOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: OrganizationManagerInclude<ExtArgs> | null
    /**
     * Filter, which OrganizationManager to fetch.
     */
    where: OrganizationManagerWhereUniqueInput
  }

  /**
   * OrganizationManager findUniqueOrThrow
   */
  export type OrganizationManagerFindUniqueOrThrowArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the OrganizationManager
     */
    select?: OrganizationManagerSelect<ExtArgs> | null
    /**
     * Omit specific fields from the OrganizationManager
     */
    omit?: OrganizationManagerOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: OrganizationManagerInclude<ExtArgs> | null
    /**
     * Filter, which OrganizationManager to fetch.
     */
    where: OrganizationManagerWhereUniqueInput
  }

  /**
   * OrganizationManager findFirst
   */
  export type OrganizationManagerFindFirstArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the OrganizationManager
     */
    select?: OrganizationManagerSelect<ExtArgs> | null
    /**
     * Omit specific fields from the OrganizationManager
     */
    omit?: OrganizationManagerOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: OrganizationManagerInclude<ExtArgs> | null
    /**
     * Filter, which OrganizationManager to fetch.
     */
    where?: OrganizationManagerWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of OrganizationManagers to fetch.
     */
    orderBy?: OrganizationManagerOrderByWithRelationInput | OrganizationManagerOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for searching for OrganizationManagers.
     */
    cursor?: OrganizationManagerWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` OrganizationManagers from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` OrganizationManagers.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/distinct Distinct Docs}
     * 
     * Filter by unique combinations of OrganizationManagers.
     */
    distinct?: OrganizationManagerScalarFieldEnum | OrganizationManagerScalarFieldEnum[]
  }

  /**
   * OrganizationManager findFirstOrThrow
   */
  export type OrganizationManagerFindFirstOrThrowArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the OrganizationManager
     */
    select?: OrganizationManagerSelect<ExtArgs> | null
    /**
     * Omit specific fields from the OrganizationManager
     */
    omit?: OrganizationManagerOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: OrganizationManagerInclude<ExtArgs> | null
    /**
     * Filter, which OrganizationManager to fetch.
     */
    where?: OrganizationManagerWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of OrganizationManagers to fetch.
     */
    orderBy?: OrganizationManagerOrderByWithRelationInput | OrganizationManagerOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for searching for OrganizationManagers.
     */
    cursor?: OrganizationManagerWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` OrganizationManagers from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` OrganizationManagers.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/distinct Distinct Docs}
     * 
     * Filter by unique combinations of OrganizationManagers.
     */
    distinct?: OrganizationManagerScalarFieldEnum | OrganizationManagerScalarFieldEnum[]
  }

  /**
   * OrganizationManager findMany
   */
  export type OrganizationManagerFindManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the OrganizationManager
     */
    select?: OrganizationManagerSelect<ExtArgs> | null
    /**
     * Omit specific fields from the OrganizationManager
     */
    omit?: OrganizationManagerOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: OrganizationManagerInclude<ExtArgs> | null
    /**
     * Filter, which OrganizationManagers to fetch.
     */
    where?: OrganizationManagerWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of OrganizationManagers to fetch.
     */
    orderBy?: OrganizationManagerOrderByWithRelationInput | OrganizationManagerOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for listing OrganizationManagers.
     */
    cursor?: OrganizationManagerWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` OrganizationManagers from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` OrganizationManagers.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/distinct Distinct Docs}
     * 
     * Filter by unique combinations of OrganizationManagers.
     */
    distinct?: OrganizationManagerScalarFieldEnum | OrganizationManagerScalarFieldEnum[]
  }

  /**
   * OrganizationManager create
   */
  export type OrganizationManagerCreateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the OrganizationManager
     */
    select?: OrganizationManagerSelect<ExtArgs> | null
    /**
     * Omit specific fields from the OrganizationManager
     */
    omit?: OrganizationManagerOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: OrganizationManagerInclude<ExtArgs> | null
    /**
     * The data needed to create a OrganizationManager.
     */
    data: XOR<OrganizationManagerCreateInput, OrganizationManagerUncheckedCreateInput>
  }

  /**
   * OrganizationManager createMany
   */
  export type OrganizationManagerCreateManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * The data used to create many OrganizationManagers.
     */
    data: OrganizationManagerCreateManyInput | OrganizationManagerCreateManyInput[]
    skipDuplicates?: boolean
  }

  /**
   * OrganizationManager createManyAndReturn
   */
  export type OrganizationManagerCreateManyAndReturnArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the OrganizationManager
     */
    select?: OrganizationManagerSelectCreateManyAndReturn<ExtArgs> | null
    /**
     * Omit specific fields from the OrganizationManager
     */
    omit?: OrganizationManagerOmit<ExtArgs> | null
    /**
     * The data used to create many OrganizationManagers.
     */
    data: OrganizationManagerCreateManyInput | OrganizationManagerCreateManyInput[]
    skipDuplicates?: boolean
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: OrganizationManagerIncludeCreateManyAndReturn<ExtArgs> | null
  }

  /**
   * OrganizationManager update
   */
  export type OrganizationManagerUpdateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the OrganizationManager
     */
    select?: OrganizationManagerSelect<ExtArgs> | null
    /**
     * Omit specific fields from the OrganizationManager
     */
    omit?: OrganizationManagerOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: OrganizationManagerInclude<ExtArgs> | null
    /**
     * The data needed to update a OrganizationManager.
     */
    data: XOR<OrganizationManagerUpdateInput, OrganizationManagerUncheckedUpdateInput>
    /**
     * Choose, which OrganizationManager to update.
     */
    where: OrganizationManagerWhereUniqueInput
  }

  /**
   * OrganizationManager updateMany
   */
  export type OrganizationManagerUpdateManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * The data used to update OrganizationManagers.
     */
    data: XOR<OrganizationManagerUpdateManyMutationInput, OrganizationManagerUncheckedUpdateManyInput>
    /**
     * Filter which OrganizationManagers to update
     */
    where?: OrganizationManagerWhereInput
    /**
     * Limit how many OrganizationManagers to update.
     */
    limit?: number
  }

  /**
   * OrganizationManager updateManyAndReturn
   */
  export type OrganizationManagerUpdateManyAndReturnArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the OrganizationManager
     */
    select?: OrganizationManagerSelectUpdateManyAndReturn<ExtArgs> | null
    /**
     * Omit specific fields from the OrganizationManager
     */
    omit?: OrganizationManagerOmit<ExtArgs> | null
    /**
     * The data used to update OrganizationManagers.
     */
    data: XOR<OrganizationManagerUpdateManyMutationInput, OrganizationManagerUncheckedUpdateManyInput>
    /**
     * Filter which OrganizationManagers to update
     */
    where?: OrganizationManagerWhereInput
    /**
     * Limit how many OrganizationManagers to update.
     */
    limit?: number
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: OrganizationManagerIncludeUpdateManyAndReturn<ExtArgs> | null
  }

  /**
   * OrganizationManager upsert
   */
  export type OrganizationManagerUpsertArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the OrganizationManager
     */
    select?: OrganizationManagerSelect<ExtArgs> | null
    /**
     * Omit specific fields from the OrganizationManager
     */
    omit?: OrganizationManagerOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: OrganizationManagerInclude<ExtArgs> | null
    /**
     * The filter to search for the OrganizationManager to update in case it exists.
     */
    where: OrganizationManagerWhereUniqueInput
    /**
     * In case the OrganizationManager found by the `where` argument doesn't exist, create a new OrganizationManager with this data.
     */
    create: XOR<OrganizationManagerCreateInput, OrganizationManagerUncheckedCreateInput>
    /**
     * In case the OrganizationManager was found with the provided `where` argument, update it with this data.
     */
    update: XOR<OrganizationManagerUpdateInput, OrganizationManagerUncheckedUpdateInput>
  }

  /**
   * OrganizationManager delete
   */
  export type OrganizationManagerDeleteArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the OrganizationManager
     */
    select?: OrganizationManagerSelect<ExtArgs> | null
    /**
     * Omit specific fields from the OrganizationManager
     */
    omit?: OrganizationManagerOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: OrganizationManagerInclude<ExtArgs> | null
    /**
     * Filter which OrganizationManager to delete.
     */
    where: OrganizationManagerWhereUniqueInput
  }

  /**
   * OrganizationManager deleteMany
   */
  export type OrganizationManagerDeleteManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Filter which OrganizationManagers to delete
     */
    where?: OrganizationManagerWhereInput
    /**
     * Limit how many OrganizationManagers to delete.
     */
    limit?: number
  }

  /**
   * OrganizationManager without action
   */
  export type OrganizationManagerDefaultArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the OrganizationManager
     */
    select?: OrganizationManagerSelect<ExtArgs> | null
    /**
     * Omit specific fields from the OrganizationManager
     */
    omit?: OrganizationManagerOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: OrganizationManagerInclude<ExtArgs> | null
  }


  /**
   * Model UserPreferences
   */

  export type AggregateUserPreferences = {
    _count: UserPreferencesCountAggregateOutputType | null
    _min: UserPreferencesMinAggregateOutputType | null
    _max: UserPreferencesMaxAggregateOutputType | null
  }

  export type UserPreferencesMinAggregateOutputType = {
    userId: string | null
    language: string | null
    warnAboutReaders: boolean | null
    updatedAt: Date | null
  }

  export type UserPreferencesMaxAggregateOutputType = {
    userId: string | null
    language: string | null
    warnAboutReaders: boolean | null
    updatedAt: Date | null
  }

  export type UserPreferencesCountAggregateOutputType = {
    userId: number
    profileList: number
    print: number
    language: number
    warnAboutReaders: number
    updatedAt: number
    _all: number
  }


  export type UserPreferencesMinAggregateInputType = {
    userId?: true
    language?: true
    warnAboutReaders?: true
    updatedAt?: true
  }

  export type UserPreferencesMaxAggregateInputType = {
    userId?: true
    language?: true
    warnAboutReaders?: true
    updatedAt?: true
  }

  export type UserPreferencesCountAggregateInputType = {
    userId?: true
    profileList?: true
    print?: true
    language?: true
    warnAboutReaders?: true
    updatedAt?: true
    _all?: true
  }

  export type UserPreferencesAggregateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Filter which UserPreferences to aggregate.
     */
    where?: UserPreferencesWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of UserPreferences to fetch.
     */
    orderBy?: UserPreferencesOrderByWithRelationInput | UserPreferencesOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the start position
     */
    cursor?: UserPreferencesWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` UserPreferences from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` UserPreferences.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Count returned UserPreferences
    **/
    _count?: true | UserPreferencesCountAggregateInputType
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Select which fields to find the minimum value
    **/
    _min?: UserPreferencesMinAggregateInputType
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Select which fields to find the maximum value
    **/
    _max?: UserPreferencesMaxAggregateInputType
  }

  export type GetUserPreferencesAggregateType<T extends UserPreferencesAggregateArgs> = {
        [P in keyof T & keyof AggregateUserPreferences]: P extends '_count' | 'count'
      ? T[P] extends true
        ? number
        : GetScalarType<T[P], AggregateUserPreferences[P]>
      : GetScalarType<T[P], AggregateUserPreferences[P]>
  }




  export type UserPreferencesGroupByArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    where?: UserPreferencesWhereInput
    orderBy?: UserPreferencesOrderByWithAggregationInput | UserPreferencesOrderByWithAggregationInput[]
    by: UserPreferencesScalarFieldEnum[] | UserPreferencesScalarFieldEnum
    having?: UserPreferencesScalarWhereWithAggregatesInput
    take?: number
    skip?: number
    _count?: UserPreferencesCountAggregateInputType | true
    _min?: UserPreferencesMinAggregateInputType
    _max?: UserPreferencesMaxAggregateInputType
  }

  export type UserPreferencesGroupByOutputType = {
    userId: string
    profileList: JsonValue | null
    print: JsonValue | null
    language: string | null
    warnAboutReaders: boolean | null
    updatedAt: Date
    _count: UserPreferencesCountAggregateOutputType | null
    _min: UserPreferencesMinAggregateOutputType | null
    _max: UserPreferencesMaxAggregateOutputType | null
  }

  type GetUserPreferencesGroupByPayload<T extends UserPreferencesGroupByArgs> = Prisma.PrismaPromise<
    Array<
      PickEnumerable<UserPreferencesGroupByOutputType, T['by']> &
        {
          [P in ((keyof T) & (keyof UserPreferencesGroupByOutputType))]: P extends '_count'
            ? T[P] extends boolean
              ? number
              : GetScalarType<T[P], UserPreferencesGroupByOutputType[P]>
            : GetScalarType<T[P], UserPreferencesGroupByOutputType[P]>
        }
      >
    >


  export type UserPreferencesSelect<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetSelect<{
    userId?: boolean
    profileList?: boolean
    print?: boolean
    language?: boolean
    warnAboutReaders?: boolean
    updatedAt?: boolean
    user?: boolean | UserDefaultArgs<ExtArgs>
  }, ExtArgs["result"]["userPreferences"]>

  export type UserPreferencesSelectCreateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetSelect<{
    userId?: boolean
    profileList?: boolean
    print?: boolean
    language?: boolean
    warnAboutReaders?: boolean
    updatedAt?: boolean
    user?: boolean | UserDefaultArgs<ExtArgs>
  }, ExtArgs["result"]["userPreferences"]>

  export type UserPreferencesSelectUpdateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetSelect<{
    userId?: boolean
    profileList?: boolean
    print?: boolean
    language?: boolean
    warnAboutReaders?: boolean
    updatedAt?: boolean
    user?: boolean | UserDefaultArgs<ExtArgs>
  }, ExtArgs["result"]["userPreferences"]>

  export type UserPreferencesSelectScalar = {
    userId?: boolean
    profileList?: boolean
    print?: boolean
    language?: boolean
    warnAboutReaders?: boolean
    updatedAt?: boolean
  }

  export type UserPreferencesOmit<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetOmit<"userId" | "profileList" | "print" | "language" | "warnAboutReaders" | "updatedAt", ExtArgs["result"]["userPreferences"]>
  export type UserPreferencesInclude<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    user?: boolean | UserDefaultArgs<ExtArgs>
  }
  export type UserPreferencesIncludeCreateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    user?: boolean | UserDefaultArgs<ExtArgs>
  }
  export type UserPreferencesIncludeUpdateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    user?: boolean | UserDefaultArgs<ExtArgs>
  }

  export type $UserPreferencesPayload<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    name: "UserPreferences"
    objects: {
      user: Prisma.$UserPayload<ExtArgs>
    }
    scalars: $Extensions.GetPayloadResult<{
      userId: string
      /**
       * Sort and group of the profile list, see ProfileListPreferencesDto.
       */
      profileList: Prisma.JsonValue | null
      /**
       * Template and settings of the last print, see PrintPreferencesDto.
       */
      print: Prisma.JsonValue | null
      /**
       * Of the interface, one of RESUME_LANGUAGES. Empty until the user picks one: a guess is not stored.
       */
      language: string | null
      /**
       * Whether to ask before a change that readers of a shared resume see. Empty until the user chooses: then we ask.
       */
      warnAboutReaders: boolean | null
      updatedAt: Date
    }, ExtArgs["result"]["userPreferences"]>
    composites: {}
  }

  type UserPreferencesGetPayload<S extends boolean | null | undefined | UserPreferencesDefaultArgs> = $Result.GetResult<Prisma.$UserPreferencesPayload, S>

  type UserPreferencesCountArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> =
    Omit<UserPreferencesFindManyArgs, 'select' | 'include' | 'distinct' | 'omit'> & {
      select?: UserPreferencesCountAggregateInputType | true
    }

  export interface UserPreferencesDelegate<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs, GlobalOmitOptions = {}> {
    [K: symbol]: { types: Prisma.TypeMap<ExtArgs>['model']['UserPreferences'], meta: { name: 'UserPreferences' } }
    /**
     * Find zero or one UserPreferences that matches the filter.
     * @param {UserPreferencesFindUniqueArgs} args - Arguments to find a UserPreferences
     * @example
     * // Get one UserPreferences
     * const userPreferences = await prisma.userPreferences.findUnique({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findUnique<T extends UserPreferencesFindUniqueArgs>(args: SelectSubset<T, UserPreferencesFindUniqueArgs<ExtArgs>>): Prisma__UserPreferencesClient<$Result.GetResult<Prisma.$UserPreferencesPayload<ExtArgs>, T, "findUnique", GlobalOmitOptions> | null, null, ExtArgs, GlobalOmitOptions>

    /**
     * Find one UserPreferences that matches the filter or throw an error with `error.code='P2025'`
     * if no matches were found.
     * @param {UserPreferencesFindUniqueOrThrowArgs} args - Arguments to find a UserPreferences
     * @example
     * // Get one UserPreferences
     * const userPreferences = await prisma.userPreferences.findUniqueOrThrow({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findUniqueOrThrow<T extends UserPreferencesFindUniqueOrThrowArgs>(args: SelectSubset<T, UserPreferencesFindUniqueOrThrowArgs<ExtArgs>>): Prisma__UserPreferencesClient<$Result.GetResult<Prisma.$UserPreferencesPayload<ExtArgs>, T, "findUniqueOrThrow", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Find the first UserPreferences that matches the filter.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {UserPreferencesFindFirstArgs} args - Arguments to find a UserPreferences
     * @example
     * // Get one UserPreferences
     * const userPreferences = await prisma.userPreferences.findFirst({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findFirst<T extends UserPreferencesFindFirstArgs>(args?: SelectSubset<T, UserPreferencesFindFirstArgs<ExtArgs>>): Prisma__UserPreferencesClient<$Result.GetResult<Prisma.$UserPreferencesPayload<ExtArgs>, T, "findFirst", GlobalOmitOptions> | null, null, ExtArgs, GlobalOmitOptions>

    /**
     * Find the first UserPreferences that matches the filter or
     * throw `PrismaKnownClientError` with `P2025` code if no matches were found.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {UserPreferencesFindFirstOrThrowArgs} args - Arguments to find a UserPreferences
     * @example
     * // Get one UserPreferences
     * const userPreferences = await prisma.userPreferences.findFirstOrThrow({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findFirstOrThrow<T extends UserPreferencesFindFirstOrThrowArgs>(args?: SelectSubset<T, UserPreferencesFindFirstOrThrowArgs<ExtArgs>>): Prisma__UserPreferencesClient<$Result.GetResult<Prisma.$UserPreferencesPayload<ExtArgs>, T, "findFirstOrThrow", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Find zero or more UserPreferences that matches the filter.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {UserPreferencesFindManyArgs} args - Arguments to filter and select certain fields only.
     * @example
     * // Get all UserPreferences
     * const userPreferences = await prisma.userPreferences.findMany()
     * 
     * // Get first 10 UserPreferences
     * const userPreferences = await prisma.userPreferences.findMany({ take: 10 })
     * 
     * // Only select the `userId`
     * const userPreferencesWithUserIdOnly = await prisma.userPreferences.findMany({ select: { userId: true } })
     * 
     */
    findMany<T extends UserPreferencesFindManyArgs>(args?: SelectSubset<T, UserPreferencesFindManyArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$UserPreferencesPayload<ExtArgs>, T, "findMany", GlobalOmitOptions>>

    /**
     * Create a UserPreferences.
     * @param {UserPreferencesCreateArgs} args - Arguments to create a UserPreferences.
     * @example
     * // Create one UserPreferences
     * const UserPreferences = await prisma.userPreferences.create({
     *   data: {
     *     // ... data to create a UserPreferences
     *   }
     * })
     * 
     */
    create<T extends UserPreferencesCreateArgs>(args: SelectSubset<T, UserPreferencesCreateArgs<ExtArgs>>): Prisma__UserPreferencesClient<$Result.GetResult<Prisma.$UserPreferencesPayload<ExtArgs>, T, "create", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Create many UserPreferences.
     * @param {UserPreferencesCreateManyArgs} args - Arguments to create many UserPreferences.
     * @example
     * // Create many UserPreferences
     * const userPreferences = await prisma.userPreferences.createMany({
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     *     
     */
    createMany<T extends UserPreferencesCreateManyArgs>(args?: SelectSubset<T, UserPreferencesCreateManyArgs<ExtArgs>>): Prisma.PrismaPromise<BatchPayload>

    /**
     * Create many UserPreferences and returns the data saved in the database.
     * @param {UserPreferencesCreateManyAndReturnArgs} args - Arguments to create many UserPreferences.
     * @example
     * // Create many UserPreferences
     * const userPreferences = await prisma.userPreferences.createManyAndReturn({
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * 
     * // Create many UserPreferences and only return the `userId`
     * const userPreferencesWithUserIdOnly = await prisma.userPreferences.createManyAndReturn({
     *   select: { userId: true },
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * 
     */
    createManyAndReturn<T extends UserPreferencesCreateManyAndReturnArgs>(args?: SelectSubset<T, UserPreferencesCreateManyAndReturnArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$UserPreferencesPayload<ExtArgs>, T, "createManyAndReturn", GlobalOmitOptions>>

    /**
     * Delete a UserPreferences.
     * @param {UserPreferencesDeleteArgs} args - Arguments to delete one UserPreferences.
     * @example
     * // Delete one UserPreferences
     * const UserPreferences = await prisma.userPreferences.delete({
     *   where: {
     *     // ... filter to delete one UserPreferences
     *   }
     * })
     * 
     */
    delete<T extends UserPreferencesDeleteArgs>(args: SelectSubset<T, UserPreferencesDeleteArgs<ExtArgs>>): Prisma__UserPreferencesClient<$Result.GetResult<Prisma.$UserPreferencesPayload<ExtArgs>, T, "delete", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Update one UserPreferences.
     * @param {UserPreferencesUpdateArgs} args - Arguments to update one UserPreferences.
     * @example
     * // Update one UserPreferences
     * const userPreferences = await prisma.userPreferences.update({
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: {
     *     // ... provide data here
     *   }
     * })
     * 
     */
    update<T extends UserPreferencesUpdateArgs>(args: SelectSubset<T, UserPreferencesUpdateArgs<ExtArgs>>): Prisma__UserPreferencesClient<$Result.GetResult<Prisma.$UserPreferencesPayload<ExtArgs>, T, "update", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Delete zero or more UserPreferences.
     * @param {UserPreferencesDeleteManyArgs} args - Arguments to filter UserPreferences to delete.
     * @example
     * // Delete a few UserPreferences
     * const { count } = await prisma.userPreferences.deleteMany({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     * 
     */
    deleteMany<T extends UserPreferencesDeleteManyArgs>(args?: SelectSubset<T, UserPreferencesDeleteManyArgs<ExtArgs>>): Prisma.PrismaPromise<BatchPayload>

    /**
     * Update zero or more UserPreferences.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {UserPreferencesUpdateManyArgs} args - Arguments to update one or more rows.
     * @example
     * // Update many UserPreferences
     * const userPreferences = await prisma.userPreferences.updateMany({
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: {
     *     // ... provide data here
     *   }
     * })
     * 
     */
    updateMany<T extends UserPreferencesUpdateManyArgs>(args: SelectSubset<T, UserPreferencesUpdateManyArgs<ExtArgs>>): Prisma.PrismaPromise<BatchPayload>

    /**
     * Update zero or more UserPreferences and returns the data updated in the database.
     * @param {UserPreferencesUpdateManyAndReturnArgs} args - Arguments to update many UserPreferences.
     * @example
     * // Update many UserPreferences
     * const userPreferences = await prisma.userPreferences.updateManyAndReturn({
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * 
     * // Update zero or more UserPreferences and only return the `userId`
     * const userPreferencesWithUserIdOnly = await prisma.userPreferences.updateManyAndReturn({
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
    updateManyAndReturn<T extends UserPreferencesUpdateManyAndReturnArgs>(args: SelectSubset<T, UserPreferencesUpdateManyAndReturnArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$UserPreferencesPayload<ExtArgs>, T, "updateManyAndReturn", GlobalOmitOptions>>

    /**
     * Create or update one UserPreferences.
     * @param {UserPreferencesUpsertArgs} args - Arguments to update or create a UserPreferences.
     * @example
     * // Update or create a UserPreferences
     * const userPreferences = await prisma.userPreferences.upsert({
     *   create: {
     *     // ... data to create a UserPreferences
     *   },
     *   update: {
     *     // ... in case it already exists, update
     *   },
     *   where: {
     *     // ... the filter for the UserPreferences we want to update
     *   }
     * })
     */
    upsert<T extends UserPreferencesUpsertArgs>(args: SelectSubset<T, UserPreferencesUpsertArgs<ExtArgs>>): Prisma__UserPreferencesClient<$Result.GetResult<Prisma.$UserPreferencesPayload<ExtArgs>, T, "upsert", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>


    /**
     * Count the number of UserPreferences.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {UserPreferencesCountArgs} args - Arguments to filter UserPreferences to count.
     * @example
     * // Count the number of UserPreferences
     * const count = await prisma.userPreferences.count({
     *   where: {
     *     // ... the filter for the UserPreferences we want to count
     *   }
     * })
    **/
    count<T extends UserPreferencesCountArgs>(
      args?: Subset<T, UserPreferencesCountArgs>,
    ): Prisma.PrismaPromise<
      T extends $Utils.Record<'select', any>
        ? T['select'] extends true
          ? number
          : GetScalarType<T['select'], UserPreferencesCountAggregateOutputType>
        : number
    >

    /**
     * Allows you to perform aggregations operations on a UserPreferences.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {UserPreferencesAggregateArgs} args - Select which aggregations you would like to apply and on what fields.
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
    aggregate<T extends UserPreferencesAggregateArgs>(args: Subset<T, UserPreferencesAggregateArgs>): Prisma.PrismaPromise<GetUserPreferencesAggregateType<T>>

    /**
     * Group by UserPreferences.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {UserPreferencesGroupByArgs} args - Group by arguments.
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
      T extends UserPreferencesGroupByArgs,
      HasSelectOrTake extends Or<
        Extends<'skip', Keys<T>>,
        Extends<'take', Keys<T>>
      >,
      OrderByArg extends True extends HasSelectOrTake
        ? { orderBy: UserPreferencesGroupByArgs['orderBy'] }
        : { orderBy?: UserPreferencesGroupByArgs['orderBy'] },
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
    >(args: SubsetIntersection<T, UserPreferencesGroupByArgs, OrderByArg> & InputErrors): {} extends InputErrors ? GetUserPreferencesGroupByPayload<T> : Prisma.PrismaPromise<InputErrors>
  /**
   * Fields of the UserPreferences model
   */
  readonly fields: UserPreferencesFieldRefs;
  }

  /**
   * The delegate class that acts as a "Promise-like" for UserPreferences.
   * Why is this prefixed with `Prisma__`?
   * Because we want to prevent naming conflicts as mentioned in
   * https://github.com/prisma/prisma-client-js/issues/707
   */
  export interface Prisma__UserPreferencesClient<T, Null = never, ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs, GlobalOmitOptions = {}> extends Prisma.PrismaPromise<T> {
    readonly [Symbol.toStringTag]: "PrismaPromise"
    user<T extends UserDefaultArgs<ExtArgs> = {}>(args?: Subset<T, UserDefaultArgs<ExtArgs>>): Prisma__UserClient<$Result.GetResult<Prisma.$UserPayload<ExtArgs>, T, "findUniqueOrThrow", GlobalOmitOptions> | Null, Null, ExtArgs, GlobalOmitOptions>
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
   * Fields of the UserPreferences model
   */
  interface UserPreferencesFieldRefs {
    readonly userId: FieldRef<"UserPreferences", 'String'>
    readonly profileList: FieldRef<"UserPreferences", 'Json'>
    readonly print: FieldRef<"UserPreferences", 'Json'>
    readonly language: FieldRef<"UserPreferences", 'String'>
    readonly warnAboutReaders: FieldRef<"UserPreferences", 'Boolean'>
    readonly updatedAt: FieldRef<"UserPreferences", 'DateTime'>
  }
    

  // Custom InputTypes
  /**
   * UserPreferences findUnique
   */
  export type UserPreferencesFindUniqueArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the UserPreferences
     */
    select?: UserPreferencesSelect<ExtArgs> | null
    /**
     * Omit specific fields from the UserPreferences
     */
    omit?: UserPreferencesOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: UserPreferencesInclude<ExtArgs> | null
    /**
     * Filter, which UserPreferences to fetch.
     */
    where: UserPreferencesWhereUniqueInput
  }

  /**
   * UserPreferences findUniqueOrThrow
   */
  export type UserPreferencesFindUniqueOrThrowArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the UserPreferences
     */
    select?: UserPreferencesSelect<ExtArgs> | null
    /**
     * Omit specific fields from the UserPreferences
     */
    omit?: UserPreferencesOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: UserPreferencesInclude<ExtArgs> | null
    /**
     * Filter, which UserPreferences to fetch.
     */
    where: UserPreferencesWhereUniqueInput
  }

  /**
   * UserPreferences findFirst
   */
  export type UserPreferencesFindFirstArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the UserPreferences
     */
    select?: UserPreferencesSelect<ExtArgs> | null
    /**
     * Omit specific fields from the UserPreferences
     */
    omit?: UserPreferencesOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: UserPreferencesInclude<ExtArgs> | null
    /**
     * Filter, which UserPreferences to fetch.
     */
    where?: UserPreferencesWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of UserPreferences to fetch.
     */
    orderBy?: UserPreferencesOrderByWithRelationInput | UserPreferencesOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for searching for UserPreferences.
     */
    cursor?: UserPreferencesWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` UserPreferences from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` UserPreferences.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/distinct Distinct Docs}
     * 
     * Filter by unique combinations of UserPreferences.
     */
    distinct?: UserPreferencesScalarFieldEnum | UserPreferencesScalarFieldEnum[]
  }

  /**
   * UserPreferences findFirstOrThrow
   */
  export type UserPreferencesFindFirstOrThrowArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the UserPreferences
     */
    select?: UserPreferencesSelect<ExtArgs> | null
    /**
     * Omit specific fields from the UserPreferences
     */
    omit?: UserPreferencesOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: UserPreferencesInclude<ExtArgs> | null
    /**
     * Filter, which UserPreferences to fetch.
     */
    where?: UserPreferencesWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of UserPreferences to fetch.
     */
    orderBy?: UserPreferencesOrderByWithRelationInput | UserPreferencesOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for searching for UserPreferences.
     */
    cursor?: UserPreferencesWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` UserPreferences from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` UserPreferences.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/distinct Distinct Docs}
     * 
     * Filter by unique combinations of UserPreferences.
     */
    distinct?: UserPreferencesScalarFieldEnum | UserPreferencesScalarFieldEnum[]
  }

  /**
   * UserPreferences findMany
   */
  export type UserPreferencesFindManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the UserPreferences
     */
    select?: UserPreferencesSelect<ExtArgs> | null
    /**
     * Omit specific fields from the UserPreferences
     */
    omit?: UserPreferencesOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: UserPreferencesInclude<ExtArgs> | null
    /**
     * Filter, which UserPreferences to fetch.
     */
    where?: UserPreferencesWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of UserPreferences to fetch.
     */
    orderBy?: UserPreferencesOrderByWithRelationInput | UserPreferencesOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for listing UserPreferences.
     */
    cursor?: UserPreferencesWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` UserPreferences from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` UserPreferences.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/distinct Distinct Docs}
     * 
     * Filter by unique combinations of UserPreferences.
     */
    distinct?: UserPreferencesScalarFieldEnum | UserPreferencesScalarFieldEnum[]
  }

  /**
   * UserPreferences create
   */
  export type UserPreferencesCreateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the UserPreferences
     */
    select?: UserPreferencesSelect<ExtArgs> | null
    /**
     * Omit specific fields from the UserPreferences
     */
    omit?: UserPreferencesOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: UserPreferencesInclude<ExtArgs> | null
    /**
     * The data needed to create a UserPreferences.
     */
    data: XOR<UserPreferencesCreateInput, UserPreferencesUncheckedCreateInput>
  }

  /**
   * UserPreferences createMany
   */
  export type UserPreferencesCreateManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * The data used to create many UserPreferences.
     */
    data: UserPreferencesCreateManyInput | UserPreferencesCreateManyInput[]
    skipDuplicates?: boolean
  }

  /**
   * UserPreferences createManyAndReturn
   */
  export type UserPreferencesCreateManyAndReturnArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the UserPreferences
     */
    select?: UserPreferencesSelectCreateManyAndReturn<ExtArgs> | null
    /**
     * Omit specific fields from the UserPreferences
     */
    omit?: UserPreferencesOmit<ExtArgs> | null
    /**
     * The data used to create many UserPreferences.
     */
    data: UserPreferencesCreateManyInput | UserPreferencesCreateManyInput[]
    skipDuplicates?: boolean
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: UserPreferencesIncludeCreateManyAndReturn<ExtArgs> | null
  }

  /**
   * UserPreferences update
   */
  export type UserPreferencesUpdateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the UserPreferences
     */
    select?: UserPreferencesSelect<ExtArgs> | null
    /**
     * Omit specific fields from the UserPreferences
     */
    omit?: UserPreferencesOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: UserPreferencesInclude<ExtArgs> | null
    /**
     * The data needed to update a UserPreferences.
     */
    data: XOR<UserPreferencesUpdateInput, UserPreferencesUncheckedUpdateInput>
    /**
     * Choose, which UserPreferences to update.
     */
    where: UserPreferencesWhereUniqueInput
  }

  /**
   * UserPreferences updateMany
   */
  export type UserPreferencesUpdateManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * The data used to update UserPreferences.
     */
    data: XOR<UserPreferencesUpdateManyMutationInput, UserPreferencesUncheckedUpdateManyInput>
    /**
     * Filter which UserPreferences to update
     */
    where?: UserPreferencesWhereInput
    /**
     * Limit how many UserPreferences to update.
     */
    limit?: number
  }

  /**
   * UserPreferences updateManyAndReturn
   */
  export type UserPreferencesUpdateManyAndReturnArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the UserPreferences
     */
    select?: UserPreferencesSelectUpdateManyAndReturn<ExtArgs> | null
    /**
     * Omit specific fields from the UserPreferences
     */
    omit?: UserPreferencesOmit<ExtArgs> | null
    /**
     * The data used to update UserPreferences.
     */
    data: XOR<UserPreferencesUpdateManyMutationInput, UserPreferencesUncheckedUpdateManyInput>
    /**
     * Filter which UserPreferences to update
     */
    where?: UserPreferencesWhereInput
    /**
     * Limit how many UserPreferences to update.
     */
    limit?: number
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: UserPreferencesIncludeUpdateManyAndReturn<ExtArgs> | null
  }

  /**
   * UserPreferences upsert
   */
  export type UserPreferencesUpsertArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the UserPreferences
     */
    select?: UserPreferencesSelect<ExtArgs> | null
    /**
     * Omit specific fields from the UserPreferences
     */
    omit?: UserPreferencesOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: UserPreferencesInclude<ExtArgs> | null
    /**
     * The filter to search for the UserPreferences to update in case it exists.
     */
    where: UserPreferencesWhereUniqueInput
    /**
     * In case the UserPreferences found by the `where` argument doesn't exist, create a new UserPreferences with this data.
     */
    create: XOR<UserPreferencesCreateInput, UserPreferencesUncheckedCreateInput>
    /**
     * In case the UserPreferences was found with the provided `where` argument, update it with this data.
     */
    update: XOR<UserPreferencesUpdateInput, UserPreferencesUncheckedUpdateInput>
  }

  /**
   * UserPreferences delete
   */
  export type UserPreferencesDeleteArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the UserPreferences
     */
    select?: UserPreferencesSelect<ExtArgs> | null
    /**
     * Omit specific fields from the UserPreferences
     */
    omit?: UserPreferencesOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: UserPreferencesInclude<ExtArgs> | null
    /**
     * Filter which UserPreferences to delete.
     */
    where: UserPreferencesWhereUniqueInput
  }

  /**
   * UserPreferences deleteMany
   */
  export type UserPreferencesDeleteManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Filter which UserPreferences to delete
     */
    where?: UserPreferencesWhereInput
    /**
     * Limit how many UserPreferences to delete.
     */
    limit?: number
  }

  /**
   * UserPreferences without action
   */
  export type UserPreferencesDefaultArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the UserPreferences
     */
    select?: UserPreferencesSelect<ExtArgs> | null
    /**
     * Omit specific fields from the UserPreferences
     */
    omit?: UserPreferencesOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: UserPreferencesInclude<ExtArgs> | null
  }


  /**
   * Model UsageCounter
   */

  export type AggregateUsageCounter = {
    _count: UsageCounterCountAggregateOutputType | null
    _avg: UsageCounterAvgAggregateOutputType | null
    _sum: UsageCounterSumAggregateOutputType | null
    _min: UsageCounterMinAggregateOutputType | null
    _max: UsageCounterMaxAggregateOutputType | null
  }

  export type UsageCounterAvgAggregateOutputType = {
    days: number | null
    value: number | null
  }

  export type UsageCounterSumAggregateOutputType = {
    days: number | null
    value: number | null
  }

  export type UsageCounterMinAggregateOutputType = {
    userId: string | null
    metric: string | null
    periodStart: Date | null
    days: number | null
    value: number | null
  }

  export type UsageCounterMaxAggregateOutputType = {
    userId: string | null
    metric: string | null
    periodStart: Date | null
    days: number | null
    value: number | null
  }

  export type UsageCounterCountAggregateOutputType = {
    userId: number
    metric: number
    periodStart: number
    days: number
    value: number
    _all: number
  }


  export type UsageCounterAvgAggregateInputType = {
    days?: true
    value?: true
  }

  export type UsageCounterSumAggregateInputType = {
    days?: true
    value?: true
  }

  export type UsageCounterMinAggregateInputType = {
    userId?: true
    metric?: true
    periodStart?: true
    days?: true
    value?: true
  }

  export type UsageCounterMaxAggregateInputType = {
    userId?: true
    metric?: true
    periodStart?: true
    days?: true
    value?: true
  }

  export type UsageCounterCountAggregateInputType = {
    userId?: true
    metric?: true
    periodStart?: true
    days?: true
    value?: true
    _all?: true
  }

  export type UsageCounterAggregateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Filter which UsageCounter to aggregate.
     */
    where?: UsageCounterWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of UsageCounters to fetch.
     */
    orderBy?: UsageCounterOrderByWithRelationInput | UsageCounterOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the start position
     */
    cursor?: UsageCounterWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` UsageCounters from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` UsageCounters.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Count returned UsageCounters
    **/
    _count?: true | UsageCounterCountAggregateInputType
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Select which fields to average
    **/
    _avg?: UsageCounterAvgAggregateInputType
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Select which fields to sum
    **/
    _sum?: UsageCounterSumAggregateInputType
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Select which fields to find the minimum value
    **/
    _min?: UsageCounterMinAggregateInputType
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Select which fields to find the maximum value
    **/
    _max?: UsageCounterMaxAggregateInputType
  }

  export type GetUsageCounterAggregateType<T extends UsageCounterAggregateArgs> = {
        [P in keyof T & keyof AggregateUsageCounter]: P extends '_count' | 'count'
      ? T[P] extends true
        ? number
        : GetScalarType<T[P], AggregateUsageCounter[P]>
      : GetScalarType<T[P], AggregateUsageCounter[P]>
  }




  export type UsageCounterGroupByArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    where?: UsageCounterWhereInput
    orderBy?: UsageCounterOrderByWithAggregationInput | UsageCounterOrderByWithAggregationInput[]
    by: UsageCounterScalarFieldEnum[] | UsageCounterScalarFieldEnum
    having?: UsageCounterScalarWhereWithAggregatesInput
    take?: number
    skip?: number
    _count?: UsageCounterCountAggregateInputType | true
    _avg?: UsageCounterAvgAggregateInputType
    _sum?: UsageCounterSumAggregateInputType
    _min?: UsageCounterMinAggregateInputType
    _max?: UsageCounterMaxAggregateInputType
  }

  export type UsageCounterGroupByOutputType = {
    userId: string
    metric: string
    periodStart: Date
    days: number | null
    value: number
    _count: UsageCounterCountAggregateOutputType | null
    _avg: UsageCounterAvgAggregateOutputType | null
    _sum: UsageCounterSumAggregateOutputType | null
    _min: UsageCounterMinAggregateOutputType | null
    _max: UsageCounterMaxAggregateOutputType | null
  }

  type GetUsageCounterGroupByPayload<T extends UsageCounterGroupByArgs> = Prisma.PrismaPromise<
    Array<
      PickEnumerable<UsageCounterGroupByOutputType, T['by']> &
        {
          [P in ((keyof T) & (keyof UsageCounterGroupByOutputType))]: P extends '_count'
            ? T[P] extends boolean
              ? number
              : GetScalarType<T[P], UsageCounterGroupByOutputType[P]>
            : GetScalarType<T[P], UsageCounterGroupByOutputType[P]>
        }
      >
    >


  export type UsageCounterSelect<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetSelect<{
    userId?: boolean
    metric?: boolean
    periodStart?: boolean
    days?: boolean
    value?: boolean
  }, ExtArgs["result"]["usageCounter"]>

  export type UsageCounterSelectCreateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetSelect<{
    userId?: boolean
    metric?: boolean
    periodStart?: boolean
    days?: boolean
    value?: boolean
  }, ExtArgs["result"]["usageCounter"]>

  export type UsageCounterSelectUpdateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetSelect<{
    userId?: boolean
    metric?: boolean
    periodStart?: boolean
    days?: boolean
    value?: boolean
  }, ExtArgs["result"]["usageCounter"]>

  export type UsageCounterSelectScalar = {
    userId?: boolean
    metric?: boolean
    periodStart?: boolean
    days?: boolean
    value?: boolean
  }

  export type UsageCounterOmit<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetOmit<"userId" | "metric" | "periodStart" | "days" | "value", ExtArgs["result"]["usageCounter"]>

  export type $UsageCounterPayload<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    name: "UsageCounter"
    objects: {}
    scalars: $Extensions.GetPayloadResult<{
      /**
       * The `limitsId` of the access token: the id of the first account of the
       * email, which may never have stored anything here, hence no relation.
       */
      userId: string
      metric: string
      /**
       * The first use of the period.
       */
      periodStart: Date
      /**
       * Length of the period. A plan with another length does not go on with it,
       * or a day's use would count for a month. Empty in rows of the previous
       * release.
       */
      days: number | null
      value: number
    }, ExtArgs["result"]["usageCounter"]>
    composites: {}
  }

  type UsageCounterGetPayload<S extends boolean | null | undefined | UsageCounterDefaultArgs> = $Result.GetResult<Prisma.$UsageCounterPayload, S>

  type UsageCounterCountArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> =
    Omit<UsageCounterFindManyArgs, 'select' | 'include' | 'distinct' | 'omit'> & {
      select?: UsageCounterCountAggregateInputType | true
    }

  export interface UsageCounterDelegate<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs, GlobalOmitOptions = {}> {
    [K: symbol]: { types: Prisma.TypeMap<ExtArgs>['model']['UsageCounter'], meta: { name: 'UsageCounter' } }
    /**
     * Find zero or one UsageCounter that matches the filter.
     * @param {UsageCounterFindUniqueArgs} args - Arguments to find a UsageCounter
     * @example
     * // Get one UsageCounter
     * const usageCounter = await prisma.usageCounter.findUnique({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findUnique<T extends UsageCounterFindUniqueArgs>(args: SelectSubset<T, UsageCounterFindUniqueArgs<ExtArgs>>): Prisma__UsageCounterClient<$Result.GetResult<Prisma.$UsageCounterPayload<ExtArgs>, T, "findUnique", GlobalOmitOptions> | null, null, ExtArgs, GlobalOmitOptions>

    /**
     * Find one UsageCounter that matches the filter or throw an error with `error.code='P2025'`
     * if no matches were found.
     * @param {UsageCounterFindUniqueOrThrowArgs} args - Arguments to find a UsageCounter
     * @example
     * // Get one UsageCounter
     * const usageCounter = await prisma.usageCounter.findUniqueOrThrow({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findUniqueOrThrow<T extends UsageCounterFindUniqueOrThrowArgs>(args: SelectSubset<T, UsageCounterFindUniqueOrThrowArgs<ExtArgs>>): Prisma__UsageCounterClient<$Result.GetResult<Prisma.$UsageCounterPayload<ExtArgs>, T, "findUniqueOrThrow", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Find the first UsageCounter that matches the filter.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {UsageCounterFindFirstArgs} args - Arguments to find a UsageCounter
     * @example
     * // Get one UsageCounter
     * const usageCounter = await prisma.usageCounter.findFirst({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findFirst<T extends UsageCounterFindFirstArgs>(args?: SelectSubset<T, UsageCounterFindFirstArgs<ExtArgs>>): Prisma__UsageCounterClient<$Result.GetResult<Prisma.$UsageCounterPayload<ExtArgs>, T, "findFirst", GlobalOmitOptions> | null, null, ExtArgs, GlobalOmitOptions>

    /**
     * Find the first UsageCounter that matches the filter or
     * throw `PrismaKnownClientError` with `P2025` code if no matches were found.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {UsageCounterFindFirstOrThrowArgs} args - Arguments to find a UsageCounter
     * @example
     * // Get one UsageCounter
     * const usageCounter = await prisma.usageCounter.findFirstOrThrow({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findFirstOrThrow<T extends UsageCounterFindFirstOrThrowArgs>(args?: SelectSubset<T, UsageCounterFindFirstOrThrowArgs<ExtArgs>>): Prisma__UsageCounterClient<$Result.GetResult<Prisma.$UsageCounterPayload<ExtArgs>, T, "findFirstOrThrow", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Find zero or more UsageCounters that matches the filter.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {UsageCounterFindManyArgs} args - Arguments to filter and select certain fields only.
     * @example
     * // Get all UsageCounters
     * const usageCounters = await prisma.usageCounter.findMany()
     * 
     * // Get first 10 UsageCounters
     * const usageCounters = await prisma.usageCounter.findMany({ take: 10 })
     * 
     * // Only select the `userId`
     * const usageCounterWithUserIdOnly = await prisma.usageCounter.findMany({ select: { userId: true } })
     * 
     */
    findMany<T extends UsageCounterFindManyArgs>(args?: SelectSubset<T, UsageCounterFindManyArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$UsageCounterPayload<ExtArgs>, T, "findMany", GlobalOmitOptions>>

    /**
     * Create a UsageCounter.
     * @param {UsageCounterCreateArgs} args - Arguments to create a UsageCounter.
     * @example
     * // Create one UsageCounter
     * const UsageCounter = await prisma.usageCounter.create({
     *   data: {
     *     // ... data to create a UsageCounter
     *   }
     * })
     * 
     */
    create<T extends UsageCounterCreateArgs>(args: SelectSubset<T, UsageCounterCreateArgs<ExtArgs>>): Prisma__UsageCounterClient<$Result.GetResult<Prisma.$UsageCounterPayload<ExtArgs>, T, "create", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Create many UsageCounters.
     * @param {UsageCounterCreateManyArgs} args - Arguments to create many UsageCounters.
     * @example
     * // Create many UsageCounters
     * const usageCounter = await prisma.usageCounter.createMany({
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     *     
     */
    createMany<T extends UsageCounterCreateManyArgs>(args?: SelectSubset<T, UsageCounterCreateManyArgs<ExtArgs>>): Prisma.PrismaPromise<BatchPayload>

    /**
     * Create many UsageCounters and returns the data saved in the database.
     * @param {UsageCounterCreateManyAndReturnArgs} args - Arguments to create many UsageCounters.
     * @example
     * // Create many UsageCounters
     * const usageCounter = await prisma.usageCounter.createManyAndReturn({
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * 
     * // Create many UsageCounters and only return the `userId`
     * const usageCounterWithUserIdOnly = await prisma.usageCounter.createManyAndReturn({
     *   select: { userId: true },
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * 
     */
    createManyAndReturn<T extends UsageCounterCreateManyAndReturnArgs>(args?: SelectSubset<T, UsageCounterCreateManyAndReturnArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$UsageCounterPayload<ExtArgs>, T, "createManyAndReturn", GlobalOmitOptions>>

    /**
     * Delete a UsageCounter.
     * @param {UsageCounterDeleteArgs} args - Arguments to delete one UsageCounter.
     * @example
     * // Delete one UsageCounter
     * const UsageCounter = await prisma.usageCounter.delete({
     *   where: {
     *     // ... filter to delete one UsageCounter
     *   }
     * })
     * 
     */
    delete<T extends UsageCounterDeleteArgs>(args: SelectSubset<T, UsageCounterDeleteArgs<ExtArgs>>): Prisma__UsageCounterClient<$Result.GetResult<Prisma.$UsageCounterPayload<ExtArgs>, T, "delete", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Update one UsageCounter.
     * @param {UsageCounterUpdateArgs} args - Arguments to update one UsageCounter.
     * @example
     * // Update one UsageCounter
     * const usageCounter = await prisma.usageCounter.update({
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: {
     *     // ... provide data here
     *   }
     * })
     * 
     */
    update<T extends UsageCounterUpdateArgs>(args: SelectSubset<T, UsageCounterUpdateArgs<ExtArgs>>): Prisma__UsageCounterClient<$Result.GetResult<Prisma.$UsageCounterPayload<ExtArgs>, T, "update", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Delete zero or more UsageCounters.
     * @param {UsageCounterDeleteManyArgs} args - Arguments to filter UsageCounters to delete.
     * @example
     * // Delete a few UsageCounters
     * const { count } = await prisma.usageCounter.deleteMany({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     * 
     */
    deleteMany<T extends UsageCounterDeleteManyArgs>(args?: SelectSubset<T, UsageCounterDeleteManyArgs<ExtArgs>>): Prisma.PrismaPromise<BatchPayload>

    /**
     * Update zero or more UsageCounters.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {UsageCounterUpdateManyArgs} args - Arguments to update one or more rows.
     * @example
     * // Update many UsageCounters
     * const usageCounter = await prisma.usageCounter.updateMany({
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: {
     *     // ... provide data here
     *   }
     * })
     * 
     */
    updateMany<T extends UsageCounterUpdateManyArgs>(args: SelectSubset<T, UsageCounterUpdateManyArgs<ExtArgs>>): Prisma.PrismaPromise<BatchPayload>

    /**
     * Update zero or more UsageCounters and returns the data updated in the database.
     * @param {UsageCounterUpdateManyAndReturnArgs} args - Arguments to update many UsageCounters.
     * @example
     * // Update many UsageCounters
     * const usageCounter = await prisma.usageCounter.updateManyAndReturn({
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * 
     * // Update zero or more UsageCounters and only return the `userId`
     * const usageCounterWithUserIdOnly = await prisma.usageCounter.updateManyAndReturn({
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
    updateManyAndReturn<T extends UsageCounterUpdateManyAndReturnArgs>(args: SelectSubset<T, UsageCounterUpdateManyAndReturnArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$UsageCounterPayload<ExtArgs>, T, "updateManyAndReturn", GlobalOmitOptions>>

    /**
     * Create or update one UsageCounter.
     * @param {UsageCounterUpsertArgs} args - Arguments to update or create a UsageCounter.
     * @example
     * // Update or create a UsageCounter
     * const usageCounter = await prisma.usageCounter.upsert({
     *   create: {
     *     // ... data to create a UsageCounter
     *   },
     *   update: {
     *     // ... in case it already exists, update
     *   },
     *   where: {
     *     // ... the filter for the UsageCounter we want to update
     *   }
     * })
     */
    upsert<T extends UsageCounterUpsertArgs>(args: SelectSubset<T, UsageCounterUpsertArgs<ExtArgs>>): Prisma__UsageCounterClient<$Result.GetResult<Prisma.$UsageCounterPayload<ExtArgs>, T, "upsert", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>


    /**
     * Count the number of UsageCounters.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {UsageCounterCountArgs} args - Arguments to filter UsageCounters to count.
     * @example
     * // Count the number of UsageCounters
     * const count = await prisma.usageCounter.count({
     *   where: {
     *     // ... the filter for the UsageCounters we want to count
     *   }
     * })
    **/
    count<T extends UsageCounterCountArgs>(
      args?: Subset<T, UsageCounterCountArgs>,
    ): Prisma.PrismaPromise<
      T extends $Utils.Record<'select', any>
        ? T['select'] extends true
          ? number
          : GetScalarType<T['select'], UsageCounterCountAggregateOutputType>
        : number
    >

    /**
     * Allows you to perform aggregations operations on a UsageCounter.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {UsageCounterAggregateArgs} args - Select which aggregations you would like to apply and on what fields.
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
    aggregate<T extends UsageCounterAggregateArgs>(args: Subset<T, UsageCounterAggregateArgs>): Prisma.PrismaPromise<GetUsageCounterAggregateType<T>>

    /**
     * Group by UsageCounter.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {UsageCounterGroupByArgs} args - Group by arguments.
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
      T extends UsageCounterGroupByArgs,
      HasSelectOrTake extends Or<
        Extends<'skip', Keys<T>>,
        Extends<'take', Keys<T>>
      >,
      OrderByArg extends True extends HasSelectOrTake
        ? { orderBy: UsageCounterGroupByArgs['orderBy'] }
        : { orderBy?: UsageCounterGroupByArgs['orderBy'] },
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
    >(args: SubsetIntersection<T, UsageCounterGroupByArgs, OrderByArg> & InputErrors): {} extends InputErrors ? GetUsageCounterGroupByPayload<T> : Prisma.PrismaPromise<InputErrors>
  /**
   * Fields of the UsageCounter model
   */
  readonly fields: UsageCounterFieldRefs;
  }

  /**
   * The delegate class that acts as a "Promise-like" for UsageCounter.
   * Why is this prefixed with `Prisma__`?
   * Because we want to prevent naming conflicts as mentioned in
   * https://github.com/prisma/prisma-client-js/issues/707
   */
  export interface Prisma__UsageCounterClient<T, Null = never, ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs, GlobalOmitOptions = {}> extends Prisma.PrismaPromise<T> {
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
   * Fields of the UsageCounter model
   */
  interface UsageCounterFieldRefs {
    readonly userId: FieldRef<"UsageCounter", 'String'>
    readonly metric: FieldRef<"UsageCounter", 'String'>
    readonly periodStart: FieldRef<"UsageCounter", 'DateTime'>
    readonly days: FieldRef<"UsageCounter", 'Int'>
    readonly value: FieldRef<"UsageCounter", 'Int'>
  }
    

  // Custom InputTypes
  /**
   * UsageCounter findUnique
   */
  export type UsageCounterFindUniqueArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the UsageCounter
     */
    select?: UsageCounterSelect<ExtArgs> | null
    /**
     * Omit specific fields from the UsageCounter
     */
    omit?: UsageCounterOmit<ExtArgs> | null
    /**
     * Filter, which UsageCounter to fetch.
     */
    where: UsageCounterWhereUniqueInput
  }

  /**
   * UsageCounter findUniqueOrThrow
   */
  export type UsageCounterFindUniqueOrThrowArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the UsageCounter
     */
    select?: UsageCounterSelect<ExtArgs> | null
    /**
     * Omit specific fields from the UsageCounter
     */
    omit?: UsageCounterOmit<ExtArgs> | null
    /**
     * Filter, which UsageCounter to fetch.
     */
    where: UsageCounterWhereUniqueInput
  }

  /**
   * UsageCounter findFirst
   */
  export type UsageCounterFindFirstArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the UsageCounter
     */
    select?: UsageCounterSelect<ExtArgs> | null
    /**
     * Omit specific fields from the UsageCounter
     */
    omit?: UsageCounterOmit<ExtArgs> | null
    /**
     * Filter, which UsageCounter to fetch.
     */
    where?: UsageCounterWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of UsageCounters to fetch.
     */
    orderBy?: UsageCounterOrderByWithRelationInput | UsageCounterOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for searching for UsageCounters.
     */
    cursor?: UsageCounterWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` UsageCounters from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` UsageCounters.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/distinct Distinct Docs}
     * 
     * Filter by unique combinations of UsageCounters.
     */
    distinct?: UsageCounterScalarFieldEnum | UsageCounterScalarFieldEnum[]
  }

  /**
   * UsageCounter findFirstOrThrow
   */
  export type UsageCounterFindFirstOrThrowArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the UsageCounter
     */
    select?: UsageCounterSelect<ExtArgs> | null
    /**
     * Omit specific fields from the UsageCounter
     */
    omit?: UsageCounterOmit<ExtArgs> | null
    /**
     * Filter, which UsageCounter to fetch.
     */
    where?: UsageCounterWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of UsageCounters to fetch.
     */
    orderBy?: UsageCounterOrderByWithRelationInput | UsageCounterOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for searching for UsageCounters.
     */
    cursor?: UsageCounterWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` UsageCounters from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` UsageCounters.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/distinct Distinct Docs}
     * 
     * Filter by unique combinations of UsageCounters.
     */
    distinct?: UsageCounterScalarFieldEnum | UsageCounterScalarFieldEnum[]
  }

  /**
   * UsageCounter findMany
   */
  export type UsageCounterFindManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the UsageCounter
     */
    select?: UsageCounterSelect<ExtArgs> | null
    /**
     * Omit specific fields from the UsageCounter
     */
    omit?: UsageCounterOmit<ExtArgs> | null
    /**
     * Filter, which UsageCounters to fetch.
     */
    where?: UsageCounterWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of UsageCounters to fetch.
     */
    orderBy?: UsageCounterOrderByWithRelationInput | UsageCounterOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for listing UsageCounters.
     */
    cursor?: UsageCounterWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` UsageCounters from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` UsageCounters.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/distinct Distinct Docs}
     * 
     * Filter by unique combinations of UsageCounters.
     */
    distinct?: UsageCounterScalarFieldEnum | UsageCounterScalarFieldEnum[]
  }

  /**
   * UsageCounter create
   */
  export type UsageCounterCreateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the UsageCounter
     */
    select?: UsageCounterSelect<ExtArgs> | null
    /**
     * Omit specific fields from the UsageCounter
     */
    omit?: UsageCounterOmit<ExtArgs> | null
    /**
     * The data needed to create a UsageCounter.
     */
    data: XOR<UsageCounterCreateInput, UsageCounterUncheckedCreateInput>
  }

  /**
   * UsageCounter createMany
   */
  export type UsageCounterCreateManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * The data used to create many UsageCounters.
     */
    data: UsageCounterCreateManyInput | UsageCounterCreateManyInput[]
    skipDuplicates?: boolean
  }

  /**
   * UsageCounter createManyAndReturn
   */
  export type UsageCounterCreateManyAndReturnArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the UsageCounter
     */
    select?: UsageCounterSelectCreateManyAndReturn<ExtArgs> | null
    /**
     * Omit specific fields from the UsageCounter
     */
    omit?: UsageCounterOmit<ExtArgs> | null
    /**
     * The data used to create many UsageCounters.
     */
    data: UsageCounterCreateManyInput | UsageCounterCreateManyInput[]
    skipDuplicates?: boolean
  }

  /**
   * UsageCounter update
   */
  export type UsageCounterUpdateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the UsageCounter
     */
    select?: UsageCounterSelect<ExtArgs> | null
    /**
     * Omit specific fields from the UsageCounter
     */
    omit?: UsageCounterOmit<ExtArgs> | null
    /**
     * The data needed to update a UsageCounter.
     */
    data: XOR<UsageCounterUpdateInput, UsageCounterUncheckedUpdateInput>
    /**
     * Choose, which UsageCounter to update.
     */
    where: UsageCounterWhereUniqueInput
  }

  /**
   * UsageCounter updateMany
   */
  export type UsageCounterUpdateManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * The data used to update UsageCounters.
     */
    data: XOR<UsageCounterUpdateManyMutationInput, UsageCounterUncheckedUpdateManyInput>
    /**
     * Filter which UsageCounters to update
     */
    where?: UsageCounterWhereInput
    /**
     * Limit how many UsageCounters to update.
     */
    limit?: number
  }

  /**
   * UsageCounter updateManyAndReturn
   */
  export type UsageCounterUpdateManyAndReturnArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the UsageCounter
     */
    select?: UsageCounterSelectUpdateManyAndReturn<ExtArgs> | null
    /**
     * Omit specific fields from the UsageCounter
     */
    omit?: UsageCounterOmit<ExtArgs> | null
    /**
     * The data used to update UsageCounters.
     */
    data: XOR<UsageCounterUpdateManyMutationInput, UsageCounterUncheckedUpdateManyInput>
    /**
     * Filter which UsageCounters to update
     */
    where?: UsageCounterWhereInput
    /**
     * Limit how many UsageCounters to update.
     */
    limit?: number
  }

  /**
   * UsageCounter upsert
   */
  export type UsageCounterUpsertArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the UsageCounter
     */
    select?: UsageCounterSelect<ExtArgs> | null
    /**
     * Omit specific fields from the UsageCounter
     */
    omit?: UsageCounterOmit<ExtArgs> | null
    /**
     * The filter to search for the UsageCounter to update in case it exists.
     */
    where: UsageCounterWhereUniqueInput
    /**
     * In case the UsageCounter found by the `where` argument doesn't exist, create a new UsageCounter with this data.
     */
    create: XOR<UsageCounterCreateInput, UsageCounterUncheckedCreateInput>
    /**
     * In case the UsageCounter was found with the provided `where` argument, update it with this data.
     */
    update: XOR<UsageCounterUpdateInput, UsageCounterUncheckedUpdateInput>
  }

  /**
   * UsageCounter delete
   */
  export type UsageCounterDeleteArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the UsageCounter
     */
    select?: UsageCounterSelect<ExtArgs> | null
    /**
     * Omit specific fields from the UsageCounter
     */
    omit?: UsageCounterOmit<ExtArgs> | null
    /**
     * Filter which UsageCounter to delete.
     */
    where: UsageCounterWhereUniqueInput
  }

  /**
   * UsageCounter deleteMany
   */
  export type UsageCounterDeleteManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Filter which UsageCounters to delete
     */
    where?: UsageCounterWhereInput
    /**
     * Limit how many UsageCounters to delete.
     */
    limit?: number
  }

  /**
   * UsageCounter without action
   */
  export type UsageCounterDefaultArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the UsageCounter
     */
    select?: UsageCounterSelect<ExtArgs> | null
    /**
     * Omit specific fields from the UsageCounter
     */
    omit?: UsageCounterOmit<ExtArgs> | null
  }


  /**
   * Model AccountPlans
   */

  export type AggregateAccountPlans = {
    _count: AccountPlansCountAggregateOutputType | null
    _avg: AccountPlansAvgAggregateOutputType | null
    _sum: AccountPlansSumAggregateOutputType | null
    _min: AccountPlansMinAggregateOutputType | null
    _max: AccountPlansMaxAggregateOutputType | null
  }

  export type AccountPlansAvgAggregateOutputType = {
    version: number | null
  }

  export type AccountPlansSumAggregateOutputType = {
    version: number | null
  }

  export type AccountPlansMinAggregateOutputType = {
    limitsId: string | null
    version: number | null
  }

  export type AccountPlansMaxAggregateOutputType = {
    limitsId: string | null
    version: number | null
  }

  export type AccountPlansCountAggregateOutputType = {
    limitsId: number
    plans: number
    version: number
    _all: number
  }


  export type AccountPlansAvgAggregateInputType = {
    version?: true
  }

  export type AccountPlansSumAggregateInputType = {
    version?: true
  }

  export type AccountPlansMinAggregateInputType = {
    limitsId?: true
    version?: true
  }

  export type AccountPlansMaxAggregateInputType = {
    limitsId?: true
    version?: true
  }

  export type AccountPlansCountAggregateInputType = {
    limitsId?: true
    plans?: true
    version?: true
    _all?: true
  }

  export type AccountPlansAggregateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Filter which AccountPlans to aggregate.
     */
    where?: AccountPlansWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of AccountPlans to fetch.
     */
    orderBy?: AccountPlansOrderByWithRelationInput | AccountPlansOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the start position
     */
    cursor?: AccountPlansWhereUniqueInput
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
    _count?: true | AccountPlansCountAggregateInputType
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Select which fields to average
    **/
    _avg?: AccountPlansAvgAggregateInputType
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Select which fields to sum
    **/
    _sum?: AccountPlansSumAggregateInputType
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Select which fields to find the minimum value
    **/
    _min?: AccountPlansMinAggregateInputType
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Select which fields to find the maximum value
    **/
    _max?: AccountPlansMaxAggregateInputType
  }

  export type GetAccountPlansAggregateType<T extends AccountPlansAggregateArgs> = {
        [P in keyof T & keyof AggregateAccountPlans]: P extends '_count' | 'count'
      ? T[P] extends true
        ? number
        : GetScalarType<T[P], AggregateAccountPlans[P]>
      : GetScalarType<T[P], AggregateAccountPlans[P]>
  }




  export type AccountPlansGroupByArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    where?: AccountPlansWhereInput
    orderBy?: AccountPlansOrderByWithAggregationInput | AccountPlansOrderByWithAggregationInput[]
    by: AccountPlansScalarFieldEnum[] | AccountPlansScalarFieldEnum
    having?: AccountPlansScalarWhereWithAggregatesInput
    take?: number
    skip?: number
    _count?: AccountPlansCountAggregateInputType | true
    _avg?: AccountPlansAvgAggregateInputType
    _sum?: AccountPlansSumAggregateInputType
    _min?: AccountPlansMinAggregateInputType
    _max?: AccountPlansMaxAggregateInputType
  }

  export type AccountPlansGroupByOutputType = {
    limitsId: string
    plans: JsonValue
    version: number
    _count: AccountPlansCountAggregateOutputType | null
    _avg: AccountPlansAvgAggregateOutputType | null
    _sum: AccountPlansSumAggregateOutputType | null
    _min: AccountPlansMinAggregateOutputType | null
    _max: AccountPlansMaxAggregateOutputType | null
  }

  type GetAccountPlansGroupByPayload<T extends AccountPlansGroupByArgs> = Prisma.PrismaPromise<
    Array<
      PickEnumerable<AccountPlansGroupByOutputType, T['by']> &
        {
          [P in ((keyof T) & (keyof AccountPlansGroupByOutputType))]: P extends '_count'
            ? T[P] extends boolean
              ? number
              : GetScalarType<T[P], AccountPlansGroupByOutputType[P]>
            : GetScalarType<T[P], AccountPlansGroupByOutputType[P]>
        }
      >
    >


  export type AccountPlansSelect<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetSelect<{
    limitsId?: boolean
    plans?: boolean
    version?: boolean
  }, ExtArgs["result"]["accountPlans"]>

  export type AccountPlansSelectCreateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetSelect<{
    limitsId?: boolean
    plans?: boolean
    version?: boolean
  }, ExtArgs["result"]["accountPlans"]>

  export type AccountPlansSelectUpdateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetSelect<{
    limitsId?: boolean
    plans?: boolean
    version?: boolean
  }, ExtArgs["result"]["accountPlans"]>

  export type AccountPlansSelectScalar = {
    limitsId?: boolean
    plans?: boolean
    version?: boolean
  }

  export type AccountPlansOmit<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetOmit<"limitsId" | "plans" | "version", ExtArgs["result"]["accountPlans"]>

  export type $AccountPlansPayload<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    name: "AccountPlans"
    objects: {}
    scalars: $Extensions.GetPayloadResult<{
      /**
       * The `limitsId` of the access token, see `UsageCounter.userId`.
       */
      limitsId: string
      /**
       * Of `HeldPlan`: ended ones may be among them, the reader leaves them out.
       */
      plans: Prisma.JsonValue
      /**
       * Grows with every change in `auth`: an order that comes late is ignored.
       */
      version: number
    }, ExtArgs["result"]["accountPlans"]>
    composites: {}
  }

  type AccountPlansGetPayload<S extends boolean | null | undefined | AccountPlansDefaultArgs> = $Result.GetResult<Prisma.$AccountPlansPayload, S>

  type AccountPlansCountArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> =
    Omit<AccountPlansFindManyArgs, 'select' | 'include' | 'distinct' | 'omit'> & {
      select?: AccountPlansCountAggregateInputType | true
    }

  export interface AccountPlansDelegate<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs, GlobalOmitOptions = {}> {
    [K: symbol]: { types: Prisma.TypeMap<ExtArgs>['model']['AccountPlans'], meta: { name: 'AccountPlans' } }
    /**
     * Find zero or one AccountPlans that matches the filter.
     * @param {AccountPlansFindUniqueArgs} args - Arguments to find a AccountPlans
     * @example
     * // Get one AccountPlans
     * const accountPlans = await prisma.accountPlans.findUnique({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findUnique<T extends AccountPlansFindUniqueArgs>(args: SelectSubset<T, AccountPlansFindUniqueArgs<ExtArgs>>): Prisma__AccountPlansClient<$Result.GetResult<Prisma.$AccountPlansPayload<ExtArgs>, T, "findUnique", GlobalOmitOptions> | null, null, ExtArgs, GlobalOmitOptions>

    /**
     * Find one AccountPlans that matches the filter or throw an error with `error.code='P2025'`
     * if no matches were found.
     * @param {AccountPlansFindUniqueOrThrowArgs} args - Arguments to find a AccountPlans
     * @example
     * // Get one AccountPlans
     * const accountPlans = await prisma.accountPlans.findUniqueOrThrow({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findUniqueOrThrow<T extends AccountPlansFindUniqueOrThrowArgs>(args: SelectSubset<T, AccountPlansFindUniqueOrThrowArgs<ExtArgs>>): Prisma__AccountPlansClient<$Result.GetResult<Prisma.$AccountPlansPayload<ExtArgs>, T, "findUniqueOrThrow", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Find the first AccountPlans that matches the filter.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {AccountPlansFindFirstArgs} args - Arguments to find a AccountPlans
     * @example
     * // Get one AccountPlans
     * const accountPlans = await prisma.accountPlans.findFirst({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findFirst<T extends AccountPlansFindFirstArgs>(args?: SelectSubset<T, AccountPlansFindFirstArgs<ExtArgs>>): Prisma__AccountPlansClient<$Result.GetResult<Prisma.$AccountPlansPayload<ExtArgs>, T, "findFirst", GlobalOmitOptions> | null, null, ExtArgs, GlobalOmitOptions>

    /**
     * Find the first AccountPlans that matches the filter or
     * throw `PrismaKnownClientError` with `P2025` code if no matches were found.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {AccountPlansFindFirstOrThrowArgs} args - Arguments to find a AccountPlans
     * @example
     * // Get one AccountPlans
     * const accountPlans = await prisma.accountPlans.findFirstOrThrow({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findFirstOrThrow<T extends AccountPlansFindFirstOrThrowArgs>(args?: SelectSubset<T, AccountPlansFindFirstOrThrowArgs<ExtArgs>>): Prisma__AccountPlansClient<$Result.GetResult<Prisma.$AccountPlansPayload<ExtArgs>, T, "findFirstOrThrow", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Find zero or more AccountPlans that matches the filter.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {AccountPlansFindManyArgs} args - Arguments to filter and select certain fields only.
     * @example
     * // Get all AccountPlans
     * const accountPlans = await prisma.accountPlans.findMany()
     * 
     * // Get first 10 AccountPlans
     * const accountPlans = await prisma.accountPlans.findMany({ take: 10 })
     * 
     * // Only select the `limitsId`
     * const accountPlansWithLimitsIdOnly = await prisma.accountPlans.findMany({ select: { limitsId: true } })
     * 
     */
    findMany<T extends AccountPlansFindManyArgs>(args?: SelectSubset<T, AccountPlansFindManyArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$AccountPlansPayload<ExtArgs>, T, "findMany", GlobalOmitOptions>>

    /**
     * Create a AccountPlans.
     * @param {AccountPlansCreateArgs} args - Arguments to create a AccountPlans.
     * @example
     * // Create one AccountPlans
     * const AccountPlans = await prisma.accountPlans.create({
     *   data: {
     *     // ... data to create a AccountPlans
     *   }
     * })
     * 
     */
    create<T extends AccountPlansCreateArgs>(args: SelectSubset<T, AccountPlansCreateArgs<ExtArgs>>): Prisma__AccountPlansClient<$Result.GetResult<Prisma.$AccountPlansPayload<ExtArgs>, T, "create", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Create many AccountPlans.
     * @param {AccountPlansCreateManyArgs} args - Arguments to create many AccountPlans.
     * @example
     * // Create many AccountPlans
     * const accountPlans = await prisma.accountPlans.createMany({
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     *     
     */
    createMany<T extends AccountPlansCreateManyArgs>(args?: SelectSubset<T, AccountPlansCreateManyArgs<ExtArgs>>): Prisma.PrismaPromise<BatchPayload>

    /**
     * Create many AccountPlans and returns the data saved in the database.
     * @param {AccountPlansCreateManyAndReturnArgs} args - Arguments to create many AccountPlans.
     * @example
     * // Create many AccountPlans
     * const accountPlans = await prisma.accountPlans.createManyAndReturn({
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * 
     * // Create many AccountPlans and only return the `limitsId`
     * const accountPlansWithLimitsIdOnly = await prisma.accountPlans.createManyAndReturn({
     *   select: { limitsId: true },
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * 
     */
    createManyAndReturn<T extends AccountPlansCreateManyAndReturnArgs>(args?: SelectSubset<T, AccountPlansCreateManyAndReturnArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$AccountPlansPayload<ExtArgs>, T, "createManyAndReturn", GlobalOmitOptions>>

    /**
     * Delete a AccountPlans.
     * @param {AccountPlansDeleteArgs} args - Arguments to delete one AccountPlans.
     * @example
     * // Delete one AccountPlans
     * const AccountPlans = await prisma.accountPlans.delete({
     *   where: {
     *     // ... filter to delete one AccountPlans
     *   }
     * })
     * 
     */
    delete<T extends AccountPlansDeleteArgs>(args: SelectSubset<T, AccountPlansDeleteArgs<ExtArgs>>): Prisma__AccountPlansClient<$Result.GetResult<Prisma.$AccountPlansPayload<ExtArgs>, T, "delete", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Update one AccountPlans.
     * @param {AccountPlansUpdateArgs} args - Arguments to update one AccountPlans.
     * @example
     * // Update one AccountPlans
     * const accountPlans = await prisma.accountPlans.update({
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: {
     *     // ... provide data here
     *   }
     * })
     * 
     */
    update<T extends AccountPlansUpdateArgs>(args: SelectSubset<T, AccountPlansUpdateArgs<ExtArgs>>): Prisma__AccountPlansClient<$Result.GetResult<Prisma.$AccountPlansPayload<ExtArgs>, T, "update", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Delete zero or more AccountPlans.
     * @param {AccountPlansDeleteManyArgs} args - Arguments to filter AccountPlans to delete.
     * @example
     * // Delete a few AccountPlans
     * const { count } = await prisma.accountPlans.deleteMany({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     * 
     */
    deleteMany<T extends AccountPlansDeleteManyArgs>(args?: SelectSubset<T, AccountPlansDeleteManyArgs<ExtArgs>>): Prisma.PrismaPromise<BatchPayload>

    /**
     * Update zero or more AccountPlans.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {AccountPlansUpdateManyArgs} args - Arguments to update one or more rows.
     * @example
     * // Update many AccountPlans
     * const accountPlans = await prisma.accountPlans.updateMany({
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: {
     *     // ... provide data here
     *   }
     * })
     * 
     */
    updateMany<T extends AccountPlansUpdateManyArgs>(args: SelectSubset<T, AccountPlansUpdateManyArgs<ExtArgs>>): Prisma.PrismaPromise<BatchPayload>

    /**
     * Update zero or more AccountPlans and returns the data updated in the database.
     * @param {AccountPlansUpdateManyAndReturnArgs} args - Arguments to update many AccountPlans.
     * @example
     * // Update many AccountPlans
     * const accountPlans = await prisma.accountPlans.updateManyAndReturn({
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * 
     * // Update zero or more AccountPlans and only return the `limitsId`
     * const accountPlansWithLimitsIdOnly = await prisma.accountPlans.updateManyAndReturn({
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
    updateManyAndReturn<T extends AccountPlansUpdateManyAndReturnArgs>(args: SelectSubset<T, AccountPlansUpdateManyAndReturnArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$AccountPlansPayload<ExtArgs>, T, "updateManyAndReturn", GlobalOmitOptions>>

    /**
     * Create or update one AccountPlans.
     * @param {AccountPlansUpsertArgs} args - Arguments to update or create a AccountPlans.
     * @example
     * // Update or create a AccountPlans
     * const accountPlans = await prisma.accountPlans.upsert({
     *   create: {
     *     // ... data to create a AccountPlans
     *   },
     *   update: {
     *     // ... in case it already exists, update
     *   },
     *   where: {
     *     // ... the filter for the AccountPlans we want to update
     *   }
     * })
     */
    upsert<T extends AccountPlansUpsertArgs>(args: SelectSubset<T, AccountPlansUpsertArgs<ExtArgs>>): Prisma__AccountPlansClient<$Result.GetResult<Prisma.$AccountPlansPayload<ExtArgs>, T, "upsert", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>


    /**
     * Count the number of AccountPlans.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {AccountPlansCountArgs} args - Arguments to filter AccountPlans to count.
     * @example
     * // Count the number of AccountPlans
     * const count = await prisma.accountPlans.count({
     *   where: {
     *     // ... the filter for the AccountPlans we want to count
     *   }
     * })
    **/
    count<T extends AccountPlansCountArgs>(
      args?: Subset<T, AccountPlansCountArgs>,
    ): Prisma.PrismaPromise<
      T extends $Utils.Record<'select', any>
        ? T['select'] extends true
          ? number
          : GetScalarType<T['select'], AccountPlansCountAggregateOutputType>
        : number
    >

    /**
     * Allows you to perform aggregations operations on a AccountPlans.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {AccountPlansAggregateArgs} args - Select which aggregations you would like to apply and on what fields.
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
    aggregate<T extends AccountPlansAggregateArgs>(args: Subset<T, AccountPlansAggregateArgs>): Prisma.PrismaPromise<GetAccountPlansAggregateType<T>>

    /**
     * Group by AccountPlans.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {AccountPlansGroupByArgs} args - Group by arguments.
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
      T extends AccountPlansGroupByArgs,
      HasSelectOrTake extends Or<
        Extends<'skip', Keys<T>>,
        Extends<'take', Keys<T>>
      >,
      OrderByArg extends True extends HasSelectOrTake
        ? { orderBy: AccountPlansGroupByArgs['orderBy'] }
        : { orderBy?: AccountPlansGroupByArgs['orderBy'] },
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
    >(args: SubsetIntersection<T, AccountPlansGroupByArgs, OrderByArg> & InputErrors): {} extends InputErrors ? GetAccountPlansGroupByPayload<T> : Prisma.PrismaPromise<InputErrors>
  /**
   * Fields of the AccountPlans model
   */
  readonly fields: AccountPlansFieldRefs;
  }

  /**
   * The delegate class that acts as a "Promise-like" for AccountPlans.
   * Why is this prefixed with `Prisma__`?
   * Because we want to prevent naming conflicts as mentioned in
   * https://github.com/prisma/prisma-client-js/issues/707
   */
  export interface Prisma__AccountPlansClient<T, Null = never, ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs, GlobalOmitOptions = {}> extends Prisma.PrismaPromise<T> {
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
   * Fields of the AccountPlans model
   */
  interface AccountPlansFieldRefs {
    readonly limitsId: FieldRef<"AccountPlans", 'String'>
    readonly plans: FieldRef<"AccountPlans", 'Json'>
    readonly version: FieldRef<"AccountPlans", 'Int'>
  }
    

  // Custom InputTypes
  /**
   * AccountPlans findUnique
   */
  export type AccountPlansFindUniqueArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the AccountPlans
     */
    select?: AccountPlansSelect<ExtArgs> | null
    /**
     * Omit specific fields from the AccountPlans
     */
    omit?: AccountPlansOmit<ExtArgs> | null
    /**
     * Filter, which AccountPlans to fetch.
     */
    where: AccountPlansWhereUniqueInput
  }

  /**
   * AccountPlans findUniqueOrThrow
   */
  export type AccountPlansFindUniqueOrThrowArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the AccountPlans
     */
    select?: AccountPlansSelect<ExtArgs> | null
    /**
     * Omit specific fields from the AccountPlans
     */
    omit?: AccountPlansOmit<ExtArgs> | null
    /**
     * Filter, which AccountPlans to fetch.
     */
    where: AccountPlansWhereUniqueInput
  }

  /**
   * AccountPlans findFirst
   */
  export type AccountPlansFindFirstArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the AccountPlans
     */
    select?: AccountPlansSelect<ExtArgs> | null
    /**
     * Omit specific fields from the AccountPlans
     */
    omit?: AccountPlansOmit<ExtArgs> | null
    /**
     * Filter, which AccountPlans to fetch.
     */
    where?: AccountPlansWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of AccountPlans to fetch.
     */
    orderBy?: AccountPlansOrderByWithRelationInput | AccountPlansOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for searching for AccountPlans.
     */
    cursor?: AccountPlansWhereUniqueInput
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
    distinct?: AccountPlansScalarFieldEnum | AccountPlansScalarFieldEnum[]
  }

  /**
   * AccountPlans findFirstOrThrow
   */
  export type AccountPlansFindFirstOrThrowArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the AccountPlans
     */
    select?: AccountPlansSelect<ExtArgs> | null
    /**
     * Omit specific fields from the AccountPlans
     */
    omit?: AccountPlansOmit<ExtArgs> | null
    /**
     * Filter, which AccountPlans to fetch.
     */
    where?: AccountPlansWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of AccountPlans to fetch.
     */
    orderBy?: AccountPlansOrderByWithRelationInput | AccountPlansOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for searching for AccountPlans.
     */
    cursor?: AccountPlansWhereUniqueInput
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
    distinct?: AccountPlansScalarFieldEnum | AccountPlansScalarFieldEnum[]
  }

  /**
   * AccountPlans findMany
   */
  export type AccountPlansFindManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the AccountPlans
     */
    select?: AccountPlansSelect<ExtArgs> | null
    /**
     * Omit specific fields from the AccountPlans
     */
    omit?: AccountPlansOmit<ExtArgs> | null
    /**
     * Filter, which AccountPlans to fetch.
     */
    where?: AccountPlansWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of AccountPlans to fetch.
     */
    orderBy?: AccountPlansOrderByWithRelationInput | AccountPlansOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for listing AccountPlans.
     */
    cursor?: AccountPlansWhereUniqueInput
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
    distinct?: AccountPlansScalarFieldEnum | AccountPlansScalarFieldEnum[]
  }

  /**
   * AccountPlans create
   */
  export type AccountPlansCreateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the AccountPlans
     */
    select?: AccountPlansSelect<ExtArgs> | null
    /**
     * Omit specific fields from the AccountPlans
     */
    omit?: AccountPlansOmit<ExtArgs> | null
    /**
     * The data needed to create a AccountPlans.
     */
    data: XOR<AccountPlansCreateInput, AccountPlansUncheckedCreateInput>
  }

  /**
   * AccountPlans createMany
   */
  export type AccountPlansCreateManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * The data used to create many AccountPlans.
     */
    data: AccountPlansCreateManyInput | AccountPlansCreateManyInput[]
    skipDuplicates?: boolean
  }

  /**
   * AccountPlans createManyAndReturn
   */
  export type AccountPlansCreateManyAndReturnArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the AccountPlans
     */
    select?: AccountPlansSelectCreateManyAndReturn<ExtArgs> | null
    /**
     * Omit specific fields from the AccountPlans
     */
    omit?: AccountPlansOmit<ExtArgs> | null
    /**
     * The data used to create many AccountPlans.
     */
    data: AccountPlansCreateManyInput | AccountPlansCreateManyInput[]
    skipDuplicates?: boolean
  }

  /**
   * AccountPlans update
   */
  export type AccountPlansUpdateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the AccountPlans
     */
    select?: AccountPlansSelect<ExtArgs> | null
    /**
     * Omit specific fields from the AccountPlans
     */
    omit?: AccountPlansOmit<ExtArgs> | null
    /**
     * The data needed to update a AccountPlans.
     */
    data: XOR<AccountPlansUpdateInput, AccountPlansUncheckedUpdateInput>
    /**
     * Choose, which AccountPlans to update.
     */
    where: AccountPlansWhereUniqueInput
  }

  /**
   * AccountPlans updateMany
   */
  export type AccountPlansUpdateManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * The data used to update AccountPlans.
     */
    data: XOR<AccountPlansUpdateManyMutationInput, AccountPlansUncheckedUpdateManyInput>
    /**
     * Filter which AccountPlans to update
     */
    where?: AccountPlansWhereInput
    /**
     * Limit how many AccountPlans to update.
     */
    limit?: number
  }

  /**
   * AccountPlans updateManyAndReturn
   */
  export type AccountPlansUpdateManyAndReturnArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the AccountPlans
     */
    select?: AccountPlansSelectUpdateManyAndReturn<ExtArgs> | null
    /**
     * Omit specific fields from the AccountPlans
     */
    omit?: AccountPlansOmit<ExtArgs> | null
    /**
     * The data used to update AccountPlans.
     */
    data: XOR<AccountPlansUpdateManyMutationInput, AccountPlansUncheckedUpdateManyInput>
    /**
     * Filter which AccountPlans to update
     */
    where?: AccountPlansWhereInput
    /**
     * Limit how many AccountPlans to update.
     */
    limit?: number
  }

  /**
   * AccountPlans upsert
   */
  export type AccountPlansUpsertArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the AccountPlans
     */
    select?: AccountPlansSelect<ExtArgs> | null
    /**
     * Omit specific fields from the AccountPlans
     */
    omit?: AccountPlansOmit<ExtArgs> | null
    /**
     * The filter to search for the AccountPlans to update in case it exists.
     */
    where: AccountPlansWhereUniqueInput
    /**
     * In case the AccountPlans found by the `where` argument doesn't exist, create a new AccountPlans with this data.
     */
    create: XOR<AccountPlansCreateInput, AccountPlansUncheckedCreateInput>
    /**
     * In case the AccountPlans was found with the provided `where` argument, update it with this data.
     */
    update: XOR<AccountPlansUpdateInput, AccountPlansUncheckedUpdateInput>
  }

  /**
   * AccountPlans delete
   */
  export type AccountPlansDeleteArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the AccountPlans
     */
    select?: AccountPlansSelect<ExtArgs> | null
    /**
     * Omit specific fields from the AccountPlans
     */
    omit?: AccountPlansOmit<ExtArgs> | null
    /**
     * Filter which AccountPlans to delete.
     */
    where: AccountPlansWhereUniqueInput
  }

  /**
   * AccountPlans deleteMany
   */
  export type AccountPlansDeleteManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Filter which AccountPlans to delete
     */
    where?: AccountPlansWhereInput
    /**
     * Limit how many AccountPlans to delete.
     */
    limit?: number
  }

  /**
   * AccountPlans without action
   */
  export type AccountPlansDefaultArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the AccountPlans
     */
    select?: AccountPlansSelect<ExtArgs> | null
    /**
     * Omit specific fields from the AccountPlans
     */
    omit?: AccountPlansOmit<ExtArgs> | null
  }


  /**
   * Model SiteCount
   */

  export type AggregateSiteCount = {
    _count: SiteCountCountAggregateOutputType | null
    _avg: SiteCountAvgAggregateOutputType | null
    _sum: SiteCountSumAggregateOutputType | null
    _min: SiteCountMinAggregateOutputType | null
    _max: SiteCountMaxAggregateOutputType | null
  }

  export type SiteCountAvgAggregateOutputType = {
    count: number | null
  }

  export type SiteCountSumAggregateOutputType = {
    count: number | null
  }

  export type SiteCountMinAggregateOutputType = {
    day: Date | null
    event: string | null
    source: string | null
    count: number | null
  }

  export type SiteCountMaxAggregateOutputType = {
    day: Date | null
    event: string | null
    source: string | null
    count: number | null
  }

  export type SiteCountCountAggregateOutputType = {
    day: number
    event: number
    source: number
    count: number
    _all: number
  }


  export type SiteCountAvgAggregateInputType = {
    count?: true
  }

  export type SiteCountSumAggregateInputType = {
    count?: true
  }

  export type SiteCountMinAggregateInputType = {
    day?: true
    event?: true
    source?: true
    count?: true
  }

  export type SiteCountMaxAggregateInputType = {
    day?: true
    event?: true
    source?: true
    count?: true
  }

  export type SiteCountCountAggregateInputType = {
    day?: true
    event?: true
    source?: true
    count?: true
    _all?: true
  }

  export type SiteCountAggregateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Filter which SiteCount to aggregate.
     */
    where?: SiteCountWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of SiteCounts to fetch.
     */
    orderBy?: SiteCountOrderByWithRelationInput | SiteCountOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the start position
     */
    cursor?: SiteCountWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` SiteCounts from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` SiteCounts.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Count returned SiteCounts
    **/
    _count?: true | SiteCountCountAggregateInputType
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Select which fields to average
    **/
    _avg?: SiteCountAvgAggregateInputType
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Select which fields to sum
    **/
    _sum?: SiteCountSumAggregateInputType
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Select which fields to find the minimum value
    **/
    _min?: SiteCountMinAggregateInputType
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Select which fields to find the maximum value
    **/
    _max?: SiteCountMaxAggregateInputType
  }

  export type GetSiteCountAggregateType<T extends SiteCountAggregateArgs> = {
        [P in keyof T & keyof AggregateSiteCount]: P extends '_count' | 'count'
      ? T[P] extends true
        ? number
        : GetScalarType<T[P], AggregateSiteCount[P]>
      : GetScalarType<T[P], AggregateSiteCount[P]>
  }




  export type SiteCountGroupByArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    where?: SiteCountWhereInput
    orderBy?: SiteCountOrderByWithAggregationInput | SiteCountOrderByWithAggregationInput[]
    by: SiteCountScalarFieldEnum[] | SiteCountScalarFieldEnum
    having?: SiteCountScalarWhereWithAggregatesInput
    take?: number
    skip?: number
    _count?: SiteCountCountAggregateInputType | true
    _avg?: SiteCountAvgAggregateInputType
    _sum?: SiteCountSumAggregateInputType
    _min?: SiteCountMinAggregateInputType
    _max?: SiteCountMaxAggregateInputType
  }

  export type SiteCountGroupByOutputType = {
    day: Date
    event: string
    source: string
    count: number
    _count: SiteCountCountAggregateOutputType | null
    _avg: SiteCountAvgAggregateOutputType | null
    _sum: SiteCountSumAggregateOutputType | null
    _min: SiteCountMinAggregateOutputType | null
    _max: SiteCountMaxAggregateOutputType | null
  }

  type GetSiteCountGroupByPayload<T extends SiteCountGroupByArgs> = Prisma.PrismaPromise<
    Array<
      PickEnumerable<SiteCountGroupByOutputType, T['by']> &
        {
          [P in ((keyof T) & (keyof SiteCountGroupByOutputType))]: P extends '_count'
            ? T[P] extends boolean
              ? number
              : GetScalarType<T[P], SiteCountGroupByOutputType[P]>
            : GetScalarType<T[P], SiteCountGroupByOutputType[P]>
        }
      >
    >


  export type SiteCountSelect<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetSelect<{
    day?: boolean
    event?: boolean
    source?: boolean
    count?: boolean
  }, ExtArgs["result"]["siteCount"]>

  export type SiteCountSelectCreateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetSelect<{
    day?: boolean
    event?: boolean
    source?: boolean
    count?: boolean
  }, ExtArgs["result"]["siteCount"]>

  export type SiteCountSelectUpdateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetSelect<{
    day?: boolean
    event?: boolean
    source?: boolean
    count?: boolean
  }, ExtArgs["result"]["siteCount"]>

  export type SiteCountSelectScalar = {
    day?: boolean
    event?: boolean
    source?: boolean
    count?: boolean
  }

  export type SiteCountOmit<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetOmit<"day" | "event" | "source" | "count", ExtArgs["result"]["siteCount"]>

  export type $SiteCountPayload<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    name: "SiteCount"
    objects: {}
    scalars: $Extensions.GetPayloadResult<{
      /**
       * In UTC.
       */
      day: Date
      /**
       * One of SITE_EVENTS.
       */
      event: string
      /**
       * Of a visit: one of VISIT_SOURCES. Empty in other events.
       */
      source: string
      count: number
    }, ExtArgs["result"]["siteCount"]>
    composites: {}
  }

  type SiteCountGetPayload<S extends boolean | null | undefined | SiteCountDefaultArgs> = $Result.GetResult<Prisma.$SiteCountPayload, S>

  type SiteCountCountArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> =
    Omit<SiteCountFindManyArgs, 'select' | 'include' | 'distinct' | 'omit'> & {
      select?: SiteCountCountAggregateInputType | true
    }

  export interface SiteCountDelegate<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs, GlobalOmitOptions = {}> {
    [K: symbol]: { types: Prisma.TypeMap<ExtArgs>['model']['SiteCount'], meta: { name: 'SiteCount' } }
    /**
     * Find zero or one SiteCount that matches the filter.
     * @param {SiteCountFindUniqueArgs} args - Arguments to find a SiteCount
     * @example
     * // Get one SiteCount
     * const siteCount = await prisma.siteCount.findUnique({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findUnique<T extends SiteCountFindUniqueArgs>(args: SelectSubset<T, SiteCountFindUniqueArgs<ExtArgs>>): Prisma__SiteCountClient<$Result.GetResult<Prisma.$SiteCountPayload<ExtArgs>, T, "findUnique", GlobalOmitOptions> | null, null, ExtArgs, GlobalOmitOptions>

    /**
     * Find one SiteCount that matches the filter or throw an error with `error.code='P2025'`
     * if no matches were found.
     * @param {SiteCountFindUniqueOrThrowArgs} args - Arguments to find a SiteCount
     * @example
     * // Get one SiteCount
     * const siteCount = await prisma.siteCount.findUniqueOrThrow({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findUniqueOrThrow<T extends SiteCountFindUniqueOrThrowArgs>(args: SelectSubset<T, SiteCountFindUniqueOrThrowArgs<ExtArgs>>): Prisma__SiteCountClient<$Result.GetResult<Prisma.$SiteCountPayload<ExtArgs>, T, "findUniqueOrThrow", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Find the first SiteCount that matches the filter.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {SiteCountFindFirstArgs} args - Arguments to find a SiteCount
     * @example
     * // Get one SiteCount
     * const siteCount = await prisma.siteCount.findFirst({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findFirst<T extends SiteCountFindFirstArgs>(args?: SelectSubset<T, SiteCountFindFirstArgs<ExtArgs>>): Prisma__SiteCountClient<$Result.GetResult<Prisma.$SiteCountPayload<ExtArgs>, T, "findFirst", GlobalOmitOptions> | null, null, ExtArgs, GlobalOmitOptions>

    /**
     * Find the first SiteCount that matches the filter or
     * throw `PrismaKnownClientError` with `P2025` code if no matches were found.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {SiteCountFindFirstOrThrowArgs} args - Arguments to find a SiteCount
     * @example
     * // Get one SiteCount
     * const siteCount = await prisma.siteCount.findFirstOrThrow({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findFirstOrThrow<T extends SiteCountFindFirstOrThrowArgs>(args?: SelectSubset<T, SiteCountFindFirstOrThrowArgs<ExtArgs>>): Prisma__SiteCountClient<$Result.GetResult<Prisma.$SiteCountPayload<ExtArgs>, T, "findFirstOrThrow", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Find zero or more SiteCounts that matches the filter.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {SiteCountFindManyArgs} args - Arguments to filter and select certain fields only.
     * @example
     * // Get all SiteCounts
     * const siteCounts = await prisma.siteCount.findMany()
     * 
     * // Get first 10 SiteCounts
     * const siteCounts = await prisma.siteCount.findMany({ take: 10 })
     * 
     * // Only select the `day`
     * const siteCountWithDayOnly = await prisma.siteCount.findMany({ select: { day: true } })
     * 
     */
    findMany<T extends SiteCountFindManyArgs>(args?: SelectSubset<T, SiteCountFindManyArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$SiteCountPayload<ExtArgs>, T, "findMany", GlobalOmitOptions>>

    /**
     * Create a SiteCount.
     * @param {SiteCountCreateArgs} args - Arguments to create a SiteCount.
     * @example
     * // Create one SiteCount
     * const SiteCount = await prisma.siteCount.create({
     *   data: {
     *     // ... data to create a SiteCount
     *   }
     * })
     * 
     */
    create<T extends SiteCountCreateArgs>(args: SelectSubset<T, SiteCountCreateArgs<ExtArgs>>): Prisma__SiteCountClient<$Result.GetResult<Prisma.$SiteCountPayload<ExtArgs>, T, "create", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Create many SiteCounts.
     * @param {SiteCountCreateManyArgs} args - Arguments to create many SiteCounts.
     * @example
     * // Create many SiteCounts
     * const siteCount = await prisma.siteCount.createMany({
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     *     
     */
    createMany<T extends SiteCountCreateManyArgs>(args?: SelectSubset<T, SiteCountCreateManyArgs<ExtArgs>>): Prisma.PrismaPromise<BatchPayload>

    /**
     * Create many SiteCounts and returns the data saved in the database.
     * @param {SiteCountCreateManyAndReturnArgs} args - Arguments to create many SiteCounts.
     * @example
     * // Create many SiteCounts
     * const siteCount = await prisma.siteCount.createManyAndReturn({
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * 
     * // Create many SiteCounts and only return the `day`
     * const siteCountWithDayOnly = await prisma.siteCount.createManyAndReturn({
     *   select: { day: true },
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * 
     */
    createManyAndReturn<T extends SiteCountCreateManyAndReturnArgs>(args?: SelectSubset<T, SiteCountCreateManyAndReturnArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$SiteCountPayload<ExtArgs>, T, "createManyAndReturn", GlobalOmitOptions>>

    /**
     * Delete a SiteCount.
     * @param {SiteCountDeleteArgs} args - Arguments to delete one SiteCount.
     * @example
     * // Delete one SiteCount
     * const SiteCount = await prisma.siteCount.delete({
     *   where: {
     *     // ... filter to delete one SiteCount
     *   }
     * })
     * 
     */
    delete<T extends SiteCountDeleteArgs>(args: SelectSubset<T, SiteCountDeleteArgs<ExtArgs>>): Prisma__SiteCountClient<$Result.GetResult<Prisma.$SiteCountPayload<ExtArgs>, T, "delete", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Update one SiteCount.
     * @param {SiteCountUpdateArgs} args - Arguments to update one SiteCount.
     * @example
     * // Update one SiteCount
     * const siteCount = await prisma.siteCount.update({
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: {
     *     // ... provide data here
     *   }
     * })
     * 
     */
    update<T extends SiteCountUpdateArgs>(args: SelectSubset<T, SiteCountUpdateArgs<ExtArgs>>): Prisma__SiteCountClient<$Result.GetResult<Prisma.$SiteCountPayload<ExtArgs>, T, "update", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Delete zero or more SiteCounts.
     * @param {SiteCountDeleteManyArgs} args - Arguments to filter SiteCounts to delete.
     * @example
     * // Delete a few SiteCounts
     * const { count } = await prisma.siteCount.deleteMany({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     * 
     */
    deleteMany<T extends SiteCountDeleteManyArgs>(args?: SelectSubset<T, SiteCountDeleteManyArgs<ExtArgs>>): Prisma.PrismaPromise<BatchPayload>

    /**
     * Update zero or more SiteCounts.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {SiteCountUpdateManyArgs} args - Arguments to update one or more rows.
     * @example
     * // Update many SiteCounts
     * const siteCount = await prisma.siteCount.updateMany({
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: {
     *     // ... provide data here
     *   }
     * })
     * 
     */
    updateMany<T extends SiteCountUpdateManyArgs>(args: SelectSubset<T, SiteCountUpdateManyArgs<ExtArgs>>): Prisma.PrismaPromise<BatchPayload>

    /**
     * Update zero or more SiteCounts and returns the data updated in the database.
     * @param {SiteCountUpdateManyAndReturnArgs} args - Arguments to update many SiteCounts.
     * @example
     * // Update many SiteCounts
     * const siteCount = await prisma.siteCount.updateManyAndReturn({
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * 
     * // Update zero or more SiteCounts and only return the `day`
     * const siteCountWithDayOnly = await prisma.siteCount.updateManyAndReturn({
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
    updateManyAndReturn<T extends SiteCountUpdateManyAndReturnArgs>(args: SelectSubset<T, SiteCountUpdateManyAndReturnArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$SiteCountPayload<ExtArgs>, T, "updateManyAndReturn", GlobalOmitOptions>>

    /**
     * Create or update one SiteCount.
     * @param {SiteCountUpsertArgs} args - Arguments to update or create a SiteCount.
     * @example
     * // Update or create a SiteCount
     * const siteCount = await prisma.siteCount.upsert({
     *   create: {
     *     // ... data to create a SiteCount
     *   },
     *   update: {
     *     // ... in case it already exists, update
     *   },
     *   where: {
     *     // ... the filter for the SiteCount we want to update
     *   }
     * })
     */
    upsert<T extends SiteCountUpsertArgs>(args: SelectSubset<T, SiteCountUpsertArgs<ExtArgs>>): Prisma__SiteCountClient<$Result.GetResult<Prisma.$SiteCountPayload<ExtArgs>, T, "upsert", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>


    /**
     * Count the number of SiteCounts.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {SiteCountCountArgs} args - Arguments to filter SiteCounts to count.
     * @example
     * // Count the number of SiteCounts
     * const count = await prisma.siteCount.count({
     *   where: {
     *     // ... the filter for the SiteCounts we want to count
     *   }
     * })
    **/
    count<T extends SiteCountCountArgs>(
      args?: Subset<T, SiteCountCountArgs>,
    ): Prisma.PrismaPromise<
      T extends $Utils.Record<'select', any>
        ? T['select'] extends true
          ? number
          : GetScalarType<T['select'], SiteCountCountAggregateOutputType>
        : number
    >

    /**
     * Allows you to perform aggregations operations on a SiteCount.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {SiteCountAggregateArgs} args - Select which aggregations you would like to apply and on what fields.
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
    aggregate<T extends SiteCountAggregateArgs>(args: Subset<T, SiteCountAggregateArgs>): Prisma.PrismaPromise<GetSiteCountAggregateType<T>>

    /**
     * Group by SiteCount.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {SiteCountGroupByArgs} args - Group by arguments.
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
      T extends SiteCountGroupByArgs,
      HasSelectOrTake extends Or<
        Extends<'skip', Keys<T>>,
        Extends<'take', Keys<T>>
      >,
      OrderByArg extends True extends HasSelectOrTake
        ? { orderBy: SiteCountGroupByArgs['orderBy'] }
        : { orderBy?: SiteCountGroupByArgs['orderBy'] },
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
    >(args: SubsetIntersection<T, SiteCountGroupByArgs, OrderByArg> & InputErrors): {} extends InputErrors ? GetSiteCountGroupByPayload<T> : Prisma.PrismaPromise<InputErrors>
  /**
   * Fields of the SiteCount model
   */
  readonly fields: SiteCountFieldRefs;
  }

  /**
   * The delegate class that acts as a "Promise-like" for SiteCount.
   * Why is this prefixed with `Prisma__`?
   * Because we want to prevent naming conflicts as mentioned in
   * https://github.com/prisma/prisma-client-js/issues/707
   */
  export interface Prisma__SiteCountClient<T, Null = never, ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs, GlobalOmitOptions = {}> extends Prisma.PrismaPromise<T> {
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
   * Fields of the SiteCount model
   */
  interface SiteCountFieldRefs {
    readonly day: FieldRef<"SiteCount", 'DateTime'>
    readonly event: FieldRef<"SiteCount", 'String'>
    readonly source: FieldRef<"SiteCount", 'String'>
    readonly count: FieldRef<"SiteCount", 'Int'>
  }
    

  // Custom InputTypes
  /**
   * SiteCount findUnique
   */
  export type SiteCountFindUniqueArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the SiteCount
     */
    select?: SiteCountSelect<ExtArgs> | null
    /**
     * Omit specific fields from the SiteCount
     */
    omit?: SiteCountOmit<ExtArgs> | null
    /**
     * Filter, which SiteCount to fetch.
     */
    where: SiteCountWhereUniqueInput
  }

  /**
   * SiteCount findUniqueOrThrow
   */
  export type SiteCountFindUniqueOrThrowArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the SiteCount
     */
    select?: SiteCountSelect<ExtArgs> | null
    /**
     * Omit specific fields from the SiteCount
     */
    omit?: SiteCountOmit<ExtArgs> | null
    /**
     * Filter, which SiteCount to fetch.
     */
    where: SiteCountWhereUniqueInput
  }

  /**
   * SiteCount findFirst
   */
  export type SiteCountFindFirstArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the SiteCount
     */
    select?: SiteCountSelect<ExtArgs> | null
    /**
     * Omit specific fields from the SiteCount
     */
    omit?: SiteCountOmit<ExtArgs> | null
    /**
     * Filter, which SiteCount to fetch.
     */
    where?: SiteCountWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of SiteCounts to fetch.
     */
    orderBy?: SiteCountOrderByWithRelationInput | SiteCountOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for searching for SiteCounts.
     */
    cursor?: SiteCountWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` SiteCounts from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` SiteCounts.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/distinct Distinct Docs}
     * 
     * Filter by unique combinations of SiteCounts.
     */
    distinct?: SiteCountScalarFieldEnum | SiteCountScalarFieldEnum[]
  }

  /**
   * SiteCount findFirstOrThrow
   */
  export type SiteCountFindFirstOrThrowArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the SiteCount
     */
    select?: SiteCountSelect<ExtArgs> | null
    /**
     * Omit specific fields from the SiteCount
     */
    omit?: SiteCountOmit<ExtArgs> | null
    /**
     * Filter, which SiteCount to fetch.
     */
    where?: SiteCountWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of SiteCounts to fetch.
     */
    orderBy?: SiteCountOrderByWithRelationInput | SiteCountOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for searching for SiteCounts.
     */
    cursor?: SiteCountWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` SiteCounts from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` SiteCounts.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/distinct Distinct Docs}
     * 
     * Filter by unique combinations of SiteCounts.
     */
    distinct?: SiteCountScalarFieldEnum | SiteCountScalarFieldEnum[]
  }

  /**
   * SiteCount findMany
   */
  export type SiteCountFindManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the SiteCount
     */
    select?: SiteCountSelect<ExtArgs> | null
    /**
     * Omit specific fields from the SiteCount
     */
    omit?: SiteCountOmit<ExtArgs> | null
    /**
     * Filter, which SiteCounts to fetch.
     */
    where?: SiteCountWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of SiteCounts to fetch.
     */
    orderBy?: SiteCountOrderByWithRelationInput | SiteCountOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for listing SiteCounts.
     */
    cursor?: SiteCountWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` SiteCounts from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` SiteCounts.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/distinct Distinct Docs}
     * 
     * Filter by unique combinations of SiteCounts.
     */
    distinct?: SiteCountScalarFieldEnum | SiteCountScalarFieldEnum[]
  }

  /**
   * SiteCount create
   */
  export type SiteCountCreateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the SiteCount
     */
    select?: SiteCountSelect<ExtArgs> | null
    /**
     * Omit specific fields from the SiteCount
     */
    omit?: SiteCountOmit<ExtArgs> | null
    /**
     * The data needed to create a SiteCount.
     */
    data: XOR<SiteCountCreateInput, SiteCountUncheckedCreateInput>
  }

  /**
   * SiteCount createMany
   */
  export type SiteCountCreateManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * The data used to create many SiteCounts.
     */
    data: SiteCountCreateManyInput | SiteCountCreateManyInput[]
    skipDuplicates?: boolean
  }

  /**
   * SiteCount createManyAndReturn
   */
  export type SiteCountCreateManyAndReturnArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the SiteCount
     */
    select?: SiteCountSelectCreateManyAndReturn<ExtArgs> | null
    /**
     * Omit specific fields from the SiteCount
     */
    omit?: SiteCountOmit<ExtArgs> | null
    /**
     * The data used to create many SiteCounts.
     */
    data: SiteCountCreateManyInput | SiteCountCreateManyInput[]
    skipDuplicates?: boolean
  }

  /**
   * SiteCount update
   */
  export type SiteCountUpdateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the SiteCount
     */
    select?: SiteCountSelect<ExtArgs> | null
    /**
     * Omit specific fields from the SiteCount
     */
    omit?: SiteCountOmit<ExtArgs> | null
    /**
     * The data needed to update a SiteCount.
     */
    data: XOR<SiteCountUpdateInput, SiteCountUncheckedUpdateInput>
    /**
     * Choose, which SiteCount to update.
     */
    where: SiteCountWhereUniqueInput
  }

  /**
   * SiteCount updateMany
   */
  export type SiteCountUpdateManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * The data used to update SiteCounts.
     */
    data: XOR<SiteCountUpdateManyMutationInput, SiteCountUncheckedUpdateManyInput>
    /**
     * Filter which SiteCounts to update
     */
    where?: SiteCountWhereInput
    /**
     * Limit how many SiteCounts to update.
     */
    limit?: number
  }

  /**
   * SiteCount updateManyAndReturn
   */
  export type SiteCountUpdateManyAndReturnArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the SiteCount
     */
    select?: SiteCountSelectUpdateManyAndReturn<ExtArgs> | null
    /**
     * Omit specific fields from the SiteCount
     */
    omit?: SiteCountOmit<ExtArgs> | null
    /**
     * The data used to update SiteCounts.
     */
    data: XOR<SiteCountUpdateManyMutationInput, SiteCountUncheckedUpdateManyInput>
    /**
     * Filter which SiteCounts to update
     */
    where?: SiteCountWhereInput
    /**
     * Limit how many SiteCounts to update.
     */
    limit?: number
  }

  /**
   * SiteCount upsert
   */
  export type SiteCountUpsertArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the SiteCount
     */
    select?: SiteCountSelect<ExtArgs> | null
    /**
     * Omit specific fields from the SiteCount
     */
    omit?: SiteCountOmit<ExtArgs> | null
    /**
     * The filter to search for the SiteCount to update in case it exists.
     */
    where: SiteCountWhereUniqueInput
    /**
     * In case the SiteCount found by the `where` argument doesn't exist, create a new SiteCount with this data.
     */
    create: XOR<SiteCountCreateInput, SiteCountUncheckedCreateInput>
    /**
     * In case the SiteCount was found with the provided `where` argument, update it with this data.
     */
    update: XOR<SiteCountUpdateInput, SiteCountUncheckedUpdateInput>
  }

  /**
   * SiteCount delete
   */
  export type SiteCountDeleteArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the SiteCount
     */
    select?: SiteCountSelect<ExtArgs> | null
    /**
     * Omit specific fields from the SiteCount
     */
    omit?: SiteCountOmit<ExtArgs> | null
    /**
     * Filter which SiteCount to delete.
     */
    where: SiteCountWhereUniqueInput
  }

  /**
   * SiteCount deleteMany
   */
  export type SiteCountDeleteManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Filter which SiteCounts to delete
     */
    where?: SiteCountWhereInput
    /**
     * Limit how many SiteCounts to delete.
     */
    limit?: number
  }

  /**
   * SiteCount without action
   */
  export type SiteCountDefaultArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the SiteCount
     */
    select?: SiteCountSelect<ExtArgs> | null
    /**
     * Omit specific fields from the SiteCount
     */
    omit?: SiteCountOmit<ExtArgs> | null
  }


  /**
   * Model ProfileData
   */

  export type AggregateProfileData = {
    _count: ProfileDataCountAggregateOutputType | null
    _min: ProfileDataMinAggregateOutputType | null
    _max: ProfileDataMaxAggregateOutputType | null
  }

  export type ProfileDataMinAggregateOutputType = {
    id: string | null
    title: string | null
    project: string | null
    createdById: string | null
    organizationId: string | null
    employeeId: string | null
    visibility: $Enums.ProfileVisibility | null
    createdAt: Date | null
    updatedAt: Date | null
  }

  export type ProfileDataMaxAggregateOutputType = {
    id: string | null
    title: string | null
    project: string | null
    createdById: string | null
    organizationId: string | null
    employeeId: string | null
    visibility: $Enums.ProfileVisibility | null
    createdAt: Date | null
    updatedAt: Date | null
  }

  export type ProfileDataCountAggregateOutputType = {
    id: number
    title: number
    project: number
    content: number
    createdById: number
    organizationId: number
    employeeId: number
    visibility: number
    createdAt: number
    updatedAt: number
    _all: number
  }


  export type ProfileDataMinAggregateInputType = {
    id?: true
    title?: true
    project?: true
    createdById?: true
    organizationId?: true
    employeeId?: true
    visibility?: true
    createdAt?: true
    updatedAt?: true
  }

  export type ProfileDataMaxAggregateInputType = {
    id?: true
    title?: true
    project?: true
    createdById?: true
    organizationId?: true
    employeeId?: true
    visibility?: true
    createdAt?: true
    updatedAt?: true
  }

  export type ProfileDataCountAggregateInputType = {
    id?: true
    title?: true
    project?: true
    content?: true
    createdById?: true
    organizationId?: true
    employeeId?: true
    visibility?: true
    createdAt?: true
    updatedAt?: true
    _all?: true
  }

  export type ProfileDataAggregateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Filter which ProfileData to aggregate.
     */
    where?: ProfileDataWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of ProfileData to fetch.
     */
    orderBy?: ProfileDataOrderByWithRelationInput | ProfileDataOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the start position
     */
    cursor?: ProfileDataWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` ProfileData from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` ProfileData.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Count returned ProfileData
    **/
    _count?: true | ProfileDataCountAggregateInputType
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Select which fields to find the minimum value
    **/
    _min?: ProfileDataMinAggregateInputType
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Select which fields to find the maximum value
    **/
    _max?: ProfileDataMaxAggregateInputType
  }

  export type GetProfileDataAggregateType<T extends ProfileDataAggregateArgs> = {
        [P in keyof T & keyof AggregateProfileData]: P extends '_count' | 'count'
      ? T[P] extends true
        ? number
        : GetScalarType<T[P], AggregateProfileData[P]>
      : GetScalarType<T[P], AggregateProfileData[P]>
  }




  export type ProfileDataGroupByArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    where?: ProfileDataWhereInput
    orderBy?: ProfileDataOrderByWithAggregationInput | ProfileDataOrderByWithAggregationInput[]
    by: ProfileDataScalarFieldEnum[] | ProfileDataScalarFieldEnum
    having?: ProfileDataScalarWhereWithAggregatesInput
    take?: number
    skip?: number
    _count?: ProfileDataCountAggregateInputType | true
    _min?: ProfileDataMinAggregateInputType
    _max?: ProfileDataMaxAggregateInputType
  }

  export type ProfileDataGroupByOutputType = {
    id: string
    title: string
    project: string
    content: JsonValue
    createdById: string
    organizationId: string | null
    employeeId: string | null
    visibility: $Enums.ProfileVisibility
    createdAt: Date
    updatedAt: Date
    _count: ProfileDataCountAggregateOutputType | null
    _min: ProfileDataMinAggregateOutputType | null
    _max: ProfileDataMaxAggregateOutputType | null
  }

  type GetProfileDataGroupByPayload<T extends ProfileDataGroupByArgs> = Prisma.PrismaPromise<
    Array<
      PickEnumerable<ProfileDataGroupByOutputType, T['by']> &
        {
          [P in ((keyof T) & (keyof ProfileDataGroupByOutputType))]: P extends '_count'
            ? T[P] extends boolean
              ? number
              : GetScalarType<T[P], ProfileDataGroupByOutputType[P]>
            : GetScalarType<T[P], ProfileDataGroupByOutputType[P]>
        }
      >
    >


  export type ProfileDataSelect<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetSelect<{
    id?: boolean
    title?: boolean
    project?: boolean
    content?: boolean
    createdById?: boolean
    organizationId?: boolean
    employeeId?: boolean
    visibility?: boolean
    createdAt?: boolean
    updatedAt?: boolean
    createdBy?: boolean | UserDefaultArgs<ExtArgs>
    organization?: boolean | ProfileData$organizationArgs<ExtArgs>
    employee?: boolean | ProfileData$employeeArgs<ExtArgs>
    links?: boolean | ProfileData$linksArgs<ExtArgs>
    jobs?: boolean | ProfileData$jobsArgs<ExtArgs>
    _count?: boolean | ProfileDataCountOutputTypeDefaultArgs<ExtArgs>
  }, ExtArgs["result"]["profileData"]>

  export type ProfileDataSelectCreateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetSelect<{
    id?: boolean
    title?: boolean
    project?: boolean
    content?: boolean
    createdById?: boolean
    organizationId?: boolean
    employeeId?: boolean
    visibility?: boolean
    createdAt?: boolean
    updatedAt?: boolean
    createdBy?: boolean | UserDefaultArgs<ExtArgs>
    organization?: boolean | ProfileData$organizationArgs<ExtArgs>
    employee?: boolean | ProfileData$employeeArgs<ExtArgs>
  }, ExtArgs["result"]["profileData"]>

  export type ProfileDataSelectUpdateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetSelect<{
    id?: boolean
    title?: boolean
    project?: boolean
    content?: boolean
    createdById?: boolean
    organizationId?: boolean
    employeeId?: boolean
    visibility?: boolean
    createdAt?: boolean
    updatedAt?: boolean
    createdBy?: boolean | UserDefaultArgs<ExtArgs>
    organization?: boolean | ProfileData$organizationArgs<ExtArgs>
    employee?: boolean | ProfileData$employeeArgs<ExtArgs>
  }, ExtArgs["result"]["profileData"]>

  export type ProfileDataSelectScalar = {
    id?: boolean
    title?: boolean
    project?: boolean
    content?: boolean
    createdById?: boolean
    organizationId?: boolean
    employeeId?: boolean
    visibility?: boolean
    createdAt?: boolean
    updatedAt?: boolean
  }

  export type ProfileDataOmit<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetOmit<"id" | "title" | "project" | "content" | "createdById" | "organizationId" | "employeeId" | "visibility" | "createdAt" | "updatedAt", ExtArgs["result"]["profileData"]>
  export type ProfileDataInclude<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    createdBy?: boolean | UserDefaultArgs<ExtArgs>
    organization?: boolean | ProfileData$organizationArgs<ExtArgs>
    employee?: boolean | ProfileData$employeeArgs<ExtArgs>
    links?: boolean | ProfileData$linksArgs<ExtArgs>
    jobs?: boolean | ProfileData$jobsArgs<ExtArgs>
    _count?: boolean | ProfileDataCountOutputTypeDefaultArgs<ExtArgs>
  }
  export type ProfileDataIncludeCreateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    createdBy?: boolean | UserDefaultArgs<ExtArgs>
    organization?: boolean | ProfileData$organizationArgs<ExtArgs>
    employee?: boolean | ProfileData$employeeArgs<ExtArgs>
  }
  export type ProfileDataIncludeUpdateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    createdBy?: boolean | UserDefaultArgs<ExtArgs>
    organization?: boolean | ProfileData$organizationArgs<ExtArgs>
    employee?: boolean | ProfileData$employeeArgs<ExtArgs>
  }

  export type $ProfileDataPayload<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    name: "ProfileData"
    objects: {
      createdBy: Prisma.$UserPayload<ExtArgs>
      organization: Prisma.$OrganizationPayload<ExtArgs> | null
      employee: Prisma.$EmployeePayload<ExtArgs> | null
      links: Prisma.$ResumeLinkPayload<ExtArgs>[]
      jobs: Prisma.$JobPayload<ExtArgs>[]
    }
    scalars: $Extensions.GetPayloadResult<{
      id: string
      title: string
      /**
       * The vacancy or project the record is meant for; empty when not given.
       */
      project: string
      content: Prisma.JsonValue
      /**
       * The user the record belongs to, unless it is of a company.
       */
      createdById: string
      /**
       * The company the record belongs to; empty in one of an individual.
       */
      organizationId: string | null
      /**
       * Whose resume it is, in a company; empty while nobody is chosen.
       */
      employeeId: string | null
      /**
       * Whether that employee sees it in their account.
       */
      visibility: $Enums.ProfileVisibility
      createdAt: Date
      updatedAt: Date
    }, ExtArgs["result"]["profileData"]>
    composites: {}
  }

  type ProfileDataGetPayload<S extends boolean | null | undefined | ProfileDataDefaultArgs> = $Result.GetResult<Prisma.$ProfileDataPayload, S>

  type ProfileDataCountArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> =
    Omit<ProfileDataFindManyArgs, 'select' | 'include' | 'distinct' | 'omit'> & {
      select?: ProfileDataCountAggregateInputType | true
    }

  export interface ProfileDataDelegate<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs, GlobalOmitOptions = {}> {
    [K: symbol]: { types: Prisma.TypeMap<ExtArgs>['model']['ProfileData'], meta: { name: 'ProfileData' } }
    /**
     * Find zero or one ProfileData that matches the filter.
     * @param {ProfileDataFindUniqueArgs} args - Arguments to find a ProfileData
     * @example
     * // Get one ProfileData
     * const profileData = await prisma.profileData.findUnique({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findUnique<T extends ProfileDataFindUniqueArgs>(args: SelectSubset<T, ProfileDataFindUniqueArgs<ExtArgs>>): Prisma__ProfileDataClient<$Result.GetResult<Prisma.$ProfileDataPayload<ExtArgs>, T, "findUnique", GlobalOmitOptions> | null, null, ExtArgs, GlobalOmitOptions>

    /**
     * Find one ProfileData that matches the filter or throw an error with `error.code='P2025'`
     * if no matches were found.
     * @param {ProfileDataFindUniqueOrThrowArgs} args - Arguments to find a ProfileData
     * @example
     * // Get one ProfileData
     * const profileData = await prisma.profileData.findUniqueOrThrow({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findUniqueOrThrow<T extends ProfileDataFindUniqueOrThrowArgs>(args: SelectSubset<T, ProfileDataFindUniqueOrThrowArgs<ExtArgs>>): Prisma__ProfileDataClient<$Result.GetResult<Prisma.$ProfileDataPayload<ExtArgs>, T, "findUniqueOrThrow", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Find the first ProfileData that matches the filter.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {ProfileDataFindFirstArgs} args - Arguments to find a ProfileData
     * @example
     * // Get one ProfileData
     * const profileData = await prisma.profileData.findFirst({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findFirst<T extends ProfileDataFindFirstArgs>(args?: SelectSubset<T, ProfileDataFindFirstArgs<ExtArgs>>): Prisma__ProfileDataClient<$Result.GetResult<Prisma.$ProfileDataPayload<ExtArgs>, T, "findFirst", GlobalOmitOptions> | null, null, ExtArgs, GlobalOmitOptions>

    /**
     * Find the first ProfileData that matches the filter or
     * throw `PrismaKnownClientError` with `P2025` code if no matches were found.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {ProfileDataFindFirstOrThrowArgs} args - Arguments to find a ProfileData
     * @example
     * // Get one ProfileData
     * const profileData = await prisma.profileData.findFirstOrThrow({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findFirstOrThrow<T extends ProfileDataFindFirstOrThrowArgs>(args?: SelectSubset<T, ProfileDataFindFirstOrThrowArgs<ExtArgs>>): Prisma__ProfileDataClient<$Result.GetResult<Prisma.$ProfileDataPayload<ExtArgs>, T, "findFirstOrThrow", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Find zero or more ProfileData that matches the filter.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {ProfileDataFindManyArgs} args - Arguments to filter and select certain fields only.
     * @example
     * // Get all ProfileData
     * const profileData = await prisma.profileData.findMany()
     * 
     * // Get first 10 ProfileData
     * const profileData = await prisma.profileData.findMany({ take: 10 })
     * 
     * // Only select the `id`
     * const profileDataWithIdOnly = await prisma.profileData.findMany({ select: { id: true } })
     * 
     */
    findMany<T extends ProfileDataFindManyArgs>(args?: SelectSubset<T, ProfileDataFindManyArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$ProfileDataPayload<ExtArgs>, T, "findMany", GlobalOmitOptions>>

    /**
     * Create a ProfileData.
     * @param {ProfileDataCreateArgs} args - Arguments to create a ProfileData.
     * @example
     * // Create one ProfileData
     * const ProfileData = await prisma.profileData.create({
     *   data: {
     *     // ... data to create a ProfileData
     *   }
     * })
     * 
     */
    create<T extends ProfileDataCreateArgs>(args: SelectSubset<T, ProfileDataCreateArgs<ExtArgs>>): Prisma__ProfileDataClient<$Result.GetResult<Prisma.$ProfileDataPayload<ExtArgs>, T, "create", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Create many ProfileData.
     * @param {ProfileDataCreateManyArgs} args - Arguments to create many ProfileData.
     * @example
     * // Create many ProfileData
     * const profileData = await prisma.profileData.createMany({
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     *     
     */
    createMany<T extends ProfileDataCreateManyArgs>(args?: SelectSubset<T, ProfileDataCreateManyArgs<ExtArgs>>): Prisma.PrismaPromise<BatchPayload>

    /**
     * Create many ProfileData and returns the data saved in the database.
     * @param {ProfileDataCreateManyAndReturnArgs} args - Arguments to create many ProfileData.
     * @example
     * // Create many ProfileData
     * const profileData = await prisma.profileData.createManyAndReturn({
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * 
     * // Create many ProfileData and only return the `id`
     * const profileDataWithIdOnly = await prisma.profileData.createManyAndReturn({
     *   select: { id: true },
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * 
     */
    createManyAndReturn<T extends ProfileDataCreateManyAndReturnArgs>(args?: SelectSubset<T, ProfileDataCreateManyAndReturnArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$ProfileDataPayload<ExtArgs>, T, "createManyAndReturn", GlobalOmitOptions>>

    /**
     * Delete a ProfileData.
     * @param {ProfileDataDeleteArgs} args - Arguments to delete one ProfileData.
     * @example
     * // Delete one ProfileData
     * const ProfileData = await prisma.profileData.delete({
     *   where: {
     *     // ... filter to delete one ProfileData
     *   }
     * })
     * 
     */
    delete<T extends ProfileDataDeleteArgs>(args: SelectSubset<T, ProfileDataDeleteArgs<ExtArgs>>): Prisma__ProfileDataClient<$Result.GetResult<Prisma.$ProfileDataPayload<ExtArgs>, T, "delete", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Update one ProfileData.
     * @param {ProfileDataUpdateArgs} args - Arguments to update one ProfileData.
     * @example
     * // Update one ProfileData
     * const profileData = await prisma.profileData.update({
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: {
     *     // ... provide data here
     *   }
     * })
     * 
     */
    update<T extends ProfileDataUpdateArgs>(args: SelectSubset<T, ProfileDataUpdateArgs<ExtArgs>>): Prisma__ProfileDataClient<$Result.GetResult<Prisma.$ProfileDataPayload<ExtArgs>, T, "update", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Delete zero or more ProfileData.
     * @param {ProfileDataDeleteManyArgs} args - Arguments to filter ProfileData to delete.
     * @example
     * // Delete a few ProfileData
     * const { count } = await prisma.profileData.deleteMany({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     * 
     */
    deleteMany<T extends ProfileDataDeleteManyArgs>(args?: SelectSubset<T, ProfileDataDeleteManyArgs<ExtArgs>>): Prisma.PrismaPromise<BatchPayload>

    /**
     * Update zero or more ProfileData.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {ProfileDataUpdateManyArgs} args - Arguments to update one or more rows.
     * @example
     * // Update many ProfileData
     * const profileData = await prisma.profileData.updateMany({
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: {
     *     // ... provide data here
     *   }
     * })
     * 
     */
    updateMany<T extends ProfileDataUpdateManyArgs>(args: SelectSubset<T, ProfileDataUpdateManyArgs<ExtArgs>>): Prisma.PrismaPromise<BatchPayload>

    /**
     * Update zero or more ProfileData and returns the data updated in the database.
     * @param {ProfileDataUpdateManyAndReturnArgs} args - Arguments to update many ProfileData.
     * @example
     * // Update many ProfileData
     * const profileData = await prisma.profileData.updateManyAndReturn({
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * 
     * // Update zero or more ProfileData and only return the `id`
     * const profileDataWithIdOnly = await prisma.profileData.updateManyAndReturn({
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
    updateManyAndReturn<T extends ProfileDataUpdateManyAndReturnArgs>(args: SelectSubset<T, ProfileDataUpdateManyAndReturnArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$ProfileDataPayload<ExtArgs>, T, "updateManyAndReturn", GlobalOmitOptions>>

    /**
     * Create or update one ProfileData.
     * @param {ProfileDataUpsertArgs} args - Arguments to update or create a ProfileData.
     * @example
     * // Update or create a ProfileData
     * const profileData = await prisma.profileData.upsert({
     *   create: {
     *     // ... data to create a ProfileData
     *   },
     *   update: {
     *     // ... in case it already exists, update
     *   },
     *   where: {
     *     // ... the filter for the ProfileData we want to update
     *   }
     * })
     */
    upsert<T extends ProfileDataUpsertArgs>(args: SelectSubset<T, ProfileDataUpsertArgs<ExtArgs>>): Prisma__ProfileDataClient<$Result.GetResult<Prisma.$ProfileDataPayload<ExtArgs>, T, "upsert", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>


    /**
     * Count the number of ProfileData.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {ProfileDataCountArgs} args - Arguments to filter ProfileData to count.
     * @example
     * // Count the number of ProfileData
     * const count = await prisma.profileData.count({
     *   where: {
     *     // ... the filter for the ProfileData we want to count
     *   }
     * })
    **/
    count<T extends ProfileDataCountArgs>(
      args?: Subset<T, ProfileDataCountArgs>,
    ): Prisma.PrismaPromise<
      T extends $Utils.Record<'select', any>
        ? T['select'] extends true
          ? number
          : GetScalarType<T['select'], ProfileDataCountAggregateOutputType>
        : number
    >

    /**
     * Allows you to perform aggregations operations on a ProfileData.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {ProfileDataAggregateArgs} args - Select which aggregations you would like to apply and on what fields.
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
    aggregate<T extends ProfileDataAggregateArgs>(args: Subset<T, ProfileDataAggregateArgs>): Prisma.PrismaPromise<GetProfileDataAggregateType<T>>

    /**
     * Group by ProfileData.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {ProfileDataGroupByArgs} args - Group by arguments.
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
      T extends ProfileDataGroupByArgs,
      HasSelectOrTake extends Or<
        Extends<'skip', Keys<T>>,
        Extends<'take', Keys<T>>
      >,
      OrderByArg extends True extends HasSelectOrTake
        ? { orderBy: ProfileDataGroupByArgs['orderBy'] }
        : { orderBy?: ProfileDataGroupByArgs['orderBy'] },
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
    >(args: SubsetIntersection<T, ProfileDataGroupByArgs, OrderByArg> & InputErrors): {} extends InputErrors ? GetProfileDataGroupByPayload<T> : Prisma.PrismaPromise<InputErrors>
  /**
   * Fields of the ProfileData model
   */
  readonly fields: ProfileDataFieldRefs;
  }

  /**
   * The delegate class that acts as a "Promise-like" for ProfileData.
   * Why is this prefixed with `Prisma__`?
   * Because we want to prevent naming conflicts as mentioned in
   * https://github.com/prisma/prisma-client-js/issues/707
   */
  export interface Prisma__ProfileDataClient<T, Null = never, ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs, GlobalOmitOptions = {}> extends Prisma.PrismaPromise<T> {
    readonly [Symbol.toStringTag]: "PrismaPromise"
    createdBy<T extends UserDefaultArgs<ExtArgs> = {}>(args?: Subset<T, UserDefaultArgs<ExtArgs>>): Prisma__UserClient<$Result.GetResult<Prisma.$UserPayload<ExtArgs>, T, "findUniqueOrThrow", GlobalOmitOptions> | Null, Null, ExtArgs, GlobalOmitOptions>
    organization<T extends ProfileData$organizationArgs<ExtArgs> = {}>(args?: Subset<T, ProfileData$organizationArgs<ExtArgs>>): Prisma__OrganizationClient<$Result.GetResult<Prisma.$OrganizationPayload<ExtArgs>, T, "findUniqueOrThrow", GlobalOmitOptions> | null, null, ExtArgs, GlobalOmitOptions>
    employee<T extends ProfileData$employeeArgs<ExtArgs> = {}>(args?: Subset<T, ProfileData$employeeArgs<ExtArgs>>): Prisma__EmployeeClient<$Result.GetResult<Prisma.$EmployeePayload<ExtArgs>, T, "findUniqueOrThrow", GlobalOmitOptions> | null, null, ExtArgs, GlobalOmitOptions>
    links<T extends ProfileData$linksArgs<ExtArgs> = {}>(args?: Subset<T, ProfileData$linksArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$ResumeLinkPayload<ExtArgs>, T, "findMany", GlobalOmitOptions> | Null>
    jobs<T extends ProfileData$jobsArgs<ExtArgs> = {}>(args?: Subset<T, ProfileData$jobsArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$JobPayload<ExtArgs>, T, "findMany", GlobalOmitOptions> | Null>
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
   * Fields of the ProfileData model
   */
  interface ProfileDataFieldRefs {
    readonly id: FieldRef<"ProfileData", 'String'>
    readonly title: FieldRef<"ProfileData", 'String'>
    readonly project: FieldRef<"ProfileData", 'String'>
    readonly content: FieldRef<"ProfileData", 'Json'>
    readonly createdById: FieldRef<"ProfileData", 'String'>
    readonly organizationId: FieldRef<"ProfileData", 'String'>
    readonly employeeId: FieldRef<"ProfileData", 'String'>
    readonly visibility: FieldRef<"ProfileData", 'ProfileVisibility'>
    readonly createdAt: FieldRef<"ProfileData", 'DateTime'>
    readonly updatedAt: FieldRef<"ProfileData", 'DateTime'>
  }
    

  // Custom InputTypes
  /**
   * ProfileData findUnique
   */
  export type ProfileDataFindUniqueArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the ProfileData
     */
    select?: ProfileDataSelect<ExtArgs> | null
    /**
     * Omit specific fields from the ProfileData
     */
    omit?: ProfileDataOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: ProfileDataInclude<ExtArgs> | null
    /**
     * Filter, which ProfileData to fetch.
     */
    where: ProfileDataWhereUniqueInput
  }

  /**
   * ProfileData findUniqueOrThrow
   */
  export type ProfileDataFindUniqueOrThrowArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the ProfileData
     */
    select?: ProfileDataSelect<ExtArgs> | null
    /**
     * Omit specific fields from the ProfileData
     */
    omit?: ProfileDataOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: ProfileDataInclude<ExtArgs> | null
    /**
     * Filter, which ProfileData to fetch.
     */
    where: ProfileDataWhereUniqueInput
  }

  /**
   * ProfileData findFirst
   */
  export type ProfileDataFindFirstArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the ProfileData
     */
    select?: ProfileDataSelect<ExtArgs> | null
    /**
     * Omit specific fields from the ProfileData
     */
    omit?: ProfileDataOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: ProfileDataInclude<ExtArgs> | null
    /**
     * Filter, which ProfileData to fetch.
     */
    where?: ProfileDataWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of ProfileData to fetch.
     */
    orderBy?: ProfileDataOrderByWithRelationInput | ProfileDataOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for searching for ProfileData.
     */
    cursor?: ProfileDataWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` ProfileData from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` ProfileData.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/distinct Distinct Docs}
     * 
     * Filter by unique combinations of ProfileData.
     */
    distinct?: ProfileDataScalarFieldEnum | ProfileDataScalarFieldEnum[]
  }

  /**
   * ProfileData findFirstOrThrow
   */
  export type ProfileDataFindFirstOrThrowArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the ProfileData
     */
    select?: ProfileDataSelect<ExtArgs> | null
    /**
     * Omit specific fields from the ProfileData
     */
    omit?: ProfileDataOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: ProfileDataInclude<ExtArgs> | null
    /**
     * Filter, which ProfileData to fetch.
     */
    where?: ProfileDataWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of ProfileData to fetch.
     */
    orderBy?: ProfileDataOrderByWithRelationInput | ProfileDataOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for searching for ProfileData.
     */
    cursor?: ProfileDataWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` ProfileData from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` ProfileData.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/distinct Distinct Docs}
     * 
     * Filter by unique combinations of ProfileData.
     */
    distinct?: ProfileDataScalarFieldEnum | ProfileDataScalarFieldEnum[]
  }

  /**
   * ProfileData findMany
   */
  export type ProfileDataFindManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the ProfileData
     */
    select?: ProfileDataSelect<ExtArgs> | null
    /**
     * Omit specific fields from the ProfileData
     */
    omit?: ProfileDataOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: ProfileDataInclude<ExtArgs> | null
    /**
     * Filter, which ProfileData to fetch.
     */
    where?: ProfileDataWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of ProfileData to fetch.
     */
    orderBy?: ProfileDataOrderByWithRelationInput | ProfileDataOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for listing ProfileData.
     */
    cursor?: ProfileDataWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` ProfileData from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` ProfileData.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/distinct Distinct Docs}
     * 
     * Filter by unique combinations of ProfileData.
     */
    distinct?: ProfileDataScalarFieldEnum | ProfileDataScalarFieldEnum[]
  }

  /**
   * ProfileData create
   */
  export type ProfileDataCreateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the ProfileData
     */
    select?: ProfileDataSelect<ExtArgs> | null
    /**
     * Omit specific fields from the ProfileData
     */
    omit?: ProfileDataOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: ProfileDataInclude<ExtArgs> | null
    /**
     * The data needed to create a ProfileData.
     */
    data: XOR<ProfileDataCreateInput, ProfileDataUncheckedCreateInput>
  }

  /**
   * ProfileData createMany
   */
  export type ProfileDataCreateManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * The data used to create many ProfileData.
     */
    data: ProfileDataCreateManyInput | ProfileDataCreateManyInput[]
    skipDuplicates?: boolean
  }

  /**
   * ProfileData createManyAndReturn
   */
  export type ProfileDataCreateManyAndReturnArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the ProfileData
     */
    select?: ProfileDataSelectCreateManyAndReturn<ExtArgs> | null
    /**
     * Omit specific fields from the ProfileData
     */
    omit?: ProfileDataOmit<ExtArgs> | null
    /**
     * The data used to create many ProfileData.
     */
    data: ProfileDataCreateManyInput | ProfileDataCreateManyInput[]
    skipDuplicates?: boolean
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: ProfileDataIncludeCreateManyAndReturn<ExtArgs> | null
  }

  /**
   * ProfileData update
   */
  export type ProfileDataUpdateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the ProfileData
     */
    select?: ProfileDataSelect<ExtArgs> | null
    /**
     * Omit specific fields from the ProfileData
     */
    omit?: ProfileDataOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: ProfileDataInclude<ExtArgs> | null
    /**
     * The data needed to update a ProfileData.
     */
    data: XOR<ProfileDataUpdateInput, ProfileDataUncheckedUpdateInput>
    /**
     * Choose, which ProfileData to update.
     */
    where: ProfileDataWhereUniqueInput
  }

  /**
   * ProfileData updateMany
   */
  export type ProfileDataUpdateManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * The data used to update ProfileData.
     */
    data: XOR<ProfileDataUpdateManyMutationInput, ProfileDataUncheckedUpdateManyInput>
    /**
     * Filter which ProfileData to update
     */
    where?: ProfileDataWhereInput
    /**
     * Limit how many ProfileData to update.
     */
    limit?: number
  }

  /**
   * ProfileData updateManyAndReturn
   */
  export type ProfileDataUpdateManyAndReturnArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the ProfileData
     */
    select?: ProfileDataSelectUpdateManyAndReturn<ExtArgs> | null
    /**
     * Omit specific fields from the ProfileData
     */
    omit?: ProfileDataOmit<ExtArgs> | null
    /**
     * The data used to update ProfileData.
     */
    data: XOR<ProfileDataUpdateManyMutationInput, ProfileDataUncheckedUpdateManyInput>
    /**
     * Filter which ProfileData to update
     */
    where?: ProfileDataWhereInput
    /**
     * Limit how many ProfileData to update.
     */
    limit?: number
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: ProfileDataIncludeUpdateManyAndReturn<ExtArgs> | null
  }

  /**
   * ProfileData upsert
   */
  export type ProfileDataUpsertArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the ProfileData
     */
    select?: ProfileDataSelect<ExtArgs> | null
    /**
     * Omit specific fields from the ProfileData
     */
    omit?: ProfileDataOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: ProfileDataInclude<ExtArgs> | null
    /**
     * The filter to search for the ProfileData to update in case it exists.
     */
    where: ProfileDataWhereUniqueInput
    /**
     * In case the ProfileData found by the `where` argument doesn't exist, create a new ProfileData with this data.
     */
    create: XOR<ProfileDataCreateInput, ProfileDataUncheckedCreateInput>
    /**
     * In case the ProfileData was found with the provided `where` argument, update it with this data.
     */
    update: XOR<ProfileDataUpdateInput, ProfileDataUncheckedUpdateInput>
  }

  /**
   * ProfileData delete
   */
  export type ProfileDataDeleteArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the ProfileData
     */
    select?: ProfileDataSelect<ExtArgs> | null
    /**
     * Omit specific fields from the ProfileData
     */
    omit?: ProfileDataOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: ProfileDataInclude<ExtArgs> | null
    /**
     * Filter which ProfileData to delete.
     */
    where: ProfileDataWhereUniqueInput
  }

  /**
   * ProfileData deleteMany
   */
  export type ProfileDataDeleteManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Filter which ProfileData to delete
     */
    where?: ProfileDataWhereInput
    /**
     * Limit how many ProfileData to delete.
     */
    limit?: number
  }

  /**
   * ProfileData.organization
   */
  export type ProfileData$organizationArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Organization
     */
    select?: OrganizationSelect<ExtArgs> | null
    /**
     * Omit specific fields from the Organization
     */
    omit?: OrganizationOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: OrganizationInclude<ExtArgs> | null
    where?: OrganizationWhereInput
  }

  /**
   * ProfileData.employee
   */
  export type ProfileData$employeeArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Employee
     */
    select?: EmployeeSelect<ExtArgs> | null
    /**
     * Omit specific fields from the Employee
     */
    omit?: EmployeeOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: EmployeeInclude<ExtArgs> | null
    where?: EmployeeWhereInput
  }

  /**
   * ProfileData.links
   */
  export type ProfileData$linksArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the ResumeLink
     */
    select?: ResumeLinkSelect<ExtArgs> | null
    /**
     * Omit specific fields from the ResumeLink
     */
    omit?: ResumeLinkOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: ResumeLinkInclude<ExtArgs> | null
    where?: ResumeLinkWhereInput
    orderBy?: ResumeLinkOrderByWithRelationInput | ResumeLinkOrderByWithRelationInput[]
    cursor?: ResumeLinkWhereUniqueInput
    take?: number
    skip?: number
    distinct?: ResumeLinkScalarFieldEnum | ResumeLinkScalarFieldEnum[]
  }

  /**
   * ProfileData.jobs
   */
  export type ProfileData$jobsArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Job
     */
    select?: JobSelect<ExtArgs> | null
    /**
     * Omit specific fields from the Job
     */
    omit?: JobOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: JobInclude<ExtArgs> | null
    where?: JobWhereInput
    orderBy?: JobOrderByWithRelationInput | JobOrderByWithRelationInput[]
    cursor?: JobWhereUniqueInput
    take?: number
    skip?: number
    distinct?: JobScalarFieldEnum | JobScalarFieldEnum[]
  }

  /**
   * ProfileData without action
   */
  export type ProfileDataDefaultArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the ProfileData
     */
    select?: ProfileDataSelect<ExtArgs> | null
    /**
     * Omit specific fields from the ProfileData
     */
    omit?: ProfileDataOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: ProfileDataInclude<ExtArgs> | null
  }


  /**
   * Model ResumeLink
   */

  export type AggregateResumeLink = {
    _count: ResumeLinkCountAggregateOutputType | null
    _min: ResumeLinkMinAggregateOutputType | null
    _max: ResumeLinkMaxAggregateOutputType | null
  }

  export type ResumeLinkMinAggregateOutputType = {
    id: string | null
    code: string | null
    profileDataId: string | null
    anonymous: boolean | null
    alias: string | null
    access: $Enums.LinkAccess | null
    templateId: string | null
    createdById: string | null
    createdAt: Date | null
    updatedAt: Date | null
  }

  export type ResumeLinkMaxAggregateOutputType = {
    id: string | null
    code: string | null
    profileDataId: string | null
    anonymous: boolean | null
    alias: string | null
    access: $Enums.LinkAccess | null
    templateId: string | null
    createdById: string | null
    createdAt: Date | null
    updatedAt: Date | null
  }

  export type ResumeLinkCountAggregateOutputType = {
    id: number
    code: number
    profileDataId: number
    hidden: number
    anonymous: number
    alias: number
    access: number
    templateId: number
    settings: number
    createdById: number
    createdAt: number
    updatedAt: number
    _all: number
  }


  export type ResumeLinkMinAggregateInputType = {
    id?: true
    code?: true
    profileDataId?: true
    anonymous?: true
    alias?: true
    access?: true
    templateId?: true
    createdById?: true
    createdAt?: true
    updatedAt?: true
  }

  export type ResumeLinkMaxAggregateInputType = {
    id?: true
    code?: true
    profileDataId?: true
    anonymous?: true
    alias?: true
    access?: true
    templateId?: true
    createdById?: true
    createdAt?: true
    updatedAt?: true
  }

  export type ResumeLinkCountAggregateInputType = {
    id?: true
    code?: true
    profileDataId?: true
    hidden?: true
    anonymous?: true
    alias?: true
    access?: true
    templateId?: true
    settings?: true
    createdById?: true
    createdAt?: true
    updatedAt?: true
    _all?: true
  }

  export type ResumeLinkAggregateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Filter which ResumeLink to aggregate.
     */
    where?: ResumeLinkWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of ResumeLinks to fetch.
     */
    orderBy?: ResumeLinkOrderByWithRelationInput | ResumeLinkOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the start position
     */
    cursor?: ResumeLinkWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` ResumeLinks from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` ResumeLinks.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Count returned ResumeLinks
    **/
    _count?: true | ResumeLinkCountAggregateInputType
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Select which fields to find the minimum value
    **/
    _min?: ResumeLinkMinAggregateInputType
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Select which fields to find the maximum value
    **/
    _max?: ResumeLinkMaxAggregateInputType
  }

  export type GetResumeLinkAggregateType<T extends ResumeLinkAggregateArgs> = {
        [P in keyof T & keyof AggregateResumeLink]: P extends '_count' | 'count'
      ? T[P] extends true
        ? number
        : GetScalarType<T[P], AggregateResumeLink[P]>
      : GetScalarType<T[P], AggregateResumeLink[P]>
  }




  export type ResumeLinkGroupByArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    where?: ResumeLinkWhereInput
    orderBy?: ResumeLinkOrderByWithAggregationInput | ResumeLinkOrderByWithAggregationInput[]
    by: ResumeLinkScalarFieldEnum[] | ResumeLinkScalarFieldEnum
    having?: ResumeLinkScalarWhereWithAggregatesInput
    take?: number
    skip?: number
    _count?: ResumeLinkCountAggregateInputType | true
    _min?: ResumeLinkMinAggregateInputType
    _max?: ResumeLinkMaxAggregateInputType
  }

  export type ResumeLinkGroupByOutputType = {
    id: string
    code: string
    profileDataId: string
    hidden: string[]
    anonymous: boolean
    alias: string
    access: $Enums.LinkAccess
    templateId: string
    settings: JsonValue
    createdById: string
    createdAt: Date
    updatedAt: Date
    _count: ResumeLinkCountAggregateOutputType | null
    _min: ResumeLinkMinAggregateOutputType | null
    _max: ResumeLinkMaxAggregateOutputType | null
  }

  type GetResumeLinkGroupByPayload<T extends ResumeLinkGroupByArgs> = Prisma.PrismaPromise<
    Array<
      PickEnumerable<ResumeLinkGroupByOutputType, T['by']> &
        {
          [P in ((keyof T) & (keyof ResumeLinkGroupByOutputType))]: P extends '_count'
            ? T[P] extends boolean
              ? number
              : GetScalarType<T[P], ResumeLinkGroupByOutputType[P]>
            : GetScalarType<T[P], ResumeLinkGroupByOutputType[P]>
        }
      >
    >


  export type ResumeLinkSelect<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetSelect<{
    id?: boolean
    code?: boolean
    profileDataId?: boolean
    hidden?: boolean
    anonymous?: boolean
    alias?: boolean
    access?: boolean
    templateId?: boolean
    settings?: boolean
    createdById?: boolean
    createdAt?: boolean
    updatedAt?: boolean
    createdBy?: boolean | UserDefaultArgs<ExtArgs>
    profileData?: boolean | ProfileDataDefaultArgs<ExtArgs>
    tickets?: boolean | ResumeLink$ticketsArgs<ExtArgs>
    jobs?: boolean | ResumeLink$jobsArgs<ExtArgs>
    _count?: boolean | ResumeLinkCountOutputTypeDefaultArgs<ExtArgs>
  }, ExtArgs["result"]["resumeLink"]>

  export type ResumeLinkSelectCreateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetSelect<{
    id?: boolean
    code?: boolean
    profileDataId?: boolean
    hidden?: boolean
    anonymous?: boolean
    alias?: boolean
    access?: boolean
    templateId?: boolean
    settings?: boolean
    createdById?: boolean
    createdAt?: boolean
    updatedAt?: boolean
    createdBy?: boolean | UserDefaultArgs<ExtArgs>
    profileData?: boolean | ProfileDataDefaultArgs<ExtArgs>
  }, ExtArgs["result"]["resumeLink"]>

  export type ResumeLinkSelectUpdateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetSelect<{
    id?: boolean
    code?: boolean
    profileDataId?: boolean
    hidden?: boolean
    anonymous?: boolean
    alias?: boolean
    access?: boolean
    templateId?: boolean
    settings?: boolean
    createdById?: boolean
    createdAt?: boolean
    updatedAt?: boolean
    createdBy?: boolean | UserDefaultArgs<ExtArgs>
    profileData?: boolean | ProfileDataDefaultArgs<ExtArgs>
  }, ExtArgs["result"]["resumeLink"]>

  export type ResumeLinkSelectScalar = {
    id?: boolean
    code?: boolean
    profileDataId?: boolean
    hidden?: boolean
    anonymous?: boolean
    alias?: boolean
    access?: boolean
    templateId?: boolean
    settings?: boolean
    createdById?: boolean
    createdAt?: boolean
    updatedAt?: boolean
  }

  export type ResumeLinkOmit<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetOmit<"id" | "code" | "profileDataId" | "hidden" | "anonymous" | "alias" | "access" | "templateId" | "settings" | "createdById" | "createdAt" | "updatedAt", ExtArgs["result"]["resumeLink"]>
  export type ResumeLinkInclude<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    createdBy?: boolean | UserDefaultArgs<ExtArgs>
    profileData?: boolean | ProfileDataDefaultArgs<ExtArgs>
    tickets?: boolean | ResumeLink$ticketsArgs<ExtArgs>
    jobs?: boolean | ResumeLink$jobsArgs<ExtArgs>
    _count?: boolean | ResumeLinkCountOutputTypeDefaultArgs<ExtArgs>
  }
  export type ResumeLinkIncludeCreateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    createdBy?: boolean | UserDefaultArgs<ExtArgs>
    profileData?: boolean | ProfileDataDefaultArgs<ExtArgs>
  }
  export type ResumeLinkIncludeUpdateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    createdBy?: boolean | UserDefaultArgs<ExtArgs>
    profileData?: boolean | ProfileDataDefaultArgs<ExtArgs>
  }

  export type $ResumeLinkPayload<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    name: "ResumeLink"
    objects: {
      createdBy: Prisma.$UserPayload<ExtArgs>
      profileData: Prisma.$ProfileDataPayload<ExtArgs>
      tickets: Prisma.$PageTicketPayload<ExtArgs>[]
      jobs: Prisma.$JobPayload<ExtArgs>[]
    }
    scalars: $Extensions.GetPayloadResult<{
      id: string
      /**
       * The secret part of the address, see `newCode`.
       */
      code: string
      /**
       * Deleting the profile closes its links.
       */
      profileDataId: string
      /**
       * What readers do not get, of HIDEABLE_PARTS.
       */
      hidden: string[]
      /**
       * Readers get nothing that names the person, see src/anonymous-resumes. Only
       * of a profile of a company.
       */
      anonymous: boolean
      /**
       * Of an anonymous one: stands instead of the name; empty for the initials.
       */
      alias: string
      access: $Enums.LinkAccess
      templateId: string
      /**
       * Render settings, see ResumeSettingsDto.
       */
      settings: Prisma.JsonValue
      createdById: string
      createdAt: Date
      updatedAt: Date
    }, ExtArgs["result"]["resumeLink"]>
    composites: {}
  }

  type ResumeLinkGetPayload<S extends boolean | null | undefined | ResumeLinkDefaultArgs> = $Result.GetResult<Prisma.$ResumeLinkPayload, S>

  type ResumeLinkCountArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> =
    Omit<ResumeLinkFindManyArgs, 'select' | 'include' | 'distinct' | 'omit'> & {
      select?: ResumeLinkCountAggregateInputType | true
    }

  export interface ResumeLinkDelegate<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs, GlobalOmitOptions = {}> {
    [K: symbol]: { types: Prisma.TypeMap<ExtArgs>['model']['ResumeLink'], meta: { name: 'ResumeLink' } }
    /**
     * Find zero or one ResumeLink that matches the filter.
     * @param {ResumeLinkFindUniqueArgs} args - Arguments to find a ResumeLink
     * @example
     * // Get one ResumeLink
     * const resumeLink = await prisma.resumeLink.findUnique({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findUnique<T extends ResumeLinkFindUniqueArgs>(args: SelectSubset<T, ResumeLinkFindUniqueArgs<ExtArgs>>): Prisma__ResumeLinkClient<$Result.GetResult<Prisma.$ResumeLinkPayload<ExtArgs>, T, "findUnique", GlobalOmitOptions> | null, null, ExtArgs, GlobalOmitOptions>

    /**
     * Find one ResumeLink that matches the filter or throw an error with `error.code='P2025'`
     * if no matches were found.
     * @param {ResumeLinkFindUniqueOrThrowArgs} args - Arguments to find a ResumeLink
     * @example
     * // Get one ResumeLink
     * const resumeLink = await prisma.resumeLink.findUniqueOrThrow({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findUniqueOrThrow<T extends ResumeLinkFindUniqueOrThrowArgs>(args: SelectSubset<T, ResumeLinkFindUniqueOrThrowArgs<ExtArgs>>): Prisma__ResumeLinkClient<$Result.GetResult<Prisma.$ResumeLinkPayload<ExtArgs>, T, "findUniqueOrThrow", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Find the first ResumeLink that matches the filter.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {ResumeLinkFindFirstArgs} args - Arguments to find a ResumeLink
     * @example
     * // Get one ResumeLink
     * const resumeLink = await prisma.resumeLink.findFirst({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findFirst<T extends ResumeLinkFindFirstArgs>(args?: SelectSubset<T, ResumeLinkFindFirstArgs<ExtArgs>>): Prisma__ResumeLinkClient<$Result.GetResult<Prisma.$ResumeLinkPayload<ExtArgs>, T, "findFirst", GlobalOmitOptions> | null, null, ExtArgs, GlobalOmitOptions>

    /**
     * Find the first ResumeLink that matches the filter or
     * throw `PrismaKnownClientError` with `P2025` code if no matches were found.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {ResumeLinkFindFirstOrThrowArgs} args - Arguments to find a ResumeLink
     * @example
     * // Get one ResumeLink
     * const resumeLink = await prisma.resumeLink.findFirstOrThrow({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findFirstOrThrow<T extends ResumeLinkFindFirstOrThrowArgs>(args?: SelectSubset<T, ResumeLinkFindFirstOrThrowArgs<ExtArgs>>): Prisma__ResumeLinkClient<$Result.GetResult<Prisma.$ResumeLinkPayload<ExtArgs>, T, "findFirstOrThrow", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Find zero or more ResumeLinks that matches the filter.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {ResumeLinkFindManyArgs} args - Arguments to filter and select certain fields only.
     * @example
     * // Get all ResumeLinks
     * const resumeLinks = await prisma.resumeLink.findMany()
     * 
     * // Get first 10 ResumeLinks
     * const resumeLinks = await prisma.resumeLink.findMany({ take: 10 })
     * 
     * // Only select the `id`
     * const resumeLinkWithIdOnly = await prisma.resumeLink.findMany({ select: { id: true } })
     * 
     */
    findMany<T extends ResumeLinkFindManyArgs>(args?: SelectSubset<T, ResumeLinkFindManyArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$ResumeLinkPayload<ExtArgs>, T, "findMany", GlobalOmitOptions>>

    /**
     * Create a ResumeLink.
     * @param {ResumeLinkCreateArgs} args - Arguments to create a ResumeLink.
     * @example
     * // Create one ResumeLink
     * const ResumeLink = await prisma.resumeLink.create({
     *   data: {
     *     // ... data to create a ResumeLink
     *   }
     * })
     * 
     */
    create<T extends ResumeLinkCreateArgs>(args: SelectSubset<T, ResumeLinkCreateArgs<ExtArgs>>): Prisma__ResumeLinkClient<$Result.GetResult<Prisma.$ResumeLinkPayload<ExtArgs>, T, "create", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Create many ResumeLinks.
     * @param {ResumeLinkCreateManyArgs} args - Arguments to create many ResumeLinks.
     * @example
     * // Create many ResumeLinks
     * const resumeLink = await prisma.resumeLink.createMany({
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     *     
     */
    createMany<T extends ResumeLinkCreateManyArgs>(args?: SelectSubset<T, ResumeLinkCreateManyArgs<ExtArgs>>): Prisma.PrismaPromise<BatchPayload>

    /**
     * Create many ResumeLinks and returns the data saved in the database.
     * @param {ResumeLinkCreateManyAndReturnArgs} args - Arguments to create many ResumeLinks.
     * @example
     * // Create many ResumeLinks
     * const resumeLink = await prisma.resumeLink.createManyAndReturn({
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * 
     * // Create many ResumeLinks and only return the `id`
     * const resumeLinkWithIdOnly = await prisma.resumeLink.createManyAndReturn({
     *   select: { id: true },
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * 
     */
    createManyAndReturn<T extends ResumeLinkCreateManyAndReturnArgs>(args?: SelectSubset<T, ResumeLinkCreateManyAndReturnArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$ResumeLinkPayload<ExtArgs>, T, "createManyAndReturn", GlobalOmitOptions>>

    /**
     * Delete a ResumeLink.
     * @param {ResumeLinkDeleteArgs} args - Arguments to delete one ResumeLink.
     * @example
     * // Delete one ResumeLink
     * const ResumeLink = await prisma.resumeLink.delete({
     *   where: {
     *     // ... filter to delete one ResumeLink
     *   }
     * })
     * 
     */
    delete<T extends ResumeLinkDeleteArgs>(args: SelectSubset<T, ResumeLinkDeleteArgs<ExtArgs>>): Prisma__ResumeLinkClient<$Result.GetResult<Prisma.$ResumeLinkPayload<ExtArgs>, T, "delete", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Update one ResumeLink.
     * @param {ResumeLinkUpdateArgs} args - Arguments to update one ResumeLink.
     * @example
     * // Update one ResumeLink
     * const resumeLink = await prisma.resumeLink.update({
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: {
     *     // ... provide data here
     *   }
     * })
     * 
     */
    update<T extends ResumeLinkUpdateArgs>(args: SelectSubset<T, ResumeLinkUpdateArgs<ExtArgs>>): Prisma__ResumeLinkClient<$Result.GetResult<Prisma.$ResumeLinkPayload<ExtArgs>, T, "update", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Delete zero or more ResumeLinks.
     * @param {ResumeLinkDeleteManyArgs} args - Arguments to filter ResumeLinks to delete.
     * @example
     * // Delete a few ResumeLinks
     * const { count } = await prisma.resumeLink.deleteMany({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     * 
     */
    deleteMany<T extends ResumeLinkDeleteManyArgs>(args?: SelectSubset<T, ResumeLinkDeleteManyArgs<ExtArgs>>): Prisma.PrismaPromise<BatchPayload>

    /**
     * Update zero or more ResumeLinks.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {ResumeLinkUpdateManyArgs} args - Arguments to update one or more rows.
     * @example
     * // Update many ResumeLinks
     * const resumeLink = await prisma.resumeLink.updateMany({
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: {
     *     // ... provide data here
     *   }
     * })
     * 
     */
    updateMany<T extends ResumeLinkUpdateManyArgs>(args: SelectSubset<T, ResumeLinkUpdateManyArgs<ExtArgs>>): Prisma.PrismaPromise<BatchPayload>

    /**
     * Update zero or more ResumeLinks and returns the data updated in the database.
     * @param {ResumeLinkUpdateManyAndReturnArgs} args - Arguments to update many ResumeLinks.
     * @example
     * // Update many ResumeLinks
     * const resumeLink = await prisma.resumeLink.updateManyAndReturn({
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * 
     * // Update zero or more ResumeLinks and only return the `id`
     * const resumeLinkWithIdOnly = await prisma.resumeLink.updateManyAndReturn({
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
    updateManyAndReturn<T extends ResumeLinkUpdateManyAndReturnArgs>(args: SelectSubset<T, ResumeLinkUpdateManyAndReturnArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$ResumeLinkPayload<ExtArgs>, T, "updateManyAndReturn", GlobalOmitOptions>>

    /**
     * Create or update one ResumeLink.
     * @param {ResumeLinkUpsertArgs} args - Arguments to update or create a ResumeLink.
     * @example
     * // Update or create a ResumeLink
     * const resumeLink = await prisma.resumeLink.upsert({
     *   create: {
     *     // ... data to create a ResumeLink
     *   },
     *   update: {
     *     // ... in case it already exists, update
     *   },
     *   where: {
     *     // ... the filter for the ResumeLink we want to update
     *   }
     * })
     */
    upsert<T extends ResumeLinkUpsertArgs>(args: SelectSubset<T, ResumeLinkUpsertArgs<ExtArgs>>): Prisma__ResumeLinkClient<$Result.GetResult<Prisma.$ResumeLinkPayload<ExtArgs>, T, "upsert", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>


    /**
     * Count the number of ResumeLinks.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {ResumeLinkCountArgs} args - Arguments to filter ResumeLinks to count.
     * @example
     * // Count the number of ResumeLinks
     * const count = await prisma.resumeLink.count({
     *   where: {
     *     // ... the filter for the ResumeLinks we want to count
     *   }
     * })
    **/
    count<T extends ResumeLinkCountArgs>(
      args?: Subset<T, ResumeLinkCountArgs>,
    ): Prisma.PrismaPromise<
      T extends $Utils.Record<'select', any>
        ? T['select'] extends true
          ? number
          : GetScalarType<T['select'], ResumeLinkCountAggregateOutputType>
        : number
    >

    /**
     * Allows you to perform aggregations operations on a ResumeLink.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {ResumeLinkAggregateArgs} args - Select which aggregations you would like to apply and on what fields.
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
    aggregate<T extends ResumeLinkAggregateArgs>(args: Subset<T, ResumeLinkAggregateArgs>): Prisma.PrismaPromise<GetResumeLinkAggregateType<T>>

    /**
     * Group by ResumeLink.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {ResumeLinkGroupByArgs} args - Group by arguments.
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
      T extends ResumeLinkGroupByArgs,
      HasSelectOrTake extends Or<
        Extends<'skip', Keys<T>>,
        Extends<'take', Keys<T>>
      >,
      OrderByArg extends True extends HasSelectOrTake
        ? { orderBy: ResumeLinkGroupByArgs['orderBy'] }
        : { orderBy?: ResumeLinkGroupByArgs['orderBy'] },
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
    >(args: SubsetIntersection<T, ResumeLinkGroupByArgs, OrderByArg> & InputErrors): {} extends InputErrors ? GetResumeLinkGroupByPayload<T> : Prisma.PrismaPromise<InputErrors>
  /**
   * Fields of the ResumeLink model
   */
  readonly fields: ResumeLinkFieldRefs;
  }

  /**
   * The delegate class that acts as a "Promise-like" for ResumeLink.
   * Why is this prefixed with `Prisma__`?
   * Because we want to prevent naming conflicts as mentioned in
   * https://github.com/prisma/prisma-client-js/issues/707
   */
  export interface Prisma__ResumeLinkClient<T, Null = never, ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs, GlobalOmitOptions = {}> extends Prisma.PrismaPromise<T> {
    readonly [Symbol.toStringTag]: "PrismaPromise"
    createdBy<T extends UserDefaultArgs<ExtArgs> = {}>(args?: Subset<T, UserDefaultArgs<ExtArgs>>): Prisma__UserClient<$Result.GetResult<Prisma.$UserPayload<ExtArgs>, T, "findUniqueOrThrow", GlobalOmitOptions> | Null, Null, ExtArgs, GlobalOmitOptions>
    profileData<T extends ProfileDataDefaultArgs<ExtArgs> = {}>(args?: Subset<T, ProfileDataDefaultArgs<ExtArgs>>): Prisma__ProfileDataClient<$Result.GetResult<Prisma.$ProfileDataPayload<ExtArgs>, T, "findUniqueOrThrow", GlobalOmitOptions> | Null, Null, ExtArgs, GlobalOmitOptions>
    tickets<T extends ResumeLink$ticketsArgs<ExtArgs> = {}>(args?: Subset<T, ResumeLink$ticketsArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$PageTicketPayload<ExtArgs>, T, "findMany", GlobalOmitOptions> | Null>
    jobs<T extends ResumeLink$jobsArgs<ExtArgs> = {}>(args?: Subset<T, ResumeLink$jobsArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$JobPayload<ExtArgs>, T, "findMany", GlobalOmitOptions> | Null>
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
   * Fields of the ResumeLink model
   */
  interface ResumeLinkFieldRefs {
    readonly id: FieldRef<"ResumeLink", 'String'>
    readonly code: FieldRef<"ResumeLink", 'String'>
    readonly profileDataId: FieldRef<"ResumeLink", 'String'>
    readonly hidden: FieldRef<"ResumeLink", 'String[]'>
    readonly anonymous: FieldRef<"ResumeLink", 'Boolean'>
    readonly alias: FieldRef<"ResumeLink", 'String'>
    readonly access: FieldRef<"ResumeLink", 'LinkAccess'>
    readonly templateId: FieldRef<"ResumeLink", 'String'>
    readonly settings: FieldRef<"ResumeLink", 'Json'>
    readonly createdById: FieldRef<"ResumeLink", 'String'>
    readonly createdAt: FieldRef<"ResumeLink", 'DateTime'>
    readonly updatedAt: FieldRef<"ResumeLink", 'DateTime'>
  }
    

  // Custom InputTypes
  /**
   * ResumeLink findUnique
   */
  export type ResumeLinkFindUniqueArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the ResumeLink
     */
    select?: ResumeLinkSelect<ExtArgs> | null
    /**
     * Omit specific fields from the ResumeLink
     */
    omit?: ResumeLinkOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: ResumeLinkInclude<ExtArgs> | null
    /**
     * Filter, which ResumeLink to fetch.
     */
    where: ResumeLinkWhereUniqueInput
  }

  /**
   * ResumeLink findUniqueOrThrow
   */
  export type ResumeLinkFindUniqueOrThrowArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the ResumeLink
     */
    select?: ResumeLinkSelect<ExtArgs> | null
    /**
     * Omit specific fields from the ResumeLink
     */
    omit?: ResumeLinkOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: ResumeLinkInclude<ExtArgs> | null
    /**
     * Filter, which ResumeLink to fetch.
     */
    where: ResumeLinkWhereUniqueInput
  }

  /**
   * ResumeLink findFirst
   */
  export type ResumeLinkFindFirstArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the ResumeLink
     */
    select?: ResumeLinkSelect<ExtArgs> | null
    /**
     * Omit specific fields from the ResumeLink
     */
    omit?: ResumeLinkOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: ResumeLinkInclude<ExtArgs> | null
    /**
     * Filter, which ResumeLink to fetch.
     */
    where?: ResumeLinkWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of ResumeLinks to fetch.
     */
    orderBy?: ResumeLinkOrderByWithRelationInput | ResumeLinkOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for searching for ResumeLinks.
     */
    cursor?: ResumeLinkWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` ResumeLinks from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` ResumeLinks.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/distinct Distinct Docs}
     * 
     * Filter by unique combinations of ResumeLinks.
     */
    distinct?: ResumeLinkScalarFieldEnum | ResumeLinkScalarFieldEnum[]
  }

  /**
   * ResumeLink findFirstOrThrow
   */
  export type ResumeLinkFindFirstOrThrowArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the ResumeLink
     */
    select?: ResumeLinkSelect<ExtArgs> | null
    /**
     * Omit specific fields from the ResumeLink
     */
    omit?: ResumeLinkOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: ResumeLinkInclude<ExtArgs> | null
    /**
     * Filter, which ResumeLink to fetch.
     */
    where?: ResumeLinkWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of ResumeLinks to fetch.
     */
    orderBy?: ResumeLinkOrderByWithRelationInput | ResumeLinkOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for searching for ResumeLinks.
     */
    cursor?: ResumeLinkWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` ResumeLinks from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` ResumeLinks.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/distinct Distinct Docs}
     * 
     * Filter by unique combinations of ResumeLinks.
     */
    distinct?: ResumeLinkScalarFieldEnum | ResumeLinkScalarFieldEnum[]
  }

  /**
   * ResumeLink findMany
   */
  export type ResumeLinkFindManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the ResumeLink
     */
    select?: ResumeLinkSelect<ExtArgs> | null
    /**
     * Omit specific fields from the ResumeLink
     */
    omit?: ResumeLinkOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: ResumeLinkInclude<ExtArgs> | null
    /**
     * Filter, which ResumeLinks to fetch.
     */
    where?: ResumeLinkWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of ResumeLinks to fetch.
     */
    orderBy?: ResumeLinkOrderByWithRelationInput | ResumeLinkOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for listing ResumeLinks.
     */
    cursor?: ResumeLinkWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` ResumeLinks from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` ResumeLinks.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/distinct Distinct Docs}
     * 
     * Filter by unique combinations of ResumeLinks.
     */
    distinct?: ResumeLinkScalarFieldEnum | ResumeLinkScalarFieldEnum[]
  }

  /**
   * ResumeLink create
   */
  export type ResumeLinkCreateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the ResumeLink
     */
    select?: ResumeLinkSelect<ExtArgs> | null
    /**
     * Omit specific fields from the ResumeLink
     */
    omit?: ResumeLinkOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: ResumeLinkInclude<ExtArgs> | null
    /**
     * The data needed to create a ResumeLink.
     */
    data: XOR<ResumeLinkCreateInput, ResumeLinkUncheckedCreateInput>
  }

  /**
   * ResumeLink createMany
   */
  export type ResumeLinkCreateManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * The data used to create many ResumeLinks.
     */
    data: ResumeLinkCreateManyInput | ResumeLinkCreateManyInput[]
    skipDuplicates?: boolean
  }

  /**
   * ResumeLink createManyAndReturn
   */
  export type ResumeLinkCreateManyAndReturnArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the ResumeLink
     */
    select?: ResumeLinkSelectCreateManyAndReturn<ExtArgs> | null
    /**
     * Omit specific fields from the ResumeLink
     */
    omit?: ResumeLinkOmit<ExtArgs> | null
    /**
     * The data used to create many ResumeLinks.
     */
    data: ResumeLinkCreateManyInput | ResumeLinkCreateManyInput[]
    skipDuplicates?: boolean
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: ResumeLinkIncludeCreateManyAndReturn<ExtArgs> | null
  }

  /**
   * ResumeLink update
   */
  export type ResumeLinkUpdateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the ResumeLink
     */
    select?: ResumeLinkSelect<ExtArgs> | null
    /**
     * Omit specific fields from the ResumeLink
     */
    omit?: ResumeLinkOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: ResumeLinkInclude<ExtArgs> | null
    /**
     * The data needed to update a ResumeLink.
     */
    data: XOR<ResumeLinkUpdateInput, ResumeLinkUncheckedUpdateInput>
    /**
     * Choose, which ResumeLink to update.
     */
    where: ResumeLinkWhereUniqueInput
  }

  /**
   * ResumeLink updateMany
   */
  export type ResumeLinkUpdateManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * The data used to update ResumeLinks.
     */
    data: XOR<ResumeLinkUpdateManyMutationInput, ResumeLinkUncheckedUpdateManyInput>
    /**
     * Filter which ResumeLinks to update
     */
    where?: ResumeLinkWhereInput
    /**
     * Limit how many ResumeLinks to update.
     */
    limit?: number
  }

  /**
   * ResumeLink updateManyAndReturn
   */
  export type ResumeLinkUpdateManyAndReturnArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the ResumeLink
     */
    select?: ResumeLinkSelectUpdateManyAndReturn<ExtArgs> | null
    /**
     * Omit specific fields from the ResumeLink
     */
    omit?: ResumeLinkOmit<ExtArgs> | null
    /**
     * The data used to update ResumeLinks.
     */
    data: XOR<ResumeLinkUpdateManyMutationInput, ResumeLinkUncheckedUpdateManyInput>
    /**
     * Filter which ResumeLinks to update
     */
    where?: ResumeLinkWhereInput
    /**
     * Limit how many ResumeLinks to update.
     */
    limit?: number
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: ResumeLinkIncludeUpdateManyAndReturn<ExtArgs> | null
  }

  /**
   * ResumeLink upsert
   */
  export type ResumeLinkUpsertArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the ResumeLink
     */
    select?: ResumeLinkSelect<ExtArgs> | null
    /**
     * Omit specific fields from the ResumeLink
     */
    omit?: ResumeLinkOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: ResumeLinkInclude<ExtArgs> | null
    /**
     * The filter to search for the ResumeLink to update in case it exists.
     */
    where: ResumeLinkWhereUniqueInput
    /**
     * In case the ResumeLink found by the `where` argument doesn't exist, create a new ResumeLink with this data.
     */
    create: XOR<ResumeLinkCreateInput, ResumeLinkUncheckedCreateInput>
    /**
     * In case the ResumeLink was found with the provided `where` argument, update it with this data.
     */
    update: XOR<ResumeLinkUpdateInput, ResumeLinkUncheckedUpdateInput>
  }

  /**
   * ResumeLink delete
   */
  export type ResumeLinkDeleteArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the ResumeLink
     */
    select?: ResumeLinkSelect<ExtArgs> | null
    /**
     * Omit specific fields from the ResumeLink
     */
    omit?: ResumeLinkOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: ResumeLinkInclude<ExtArgs> | null
    /**
     * Filter which ResumeLink to delete.
     */
    where: ResumeLinkWhereUniqueInput
  }

  /**
   * ResumeLink deleteMany
   */
  export type ResumeLinkDeleteManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Filter which ResumeLinks to delete
     */
    where?: ResumeLinkWhereInput
    /**
     * Limit how many ResumeLinks to delete.
     */
    limit?: number
  }

  /**
   * ResumeLink.tickets
   */
  export type ResumeLink$ticketsArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the PageTicket
     */
    select?: PageTicketSelect<ExtArgs> | null
    /**
     * Omit specific fields from the PageTicket
     */
    omit?: PageTicketOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: PageTicketInclude<ExtArgs> | null
    where?: PageTicketWhereInput
    orderBy?: PageTicketOrderByWithRelationInput | PageTicketOrderByWithRelationInput[]
    cursor?: PageTicketWhereUniqueInput
    take?: number
    skip?: number
    distinct?: PageTicketScalarFieldEnum | PageTicketScalarFieldEnum[]
  }

  /**
   * ResumeLink.jobs
   */
  export type ResumeLink$jobsArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Job
     */
    select?: JobSelect<ExtArgs> | null
    /**
     * Omit specific fields from the Job
     */
    omit?: JobOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: JobInclude<ExtArgs> | null
    where?: JobWhereInput
    orderBy?: JobOrderByWithRelationInput | JobOrderByWithRelationInput[]
    cursor?: JobWhereUniqueInput
    take?: number
    skip?: number
    distinct?: JobScalarFieldEnum | JobScalarFieldEnum[]
  }

  /**
   * ResumeLink without action
   */
  export type ResumeLinkDefaultArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the ResumeLink
     */
    select?: ResumeLinkSelect<ExtArgs> | null
    /**
     * Omit specific fields from the ResumeLink
     */
    omit?: ResumeLinkOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: ResumeLinkInclude<ExtArgs> | null
  }


  /**
   * Model PageTicket
   */

  export type AggregatePageTicket = {
    _count: PageTicketCountAggregateOutputType | null
    _min: PageTicketMinAggregateOutputType | null
    _max: PageTicketMaxAggregateOutputType | null
  }

  export type PageTicketMinAggregateOutputType = {
    id: string | null
    linkId: string | null
    page: string | null
    request: string | null
    createdAt: Date | null
    keptUntil: Date | null
    lockedUntil: Date | null
  }

  export type PageTicketMaxAggregateOutputType = {
    id: string | null
    linkId: string | null
    page: string | null
    request: string | null
    createdAt: Date | null
    keptUntil: Date | null
    lockedUntil: Date | null
  }

  export type PageTicketCountAggregateOutputType = {
    id: number
    linkId: number
    page: number
    request: number
    createdAt: number
    keptUntil: number
    lockedUntil: number
    _all: number
  }


  export type PageTicketMinAggregateInputType = {
    id?: true
    linkId?: true
    page?: true
    request?: true
    createdAt?: true
    keptUntil?: true
    lockedUntil?: true
  }

  export type PageTicketMaxAggregateInputType = {
    id?: true
    linkId?: true
    page?: true
    request?: true
    createdAt?: true
    keptUntil?: true
    lockedUntil?: true
  }

  export type PageTicketCountAggregateInputType = {
    id?: true
    linkId?: true
    page?: true
    request?: true
    createdAt?: true
    keptUntil?: true
    lockedUntil?: true
    _all?: true
  }

  export type PageTicketAggregateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Filter which PageTicket to aggregate.
     */
    where?: PageTicketWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of PageTickets to fetch.
     */
    orderBy?: PageTicketOrderByWithRelationInput | PageTicketOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the start position
     */
    cursor?: PageTicketWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` PageTickets from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` PageTickets.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Count returned PageTickets
    **/
    _count?: true | PageTicketCountAggregateInputType
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Select which fields to find the minimum value
    **/
    _min?: PageTicketMinAggregateInputType
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Select which fields to find the maximum value
    **/
    _max?: PageTicketMaxAggregateInputType
  }

  export type GetPageTicketAggregateType<T extends PageTicketAggregateArgs> = {
        [P in keyof T & keyof AggregatePageTicket]: P extends '_count' | 'count'
      ? T[P] extends true
        ? number
        : GetScalarType<T[P], AggregatePageTicket[P]>
      : GetScalarType<T[P], AggregatePageTicket[P]>
  }




  export type PageTicketGroupByArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    where?: PageTicketWhereInput
    orderBy?: PageTicketOrderByWithAggregationInput | PageTicketOrderByWithAggregationInput[]
    by: PageTicketScalarFieldEnum[] | PageTicketScalarFieldEnum
    having?: PageTicketScalarWhereWithAggregatesInput
    take?: number
    skip?: number
    _count?: PageTicketCountAggregateInputType | true
    _min?: PageTicketMinAggregateInputType
    _max?: PageTicketMaxAggregateInputType
  }

  export type PageTicketGroupByOutputType = {
    id: string
    linkId: string
    page: string
    request: string
    createdAt: Date
    keptUntil: Date
    lockedUntil: Date | null
    _count: PageTicketCountAggregateOutputType | null
    _min: PageTicketMinAggregateOutputType | null
    _max: PageTicketMaxAggregateOutputType | null
  }

  type GetPageTicketGroupByPayload<T extends PageTicketGroupByArgs> = Prisma.PrismaPromise<
    Array<
      PickEnumerable<PageTicketGroupByOutputType, T['by']> &
        {
          [P in ((keyof T) & (keyof PageTicketGroupByOutputType))]: P extends '_count'
            ? T[P] extends boolean
              ? number
              : GetScalarType<T[P], PageTicketGroupByOutputType[P]>
            : GetScalarType<T[P], PageTicketGroupByOutputType[P]>
        }
      >
    >


  export type PageTicketSelect<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetSelect<{
    id?: boolean
    linkId?: boolean
    page?: boolean
    request?: boolean
    createdAt?: boolean
    keptUntil?: boolean
    lockedUntil?: boolean
    link?: boolean | ResumeLinkDefaultArgs<ExtArgs>
  }, ExtArgs["result"]["pageTicket"]>

  export type PageTicketSelectCreateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetSelect<{
    id?: boolean
    linkId?: boolean
    page?: boolean
    request?: boolean
    createdAt?: boolean
    keptUntil?: boolean
    lockedUntil?: boolean
    link?: boolean | ResumeLinkDefaultArgs<ExtArgs>
  }, ExtArgs["result"]["pageTicket"]>

  export type PageTicketSelectUpdateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetSelect<{
    id?: boolean
    linkId?: boolean
    page?: boolean
    request?: boolean
    createdAt?: boolean
    keptUntil?: boolean
    lockedUntil?: boolean
    link?: boolean | ResumeLinkDefaultArgs<ExtArgs>
  }, ExtArgs["result"]["pageTicket"]>

  export type PageTicketSelectScalar = {
    id?: boolean
    linkId?: boolean
    page?: boolean
    request?: boolean
    createdAt?: boolean
    keptUntil?: boolean
    lockedUntil?: boolean
  }

  export type PageTicketOmit<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetOmit<"id" | "linkId" | "page" | "request" | "createdAt" | "keptUntil" | "lockedUntil", ExtArgs["result"]["pageTicket"]>
  export type PageTicketInclude<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    link?: boolean | ResumeLinkDefaultArgs<ExtArgs>
  }
  export type PageTicketIncludeCreateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    link?: boolean | ResumeLinkDefaultArgs<ExtArgs>
  }
  export type PageTicketIncludeUpdateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    link?: boolean | ResumeLinkDefaultArgs<ExtArgs>
  }

  export type $PageTicketPayload<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    name: "PageTicket"
    objects: {
      link: Prisma.$ResumeLinkPayload<ExtArgs>
    }
    scalars: $Extensions.GetPayloadResult<{
      /**
       * The link and the random id the browser tab of the reader made up.
       */
      id: string
      linkId: string
      /**
       * The version of the page the reader waits for: a page is made once for all.
       */
      page: string
      /**
       * The last request with this ticket: an older one that ends late must not
       * take the place from it.
       */
      request: string
      createdAt: Date
      /**
       * The reader has left for good when they have not asked again by then.
       */
      keptUntil: Date
      /**
       * The page is being made; when it passes, whoever made it has died.
       */
      lockedUntil: Date | null
    }, ExtArgs["result"]["pageTicket"]>
    composites: {}
  }

  type PageTicketGetPayload<S extends boolean | null | undefined | PageTicketDefaultArgs> = $Result.GetResult<Prisma.$PageTicketPayload, S>

  type PageTicketCountArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> =
    Omit<PageTicketFindManyArgs, 'select' | 'include' | 'distinct' | 'omit'> & {
      select?: PageTicketCountAggregateInputType | true
    }

  export interface PageTicketDelegate<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs, GlobalOmitOptions = {}> {
    [K: symbol]: { types: Prisma.TypeMap<ExtArgs>['model']['PageTicket'], meta: { name: 'PageTicket' } }
    /**
     * Find zero or one PageTicket that matches the filter.
     * @param {PageTicketFindUniqueArgs} args - Arguments to find a PageTicket
     * @example
     * // Get one PageTicket
     * const pageTicket = await prisma.pageTicket.findUnique({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findUnique<T extends PageTicketFindUniqueArgs>(args: SelectSubset<T, PageTicketFindUniqueArgs<ExtArgs>>): Prisma__PageTicketClient<$Result.GetResult<Prisma.$PageTicketPayload<ExtArgs>, T, "findUnique", GlobalOmitOptions> | null, null, ExtArgs, GlobalOmitOptions>

    /**
     * Find one PageTicket that matches the filter or throw an error with `error.code='P2025'`
     * if no matches were found.
     * @param {PageTicketFindUniqueOrThrowArgs} args - Arguments to find a PageTicket
     * @example
     * // Get one PageTicket
     * const pageTicket = await prisma.pageTicket.findUniqueOrThrow({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findUniqueOrThrow<T extends PageTicketFindUniqueOrThrowArgs>(args: SelectSubset<T, PageTicketFindUniqueOrThrowArgs<ExtArgs>>): Prisma__PageTicketClient<$Result.GetResult<Prisma.$PageTicketPayload<ExtArgs>, T, "findUniqueOrThrow", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Find the first PageTicket that matches the filter.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {PageTicketFindFirstArgs} args - Arguments to find a PageTicket
     * @example
     * // Get one PageTicket
     * const pageTicket = await prisma.pageTicket.findFirst({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findFirst<T extends PageTicketFindFirstArgs>(args?: SelectSubset<T, PageTicketFindFirstArgs<ExtArgs>>): Prisma__PageTicketClient<$Result.GetResult<Prisma.$PageTicketPayload<ExtArgs>, T, "findFirst", GlobalOmitOptions> | null, null, ExtArgs, GlobalOmitOptions>

    /**
     * Find the first PageTicket that matches the filter or
     * throw `PrismaKnownClientError` with `P2025` code if no matches were found.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {PageTicketFindFirstOrThrowArgs} args - Arguments to find a PageTicket
     * @example
     * // Get one PageTicket
     * const pageTicket = await prisma.pageTicket.findFirstOrThrow({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findFirstOrThrow<T extends PageTicketFindFirstOrThrowArgs>(args?: SelectSubset<T, PageTicketFindFirstOrThrowArgs<ExtArgs>>): Prisma__PageTicketClient<$Result.GetResult<Prisma.$PageTicketPayload<ExtArgs>, T, "findFirstOrThrow", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Find zero or more PageTickets that matches the filter.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {PageTicketFindManyArgs} args - Arguments to filter and select certain fields only.
     * @example
     * // Get all PageTickets
     * const pageTickets = await prisma.pageTicket.findMany()
     * 
     * // Get first 10 PageTickets
     * const pageTickets = await prisma.pageTicket.findMany({ take: 10 })
     * 
     * // Only select the `id`
     * const pageTicketWithIdOnly = await prisma.pageTicket.findMany({ select: { id: true } })
     * 
     */
    findMany<T extends PageTicketFindManyArgs>(args?: SelectSubset<T, PageTicketFindManyArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$PageTicketPayload<ExtArgs>, T, "findMany", GlobalOmitOptions>>

    /**
     * Create a PageTicket.
     * @param {PageTicketCreateArgs} args - Arguments to create a PageTicket.
     * @example
     * // Create one PageTicket
     * const PageTicket = await prisma.pageTicket.create({
     *   data: {
     *     // ... data to create a PageTicket
     *   }
     * })
     * 
     */
    create<T extends PageTicketCreateArgs>(args: SelectSubset<T, PageTicketCreateArgs<ExtArgs>>): Prisma__PageTicketClient<$Result.GetResult<Prisma.$PageTicketPayload<ExtArgs>, T, "create", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Create many PageTickets.
     * @param {PageTicketCreateManyArgs} args - Arguments to create many PageTickets.
     * @example
     * // Create many PageTickets
     * const pageTicket = await prisma.pageTicket.createMany({
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     *     
     */
    createMany<T extends PageTicketCreateManyArgs>(args?: SelectSubset<T, PageTicketCreateManyArgs<ExtArgs>>): Prisma.PrismaPromise<BatchPayload>

    /**
     * Create many PageTickets and returns the data saved in the database.
     * @param {PageTicketCreateManyAndReturnArgs} args - Arguments to create many PageTickets.
     * @example
     * // Create many PageTickets
     * const pageTicket = await prisma.pageTicket.createManyAndReturn({
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * 
     * // Create many PageTickets and only return the `id`
     * const pageTicketWithIdOnly = await prisma.pageTicket.createManyAndReturn({
     *   select: { id: true },
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * 
     */
    createManyAndReturn<T extends PageTicketCreateManyAndReturnArgs>(args?: SelectSubset<T, PageTicketCreateManyAndReturnArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$PageTicketPayload<ExtArgs>, T, "createManyAndReturn", GlobalOmitOptions>>

    /**
     * Delete a PageTicket.
     * @param {PageTicketDeleteArgs} args - Arguments to delete one PageTicket.
     * @example
     * // Delete one PageTicket
     * const PageTicket = await prisma.pageTicket.delete({
     *   where: {
     *     // ... filter to delete one PageTicket
     *   }
     * })
     * 
     */
    delete<T extends PageTicketDeleteArgs>(args: SelectSubset<T, PageTicketDeleteArgs<ExtArgs>>): Prisma__PageTicketClient<$Result.GetResult<Prisma.$PageTicketPayload<ExtArgs>, T, "delete", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Update one PageTicket.
     * @param {PageTicketUpdateArgs} args - Arguments to update one PageTicket.
     * @example
     * // Update one PageTicket
     * const pageTicket = await prisma.pageTicket.update({
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: {
     *     // ... provide data here
     *   }
     * })
     * 
     */
    update<T extends PageTicketUpdateArgs>(args: SelectSubset<T, PageTicketUpdateArgs<ExtArgs>>): Prisma__PageTicketClient<$Result.GetResult<Prisma.$PageTicketPayload<ExtArgs>, T, "update", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Delete zero or more PageTickets.
     * @param {PageTicketDeleteManyArgs} args - Arguments to filter PageTickets to delete.
     * @example
     * // Delete a few PageTickets
     * const { count } = await prisma.pageTicket.deleteMany({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     * 
     */
    deleteMany<T extends PageTicketDeleteManyArgs>(args?: SelectSubset<T, PageTicketDeleteManyArgs<ExtArgs>>): Prisma.PrismaPromise<BatchPayload>

    /**
     * Update zero or more PageTickets.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {PageTicketUpdateManyArgs} args - Arguments to update one or more rows.
     * @example
     * // Update many PageTickets
     * const pageTicket = await prisma.pageTicket.updateMany({
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: {
     *     // ... provide data here
     *   }
     * })
     * 
     */
    updateMany<T extends PageTicketUpdateManyArgs>(args: SelectSubset<T, PageTicketUpdateManyArgs<ExtArgs>>): Prisma.PrismaPromise<BatchPayload>

    /**
     * Update zero or more PageTickets and returns the data updated in the database.
     * @param {PageTicketUpdateManyAndReturnArgs} args - Arguments to update many PageTickets.
     * @example
     * // Update many PageTickets
     * const pageTicket = await prisma.pageTicket.updateManyAndReturn({
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * 
     * // Update zero or more PageTickets and only return the `id`
     * const pageTicketWithIdOnly = await prisma.pageTicket.updateManyAndReturn({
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
    updateManyAndReturn<T extends PageTicketUpdateManyAndReturnArgs>(args: SelectSubset<T, PageTicketUpdateManyAndReturnArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$PageTicketPayload<ExtArgs>, T, "updateManyAndReturn", GlobalOmitOptions>>

    /**
     * Create or update one PageTicket.
     * @param {PageTicketUpsertArgs} args - Arguments to update or create a PageTicket.
     * @example
     * // Update or create a PageTicket
     * const pageTicket = await prisma.pageTicket.upsert({
     *   create: {
     *     // ... data to create a PageTicket
     *   },
     *   update: {
     *     // ... in case it already exists, update
     *   },
     *   where: {
     *     // ... the filter for the PageTicket we want to update
     *   }
     * })
     */
    upsert<T extends PageTicketUpsertArgs>(args: SelectSubset<T, PageTicketUpsertArgs<ExtArgs>>): Prisma__PageTicketClient<$Result.GetResult<Prisma.$PageTicketPayload<ExtArgs>, T, "upsert", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>


    /**
     * Count the number of PageTickets.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {PageTicketCountArgs} args - Arguments to filter PageTickets to count.
     * @example
     * // Count the number of PageTickets
     * const count = await prisma.pageTicket.count({
     *   where: {
     *     // ... the filter for the PageTickets we want to count
     *   }
     * })
    **/
    count<T extends PageTicketCountArgs>(
      args?: Subset<T, PageTicketCountArgs>,
    ): Prisma.PrismaPromise<
      T extends $Utils.Record<'select', any>
        ? T['select'] extends true
          ? number
          : GetScalarType<T['select'], PageTicketCountAggregateOutputType>
        : number
    >

    /**
     * Allows you to perform aggregations operations on a PageTicket.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {PageTicketAggregateArgs} args - Select which aggregations you would like to apply and on what fields.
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
    aggregate<T extends PageTicketAggregateArgs>(args: Subset<T, PageTicketAggregateArgs>): Prisma.PrismaPromise<GetPageTicketAggregateType<T>>

    /**
     * Group by PageTicket.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {PageTicketGroupByArgs} args - Group by arguments.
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
      T extends PageTicketGroupByArgs,
      HasSelectOrTake extends Or<
        Extends<'skip', Keys<T>>,
        Extends<'take', Keys<T>>
      >,
      OrderByArg extends True extends HasSelectOrTake
        ? { orderBy: PageTicketGroupByArgs['orderBy'] }
        : { orderBy?: PageTicketGroupByArgs['orderBy'] },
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
    >(args: SubsetIntersection<T, PageTicketGroupByArgs, OrderByArg> & InputErrors): {} extends InputErrors ? GetPageTicketGroupByPayload<T> : Prisma.PrismaPromise<InputErrors>
  /**
   * Fields of the PageTicket model
   */
  readonly fields: PageTicketFieldRefs;
  }

  /**
   * The delegate class that acts as a "Promise-like" for PageTicket.
   * Why is this prefixed with `Prisma__`?
   * Because we want to prevent naming conflicts as mentioned in
   * https://github.com/prisma/prisma-client-js/issues/707
   */
  export interface Prisma__PageTicketClient<T, Null = never, ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs, GlobalOmitOptions = {}> extends Prisma.PrismaPromise<T> {
    readonly [Symbol.toStringTag]: "PrismaPromise"
    link<T extends ResumeLinkDefaultArgs<ExtArgs> = {}>(args?: Subset<T, ResumeLinkDefaultArgs<ExtArgs>>): Prisma__ResumeLinkClient<$Result.GetResult<Prisma.$ResumeLinkPayload<ExtArgs>, T, "findUniqueOrThrow", GlobalOmitOptions> | Null, Null, ExtArgs, GlobalOmitOptions>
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
   * Fields of the PageTicket model
   */
  interface PageTicketFieldRefs {
    readonly id: FieldRef<"PageTicket", 'String'>
    readonly linkId: FieldRef<"PageTicket", 'String'>
    readonly page: FieldRef<"PageTicket", 'String'>
    readonly request: FieldRef<"PageTicket", 'String'>
    readonly createdAt: FieldRef<"PageTicket", 'DateTime'>
    readonly keptUntil: FieldRef<"PageTicket", 'DateTime'>
    readonly lockedUntil: FieldRef<"PageTicket", 'DateTime'>
  }
    

  // Custom InputTypes
  /**
   * PageTicket findUnique
   */
  export type PageTicketFindUniqueArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the PageTicket
     */
    select?: PageTicketSelect<ExtArgs> | null
    /**
     * Omit specific fields from the PageTicket
     */
    omit?: PageTicketOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: PageTicketInclude<ExtArgs> | null
    /**
     * Filter, which PageTicket to fetch.
     */
    where: PageTicketWhereUniqueInput
  }

  /**
   * PageTicket findUniqueOrThrow
   */
  export type PageTicketFindUniqueOrThrowArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the PageTicket
     */
    select?: PageTicketSelect<ExtArgs> | null
    /**
     * Omit specific fields from the PageTicket
     */
    omit?: PageTicketOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: PageTicketInclude<ExtArgs> | null
    /**
     * Filter, which PageTicket to fetch.
     */
    where: PageTicketWhereUniqueInput
  }

  /**
   * PageTicket findFirst
   */
  export type PageTicketFindFirstArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the PageTicket
     */
    select?: PageTicketSelect<ExtArgs> | null
    /**
     * Omit specific fields from the PageTicket
     */
    omit?: PageTicketOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: PageTicketInclude<ExtArgs> | null
    /**
     * Filter, which PageTicket to fetch.
     */
    where?: PageTicketWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of PageTickets to fetch.
     */
    orderBy?: PageTicketOrderByWithRelationInput | PageTicketOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for searching for PageTickets.
     */
    cursor?: PageTicketWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` PageTickets from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` PageTickets.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/distinct Distinct Docs}
     * 
     * Filter by unique combinations of PageTickets.
     */
    distinct?: PageTicketScalarFieldEnum | PageTicketScalarFieldEnum[]
  }

  /**
   * PageTicket findFirstOrThrow
   */
  export type PageTicketFindFirstOrThrowArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the PageTicket
     */
    select?: PageTicketSelect<ExtArgs> | null
    /**
     * Omit specific fields from the PageTicket
     */
    omit?: PageTicketOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: PageTicketInclude<ExtArgs> | null
    /**
     * Filter, which PageTicket to fetch.
     */
    where?: PageTicketWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of PageTickets to fetch.
     */
    orderBy?: PageTicketOrderByWithRelationInput | PageTicketOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for searching for PageTickets.
     */
    cursor?: PageTicketWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` PageTickets from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` PageTickets.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/distinct Distinct Docs}
     * 
     * Filter by unique combinations of PageTickets.
     */
    distinct?: PageTicketScalarFieldEnum | PageTicketScalarFieldEnum[]
  }

  /**
   * PageTicket findMany
   */
  export type PageTicketFindManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the PageTicket
     */
    select?: PageTicketSelect<ExtArgs> | null
    /**
     * Omit specific fields from the PageTicket
     */
    omit?: PageTicketOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: PageTicketInclude<ExtArgs> | null
    /**
     * Filter, which PageTickets to fetch.
     */
    where?: PageTicketWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of PageTickets to fetch.
     */
    orderBy?: PageTicketOrderByWithRelationInput | PageTicketOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for listing PageTickets.
     */
    cursor?: PageTicketWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` PageTickets from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` PageTickets.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/distinct Distinct Docs}
     * 
     * Filter by unique combinations of PageTickets.
     */
    distinct?: PageTicketScalarFieldEnum | PageTicketScalarFieldEnum[]
  }

  /**
   * PageTicket create
   */
  export type PageTicketCreateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the PageTicket
     */
    select?: PageTicketSelect<ExtArgs> | null
    /**
     * Omit specific fields from the PageTicket
     */
    omit?: PageTicketOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: PageTicketInclude<ExtArgs> | null
    /**
     * The data needed to create a PageTicket.
     */
    data: XOR<PageTicketCreateInput, PageTicketUncheckedCreateInput>
  }

  /**
   * PageTicket createMany
   */
  export type PageTicketCreateManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * The data used to create many PageTickets.
     */
    data: PageTicketCreateManyInput | PageTicketCreateManyInput[]
    skipDuplicates?: boolean
  }

  /**
   * PageTicket createManyAndReturn
   */
  export type PageTicketCreateManyAndReturnArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the PageTicket
     */
    select?: PageTicketSelectCreateManyAndReturn<ExtArgs> | null
    /**
     * Omit specific fields from the PageTicket
     */
    omit?: PageTicketOmit<ExtArgs> | null
    /**
     * The data used to create many PageTickets.
     */
    data: PageTicketCreateManyInput | PageTicketCreateManyInput[]
    skipDuplicates?: boolean
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: PageTicketIncludeCreateManyAndReturn<ExtArgs> | null
  }

  /**
   * PageTicket update
   */
  export type PageTicketUpdateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the PageTicket
     */
    select?: PageTicketSelect<ExtArgs> | null
    /**
     * Omit specific fields from the PageTicket
     */
    omit?: PageTicketOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: PageTicketInclude<ExtArgs> | null
    /**
     * The data needed to update a PageTicket.
     */
    data: XOR<PageTicketUpdateInput, PageTicketUncheckedUpdateInput>
    /**
     * Choose, which PageTicket to update.
     */
    where: PageTicketWhereUniqueInput
  }

  /**
   * PageTicket updateMany
   */
  export type PageTicketUpdateManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * The data used to update PageTickets.
     */
    data: XOR<PageTicketUpdateManyMutationInput, PageTicketUncheckedUpdateManyInput>
    /**
     * Filter which PageTickets to update
     */
    where?: PageTicketWhereInput
    /**
     * Limit how many PageTickets to update.
     */
    limit?: number
  }

  /**
   * PageTicket updateManyAndReturn
   */
  export type PageTicketUpdateManyAndReturnArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the PageTicket
     */
    select?: PageTicketSelectUpdateManyAndReturn<ExtArgs> | null
    /**
     * Omit specific fields from the PageTicket
     */
    omit?: PageTicketOmit<ExtArgs> | null
    /**
     * The data used to update PageTickets.
     */
    data: XOR<PageTicketUpdateManyMutationInput, PageTicketUncheckedUpdateManyInput>
    /**
     * Filter which PageTickets to update
     */
    where?: PageTicketWhereInput
    /**
     * Limit how many PageTickets to update.
     */
    limit?: number
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: PageTicketIncludeUpdateManyAndReturn<ExtArgs> | null
  }

  /**
   * PageTicket upsert
   */
  export type PageTicketUpsertArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the PageTicket
     */
    select?: PageTicketSelect<ExtArgs> | null
    /**
     * Omit specific fields from the PageTicket
     */
    omit?: PageTicketOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: PageTicketInclude<ExtArgs> | null
    /**
     * The filter to search for the PageTicket to update in case it exists.
     */
    where: PageTicketWhereUniqueInput
    /**
     * In case the PageTicket found by the `where` argument doesn't exist, create a new PageTicket with this data.
     */
    create: XOR<PageTicketCreateInput, PageTicketUncheckedCreateInput>
    /**
     * In case the PageTicket was found with the provided `where` argument, update it with this data.
     */
    update: XOR<PageTicketUpdateInput, PageTicketUncheckedUpdateInput>
  }

  /**
   * PageTicket delete
   */
  export type PageTicketDeleteArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the PageTicket
     */
    select?: PageTicketSelect<ExtArgs> | null
    /**
     * Omit specific fields from the PageTicket
     */
    omit?: PageTicketOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: PageTicketInclude<ExtArgs> | null
    /**
     * Filter which PageTicket to delete.
     */
    where: PageTicketWhereUniqueInput
  }

  /**
   * PageTicket deleteMany
   */
  export type PageTicketDeleteManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Filter which PageTickets to delete
     */
    where?: PageTicketWhereInput
    /**
     * Limit how many PageTickets to delete.
     */
    limit?: number
  }

  /**
   * PageTicket without action
   */
  export type PageTicketDefaultArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the PageTicket
     */
    select?: PageTicketSelect<ExtArgs> | null
    /**
     * Omit specific fields from the PageTicket
     */
    omit?: PageTicketOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: PageTicketInclude<ExtArgs> | null
  }


  /**
   * Model Job
   */

  export type AggregateJob = {
    _count: JobCountAggregateOutputType | null
    _avg: JobAvgAggregateOutputType | null
    _sum: JobSumAggregateOutputType | null
    _min: JobMinAggregateOutputType | null
    _max: JobMaxAggregateOutputType | null
  }

  export type JobAvgAggregateOutputType = {
    attempts: number | null
  }

  export type JobSumAggregateOutputType = {
    attempts: number | null
  }

  export type JobMinAggregateOutputType = {
    id: string | null
    type: $Enums.JobType | null
    status: $Enums.JobStatus | null
    fileName: string | null
    file: Bytes | null
    pdf: Bytes | null
    problem: string | null
    usePeriodStart: Date | null
    limitsId: string | null
    attempts: number | null
    lockedUntil: Date | null
    keptUntil: Date | null
    linkId: string | null
    page: string | null
    profileDataId: string | null
    createdById: string | null
    createdAt: Date | null
    finishedAt: Date | null
    usedAt: Date | null
  }

  export type JobMaxAggregateOutputType = {
    id: string | null
    type: $Enums.JobType | null
    status: $Enums.JobStatus | null
    fileName: string | null
    file: Bytes | null
    pdf: Bytes | null
    problem: string | null
    usePeriodStart: Date | null
    limitsId: string | null
    attempts: number | null
    lockedUntil: Date | null
    keptUntil: Date | null
    linkId: string | null
    page: string | null
    profileDataId: string | null
    createdById: string | null
    createdAt: Date | null
    finishedAt: Date | null
    usedAt: Date | null
  }

  export type JobCountAggregateOutputType = {
    id: number
    type: number
    status: number
    fileName: number
    file: number
    input: number
    result: number
    pdf: number
    problem: number
    usePeriodStart: number
    limitsId: number
    attempts: number
    lockedUntil: number
    keptUntil: number
    linkId: number
    page: number
    profileDataId: number
    createdById: number
    createdAt: number
    finishedAt: number
    usedAt: number
    _all: number
  }


  export type JobAvgAggregateInputType = {
    attempts?: true
  }

  export type JobSumAggregateInputType = {
    attempts?: true
  }

  export type JobMinAggregateInputType = {
    id?: true
    type?: true
    status?: true
    fileName?: true
    file?: true
    pdf?: true
    problem?: true
    usePeriodStart?: true
    limitsId?: true
    attempts?: true
    lockedUntil?: true
    keptUntil?: true
    linkId?: true
    page?: true
    profileDataId?: true
    createdById?: true
    createdAt?: true
    finishedAt?: true
    usedAt?: true
  }

  export type JobMaxAggregateInputType = {
    id?: true
    type?: true
    status?: true
    fileName?: true
    file?: true
    pdf?: true
    problem?: true
    usePeriodStart?: true
    limitsId?: true
    attempts?: true
    lockedUntil?: true
    keptUntil?: true
    linkId?: true
    page?: true
    profileDataId?: true
    createdById?: true
    createdAt?: true
    finishedAt?: true
    usedAt?: true
  }

  export type JobCountAggregateInputType = {
    id?: true
    type?: true
    status?: true
    fileName?: true
    file?: true
    input?: true
    result?: true
    pdf?: true
    problem?: true
    usePeriodStart?: true
    limitsId?: true
    attempts?: true
    lockedUntil?: true
    keptUntil?: true
    linkId?: true
    page?: true
    profileDataId?: true
    createdById?: true
    createdAt?: true
    finishedAt?: true
    usedAt?: true
    _all?: true
  }

  export type JobAggregateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Filter which Job to aggregate.
     */
    where?: JobWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of Jobs to fetch.
     */
    orderBy?: JobOrderByWithRelationInput | JobOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the start position
     */
    cursor?: JobWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` Jobs from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` Jobs.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Count returned Jobs
    **/
    _count?: true | JobCountAggregateInputType
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Select which fields to average
    **/
    _avg?: JobAvgAggregateInputType
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Select which fields to sum
    **/
    _sum?: JobSumAggregateInputType
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Select which fields to find the minimum value
    **/
    _min?: JobMinAggregateInputType
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Select which fields to find the maximum value
    **/
    _max?: JobMaxAggregateInputType
  }

  export type GetJobAggregateType<T extends JobAggregateArgs> = {
        [P in keyof T & keyof AggregateJob]: P extends '_count' | 'count'
      ? T[P] extends true
        ? number
        : GetScalarType<T[P], AggregateJob[P]>
      : GetScalarType<T[P], AggregateJob[P]>
  }




  export type JobGroupByArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    where?: JobWhereInput
    orderBy?: JobOrderByWithAggregationInput | JobOrderByWithAggregationInput[]
    by: JobScalarFieldEnum[] | JobScalarFieldEnum
    having?: JobScalarWhereWithAggregatesInput
    take?: number
    skip?: number
    _count?: JobCountAggregateInputType | true
    _avg?: JobAvgAggregateInputType
    _sum?: JobSumAggregateInputType
    _min?: JobMinAggregateInputType
    _max?: JobMaxAggregateInputType
  }

  export type JobGroupByOutputType = {
    id: string
    type: $Enums.JobType
    status: $Enums.JobStatus
    fileName: string
    file: Bytes | null
    input: JsonValue | null
    result: JsonValue | null
    pdf: Bytes | null
    problem: string | null
    usePeriodStart: Date
    limitsId: string | null
    attempts: number
    lockedUntil: Date | null
    keptUntil: Date | null
    linkId: string | null
    page: string | null
    profileDataId: string | null
    createdById: string
    createdAt: Date
    finishedAt: Date | null
    usedAt: Date | null
    _count: JobCountAggregateOutputType | null
    _avg: JobAvgAggregateOutputType | null
    _sum: JobSumAggregateOutputType | null
    _min: JobMinAggregateOutputType | null
    _max: JobMaxAggregateOutputType | null
  }

  type GetJobGroupByPayload<T extends JobGroupByArgs> = Prisma.PrismaPromise<
    Array<
      PickEnumerable<JobGroupByOutputType, T['by']> &
        {
          [P in ((keyof T) & (keyof JobGroupByOutputType))]: P extends '_count'
            ? T[P] extends boolean
              ? number
              : GetScalarType<T[P], JobGroupByOutputType[P]>
            : GetScalarType<T[P], JobGroupByOutputType[P]>
        }
      >
    >


  export type JobSelect<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetSelect<{
    id?: boolean
    type?: boolean
    status?: boolean
    fileName?: boolean
    file?: boolean
    input?: boolean
    result?: boolean
    pdf?: boolean
    problem?: boolean
    usePeriodStart?: boolean
    limitsId?: boolean
    attempts?: boolean
    lockedUntil?: boolean
    keptUntil?: boolean
    linkId?: boolean
    page?: boolean
    profileDataId?: boolean
    createdById?: boolean
    createdAt?: boolean
    finishedAt?: boolean
    usedAt?: boolean
    createdBy?: boolean | UserDefaultArgs<ExtArgs>
    link?: boolean | Job$linkArgs<ExtArgs>
    profile?: boolean | Job$profileArgs<ExtArgs>
  }, ExtArgs["result"]["job"]>

  export type JobSelectCreateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetSelect<{
    id?: boolean
    type?: boolean
    status?: boolean
    fileName?: boolean
    file?: boolean
    input?: boolean
    result?: boolean
    pdf?: boolean
    problem?: boolean
    usePeriodStart?: boolean
    limitsId?: boolean
    attempts?: boolean
    lockedUntil?: boolean
    keptUntil?: boolean
    linkId?: boolean
    page?: boolean
    profileDataId?: boolean
    createdById?: boolean
    createdAt?: boolean
    finishedAt?: boolean
    usedAt?: boolean
    createdBy?: boolean | UserDefaultArgs<ExtArgs>
    link?: boolean | Job$linkArgs<ExtArgs>
    profile?: boolean | Job$profileArgs<ExtArgs>
  }, ExtArgs["result"]["job"]>

  export type JobSelectUpdateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetSelect<{
    id?: boolean
    type?: boolean
    status?: boolean
    fileName?: boolean
    file?: boolean
    input?: boolean
    result?: boolean
    pdf?: boolean
    problem?: boolean
    usePeriodStart?: boolean
    limitsId?: boolean
    attempts?: boolean
    lockedUntil?: boolean
    keptUntil?: boolean
    linkId?: boolean
    page?: boolean
    profileDataId?: boolean
    createdById?: boolean
    createdAt?: boolean
    finishedAt?: boolean
    usedAt?: boolean
    createdBy?: boolean | UserDefaultArgs<ExtArgs>
    link?: boolean | Job$linkArgs<ExtArgs>
    profile?: boolean | Job$profileArgs<ExtArgs>
  }, ExtArgs["result"]["job"]>

  export type JobSelectScalar = {
    id?: boolean
    type?: boolean
    status?: boolean
    fileName?: boolean
    file?: boolean
    input?: boolean
    result?: boolean
    pdf?: boolean
    problem?: boolean
    usePeriodStart?: boolean
    limitsId?: boolean
    attempts?: boolean
    lockedUntil?: boolean
    keptUntil?: boolean
    linkId?: boolean
    page?: boolean
    profileDataId?: boolean
    createdById?: boolean
    createdAt?: boolean
    finishedAt?: boolean
    usedAt?: boolean
  }

  export type JobOmit<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetOmit<"id" | "type" | "status" | "fileName" | "file" | "input" | "result" | "pdf" | "problem" | "usePeriodStart" | "limitsId" | "attempts" | "lockedUntil" | "keptUntil" | "linkId" | "page" | "profileDataId" | "createdById" | "createdAt" | "finishedAt" | "usedAt", ExtArgs["result"]["job"]>
  export type JobInclude<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    createdBy?: boolean | UserDefaultArgs<ExtArgs>
    link?: boolean | Job$linkArgs<ExtArgs>
    profile?: boolean | Job$profileArgs<ExtArgs>
  }
  export type JobIncludeCreateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    createdBy?: boolean | UserDefaultArgs<ExtArgs>
    link?: boolean | Job$linkArgs<ExtArgs>
    profile?: boolean | Job$profileArgs<ExtArgs>
  }
  export type JobIncludeUpdateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    createdBy?: boolean | UserDefaultArgs<ExtArgs>
    link?: boolean | Job$linkArgs<ExtArgs>
    profile?: boolean | Job$profileArgs<ExtArgs>
  }

  export type $JobPayload<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    name: "Job"
    objects: {
      createdBy: Prisma.$UserPayload<ExtArgs>
      link: Prisma.$ResumeLinkPayload<ExtArgs> | null
      profile: Prisma.$ProfileDataPayload<ExtArgs> | null
    }
    scalars: $Extensions.GetPayloadResult<{
      id: string
      type: $Enums.JobType
      status: $Enums.JobStatus
      fileName: string
      /**
       * What the job works on, removed as soon as it is over: the uploaded file
       * of a PARSE, the request to the renderer (JSON) of a PRINT.
       */
      file: Prisma.Bytes | null
      /**
       * The same of a TAILOR: the texts for the model, see `TailoringInput`.
       */
      input: Prisma.JsonValue | null
      /**
       * What was read, kept until the user saves it or it expires. Of a PRINT:
       * `{ disposition }`, the `Content-Disposition` of its PDF. Of a TAILOR: the
       * suggested edits, see `StoredTailoring`.
       */
      result: Prisma.JsonValue | null
      /**
       * The printed PDF, kept for an hour, of a SHARED_PRINT for 7 days; less when
       * there is no room, see src/jobs/job-files.ts.
       */
      pdf: Prisma.Bytes | null
      /**
       * Why the job failed: a code, never a text of the file.
       */
      problem: string | null
      /**
       * The period of the use the job was paid with, to give it back.
       */
      usePeriodStart: Date
      /**
       * Whose counter paid for the job (`UsageCounter.userId`); empty in jobs
       * of the previous release, which paid with `createdById`.
       */
      limitsId: string | null
      /**
       * Also tells the runs of a job apart: a run that lost its lease to a later
       * one cannot store its answer.
       */
      attempts: number
      /**
       * Nobody may take the job before this time: the lease of a running job, the
       * pause before the next attempt of a queued one.
       */
      lockedUntil: Date | null
      /**
       * A waiting PRINT is given up after this time: nobody has asked for it
       * lately. Empty in other jobs and those of the previous release.
       */
      keptUntil: Date | null
      /**
       * Of a SHARED_PRINT: its link, which takes the PDF with it when it closes.
       */
      linkId: string | null
      /**
       * Of a SHARED_PRINT: the version of the link and its profile (`OpenLink`).
       */
      page: string | null
      /**
       * Of a TAILOR: its profile, whose texts go with it when it is deleted.
       */
      profileDataId: string | null
      createdById: string
      createdAt: Date
      finishedAt: Date | null
      /**
       * Of a PRINT or a SHARED_PRINT: about when its PDF was last asked for;
       * empty until a while after it was made. See src/jobs/job-files.ts.
       */
      usedAt: Date | null
    }, ExtArgs["result"]["job"]>
    composites: {}
  }

  type JobGetPayload<S extends boolean | null | undefined | JobDefaultArgs> = $Result.GetResult<Prisma.$JobPayload, S>

  type JobCountArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> =
    Omit<JobFindManyArgs, 'select' | 'include' | 'distinct' | 'omit'> & {
      select?: JobCountAggregateInputType | true
    }

  export interface JobDelegate<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs, GlobalOmitOptions = {}> {
    [K: symbol]: { types: Prisma.TypeMap<ExtArgs>['model']['Job'], meta: { name: 'Job' } }
    /**
     * Find zero or one Job that matches the filter.
     * @param {JobFindUniqueArgs} args - Arguments to find a Job
     * @example
     * // Get one Job
     * const job = await prisma.job.findUnique({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findUnique<T extends JobFindUniqueArgs>(args: SelectSubset<T, JobFindUniqueArgs<ExtArgs>>): Prisma__JobClient<$Result.GetResult<Prisma.$JobPayload<ExtArgs>, T, "findUnique", GlobalOmitOptions> | null, null, ExtArgs, GlobalOmitOptions>

    /**
     * Find one Job that matches the filter or throw an error with `error.code='P2025'`
     * if no matches were found.
     * @param {JobFindUniqueOrThrowArgs} args - Arguments to find a Job
     * @example
     * // Get one Job
     * const job = await prisma.job.findUniqueOrThrow({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findUniqueOrThrow<T extends JobFindUniqueOrThrowArgs>(args: SelectSubset<T, JobFindUniqueOrThrowArgs<ExtArgs>>): Prisma__JobClient<$Result.GetResult<Prisma.$JobPayload<ExtArgs>, T, "findUniqueOrThrow", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Find the first Job that matches the filter.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {JobFindFirstArgs} args - Arguments to find a Job
     * @example
     * // Get one Job
     * const job = await prisma.job.findFirst({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findFirst<T extends JobFindFirstArgs>(args?: SelectSubset<T, JobFindFirstArgs<ExtArgs>>): Prisma__JobClient<$Result.GetResult<Prisma.$JobPayload<ExtArgs>, T, "findFirst", GlobalOmitOptions> | null, null, ExtArgs, GlobalOmitOptions>

    /**
     * Find the first Job that matches the filter or
     * throw `PrismaKnownClientError` with `P2025` code if no matches were found.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {JobFindFirstOrThrowArgs} args - Arguments to find a Job
     * @example
     * // Get one Job
     * const job = await prisma.job.findFirstOrThrow({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findFirstOrThrow<T extends JobFindFirstOrThrowArgs>(args?: SelectSubset<T, JobFindFirstOrThrowArgs<ExtArgs>>): Prisma__JobClient<$Result.GetResult<Prisma.$JobPayload<ExtArgs>, T, "findFirstOrThrow", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Find zero or more Jobs that matches the filter.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {JobFindManyArgs} args - Arguments to filter and select certain fields only.
     * @example
     * // Get all Jobs
     * const jobs = await prisma.job.findMany()
     * 
     * // Get first 10 Jobs
     * const jobs = await prisma.job.findMany({ take: 10 })
     * 
     * // Only select the `id`
     * const jobWithIdOnly = await prisma.job.findMany({ select: { id: true } })
     * 
     */
    findMany<T extends JobFindManyArgs>(args?: SelectSubset<T, JobFindManyArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$JobPayload<ExtArgs>, T, "findMany", GlobalOmitOptions>>

    /**
     * Create a Job.
     * @param {JobCreateArgs} args - Arguments to create a Job.
     * @example
     * // Create one Job
     * const Job = await prisma.job.create({
     *   data: {
     *     // ... data to create a Job
     *   }
     * })
     * 
     */
    create<T extends JobCreateArgs>(args: SelectSubset<T, JobCreateArgs<ExtArgs>>): Prisma__JobClient<$Result.GetResult<Prisma.$JobPayload<ExtArgs>, T, "create", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Create many Jobs.
     * @param {JobCreateManyArgs} args - Arguments to create many Jobs.
     * @example
     * // Create many Jobs
     * const job = await prisma.job.createMany({
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     *     
     */
    createMany<T extends JobCreateManyArgs>(args?: SelectSubset<T, JobCreateManyArgs<ExtArgs>>): Prisma.PrismaPromise<BatchPayload>

    /**
     * Create many Jobs and returns the data saved in the database.
     * @param {JobCreateManyAndReturnArgs} args - Arguments to create many Jobs.
     * @example
     * // Create many Jobs
     * const job = await prisma.job.createManyAndReturn({
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * 
     * // Create many Jobs and only return the `id`
     * const jobWithIdOnly = await prisma.job.createManyAndReturn({
     *   select: { id: true },
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * 
     */
    createManyAndReturn<T extends JobCreateManyAndReturnArgs>(args?: SelectSubset<T, JobCreateManyAndReturnArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$JobPayload<ExtArgs>, T, "createManyAndReturn", GlobalOmitOptions>>

    /**
     * Delete a Job.
     * @param {JobDeleteArgs} args - Arguments to delete one Job.
     * @example
     * // Delete one Job
     * const Job = await prisma.job.delete({
     *   where: {
     *     // ... filter to delete one Job
     *   }
     * })
     * 
     */
    delete<T extends JobDeleteArgs>(args: SelectSubset<T, JobDeleteArgs<ExtArgs>>): Prisma__JobClient<$Result.GetResult<Prisma.$JobPayload<ExtArgs>, T, "delete", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Update one Job.
     * @param {JobUpdateArgs} args - Arguments to update one Job.
     * @example
     * // Update one Job
     * const job = await prisma.job.update({
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: {
     *     // ... provide data here
     *   }
     * })
     * 
     */
    update<T extends JobUpdateArgs>(args: SelectSubset<T, JobUpdateArgs<ExtArgs>>): Prisma__JobClient<$Result.GetResult<Prisma.$JobPayload<ExtArgs>, T, "update", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Delete zero or more Jobs.
     * @param {JobDeleteManyArgs} args - Arguments to filter Jobs to delete.
     * @example
     * // Delete a few Jobs
     * const { count } = await prisma.job.deleteMany({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     * 
     */
    deleteMany<T extends JobDeleteManyArgs>(args?: SelectSubset<T, JobDeleteManyArgs<ExtArgs>>): Prisma.PrismaPromise<BatchPayload>

    /**
     * Update zero or more Jobs.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {JobUpdateManyArgs} args - Arguments to update one or more rows.
     * @example
     * // Update many Jobs
     * const job = await prisma.job.updateMany({
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: {
     *     // ... provide data here
     *   }
     * })
     * 
     */
    updateMany<T extends JobUpdateManyArgs>(args: SelectSubset<T, JobUpdateManyArgs<ExtArgs>>): Prisma.PrismaPromise<BatchPayload>

    /**
     * Update zero or more Jobs and returns the data updated in the database.
     * @param {JobUpdateManyAndReturnArgs} args - Arguments to update many Jobs.
     * @example
     * // Update many Jobs
     * const job = await prisma.job.updateManyAndReturn({
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * 
     * // Update zero or more Jobs and only return the `id`
     * const jobWithIdOnly = await prisma.job.updateManyAndReturn({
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
    updateManyAndReturn<T extends JobUpdateManyAndReturnArgs>(args: SelectSubset<T, JobUpdateManyAndReturnArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$JobPayload<ExtArgs>, T, "updateManyAndReturn", GlobalOmitOptions>>

    /**
     * Create or update one Job.
     * @param {JobUpsertArgs} args - Arguments to update or create a Job.
     * @example
     * // Update or create a Job
     * const job = await prisma.job.upsert({
     *   create: {
     *     // ... data to create a Job
     *   },
     *   update: {
     *     // ... in case it already exists, update
     *   },
     *   where: {
     *     // ... the filter for the Job we want to update
     *   }
     * })
     */
    upsert<T extends JobUpsertArgs>(args: SelectSubset<T, JobUpsertArgs<ExtArgs>>): Prisma__JobClient<$Result.GetResult<Prisma.$JobPayload<ExtArgs>, T, "upsert", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>


    /**
     * Count the number of Jobs.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {JobCountArgs} args - Arguments to filter Jobs to count.
     * @example
     * // Count the number of Jobs
     * const count = await prisma.job.count({
     *   where: {
     *     // ... the filter for the Jobs we want to count
     *   }
     * })
    **/
    count<T extends JobCountArgs>(
      args?: Subset<T, JobCountArgs>,
    ): Prisma.PrismaPromise<
      T extends $Utils.Record<'select', any>
        ? T['select'] extends true
          ? number
          : GetScalarType<T['select'], JobCountAggregateOutputType>
        : number
    >

    /**
     * Allows you to perform aggregations operations on a Job.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {JobAggregateArgs} args - Select which aggregations you would like to apply and on what fields.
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
    aggregate<T extends JobAggregateArgs>(args: Subset<T, JobAggregateArgs>): Prisma.PrismaPromise<GetJobAggregateType<T>>

    /**
     * Group by Job.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {JobGroupByArgs} args - Group by arguments.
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
      T extends JobGroupByArgs,
      HasSelectOrTake extends Or<
        Extends<'skip', Keys<T>>,
        Extends<'take', Keys<T>>
      >,
      OrderByArg extends True extends HasSelectOrTake
        ? { orderBy: JobGroupByArgs['orderBy'] }
        : { orderBy?: JobGroupByArgs['orderBy'] },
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
    >(args: SubsetIntersection<T, JobGroupByArgs, OrderByArg> & InputErrors): {} extends InputErrors ? GetJobGroupByPayload<T> : Prisma.PrismaPromise<InputErrors>
  /**
   * Fields of the Job model
   */
  readonly fields: JobFieldRefs;
  }

  /**
   * The delegate class that acts as a "Promise-like" for Job.
   * Why is this prefixed with `Prisma__`?
   * Because we want to prevent naming conflicts as mentioned in
   * https://github.com/prisma/prisma-client-js/issues/707
   */
  export interface Prisma__JobClient<T, Null = never, ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs, GlobalOmitOptions = {}> extends Prisma.PrismaPromise<T> {
    readonly [Symbol.toStringTag]: "PrismaPromise"
    createdBy<T extends UserDefaultArgs<ExtArgs> = {}>(args?: Subset<T, UserDefaultArgs<ExtArgs>>): Prisma__UserClient<$Result.GetResult<Prisma.$UserPayload<ExtArgs>, T, "findUniqueOrThrow", GlobalOmitOptions> | Null, Null, ExtArgs, GlobalOmitOptions>
    link<T extends Job$linkArgs<ExtArgs> = {}>(args?: Subset<T, Job$linkArgs<ExtArgs>>): Prisma__ResumeLinkClient<$Result.GetResult<Prisma.$ResumeLinkPayload<ExtArgs>, T, "findUniqueOrThrow", GlobalOmitOptions> | null, null, ExtArgs, GlobalOmitOptions>
    profile<T extends Job$profileArgs<ExtArgs> = {}>(args?: Subset<T, Job$profileArgs<ExtArgs>>): Prisma__ProfileDataClient<$Result.GetResult<Prisma.$ProfileDataPayload<ExtArgs>, T, "findUniqueOrThrow", GlobalOmitOptions> | null, null, ExtArgs, GlobalOmitOptions>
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
   * Fields of the Job model
   */
  interface JobFieldRefs {
    readonly id: FieldRef<"Job", 'String'>
    readonly type: FieldRef<"Job", 'JobType'>
    readonly status: FieldRef<"Job", 'JobStatus'>
    readonly fileName: FieldRef<"Job", 'String'>
    readonly file: FieldRef<"Job", 'Bytes'>
    readonly input: FieldRef<"Job", 'Json'>
    readonly result: FieldRef<"Job", 'Json'>
    readonly pdf: FieldRef<"Job", 'Bytes'>
    readonly problem: FieldRef<"Job", 'String'>
    readonly usePeriodStart: FieldRef<"Job", 'DateTime'>
    readonly limitsId: FieldRef<"Job", 'String'>
    readonly attempts: FieldRef<"Job", 'Int'>
    readonly lockedUntil: FieldRef<"Job", 'DateTime'>
    readonly keptUntil: FieldRef<"Job", 'DateTime'>
    readonly linkId: FieldRef<"Job", 'String'>
    readonly page: FieldRef<"Job", 'String'>
    readonly profileDataId: FieldRef<"Job", 'String'>
    readonly createdById: FieldRef<"Job", 'String'>
    readonly createdAt: FieldRef<"Job", 'DateTime'>
    readonly finishedAt: FieldRef<"Job", 'DateTime'>
    readonly usedAt: FieldRef<"Job", 'DateTime'>
  }
    

  // Custom InputTypes
  /**
   * Job findUnique
   */
  export type JobFindUniqueArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Job
     */
    select?: JobSelect<ExtArgs> | null
    /**
     * Omit specific fields from the Job
     */
    omit?: JobOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: JobInclude<ExtArgs> | null
    /**
     * Filter, which Job to fetch.
     */
    where: JobWhereUniqueInput
  }

  /**
   * Job findUniqueOrThrow
   */
  export type JobFindUniqueOrThrowArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Job
     */
    select?: JobSelect<ExtArgs> | null
    /**
     * Omit specific fields from the Job
     */
    omit?: JobOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: JobInclude<ExtArgs> | null
    /**
     * Filter, which Job to fetch.
     */
    where: JobWhereUniqueInput
  }

  /**
   * Job findFirst
   */
  export type JobFindFirstArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Job
     */
    select?: JobSelect<ExtArgs> | null
    /**
     * Omit specific fields from the Job
     */
    omit?: JobOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: JobInclude<ExtArgs> | null
    /**
     * Filter, which Job to fetch.
     */
    where?: JobWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of Jobs to fetch.
     */
    orderBy?: JobOrderByWithRelationInput | JobOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for searching for Jobs.
     */
    cursor?: JobWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` Jobs from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` Jobs.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/distinct Distinct Docs}
     * 
     * Filter by unique combinations of Jobs.
     */
    distinct?: JobScalarFieldEnum | JobScalarFieldEnum[]
  }

  /**
   * Job findFirstOrThrow
   */
  export type JobFindFirstOrThrowArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Job
     */
    select?: JobSelect<ExtArgs> | null
    /**
     * Omit specific fields from the Job
     */
    omit?: JobOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: JobInclude<ExtArgs> | null
    /**
     * Filter, which Job to fetch.
     */
    where?: JobWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of Jobs to fetch.
     */
    orderBy?: JobOrderByWithRelationInput | JobOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for searching for Jobs.
     */
    cursor?: JobWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` Jobs from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` Jobs.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/distinct Distinct Docs}
     * 
     * Filter by unique combinations of Jobs.
     */
    distinct?: JobScalarFieldEnum | JobScalarFieldEnum[]
  }

  /**
   * Job findMany
   */
  export type JobFindManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Job
     */
    select?: JobSelect<ExtArgs> | null
    /**
     * Omit specific fields from the Job
     */
    omit?: JobOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: JobInclude<ExtArgs> | null
    /**
     * Filter, which Jobs to fetch.
     */
    where?: JobWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of Jobs to fetch.
     */
    orderBy?: JobOrderByWithRelationInput | JobOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for listing Jobs.
     */
    cursor?: JobWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` Jobs from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` Jobs.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/distinct Distinct Docs}
     * 
     * Filter by unique combinations of Jobs.
     */
    distinct?: JobScalarFieldEnum | JobScalarFieldEnum[]
  }

  /**
   * Job create
   */
  export type JobCreateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Job
     */
    select?: JobSelect<ExtArgs> | null
    /**
     * Omit specific fields from the Job
     */
    omit?: JobOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: JobInclude<ExtArgs> | null
    /**
     * The data needed to create a Job.
     */
    data: XOR<JobCreateInput, JobUncheckedCreateInput>
  }

  /**
   * Job createMany
   */
  export type JobCreateManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * The data used to create many Jobs.
     */
    data: JobCreateManyInput | JobCreateManyInput[]
    skipDuplicates?: boolean
  }

  /**
   * Job createManyAndReturn
   */
  export type JobCreateManyAndReturnArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Job
     */
    select?: JobSelectCreateManyAndReturn<ExtArgs> | null
    /**
     * Omit specific fields from the Job
     */
    omit?: JobOmit<ExtArgs> | null
    /**
     * The data used to create many Jobs.
     */
    data: JobCreateManyInput | JobCreateManyInput[]
    skipDuplicates?: boolean
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: JobIncludeCreateManyAndReturn<ExtArgs> | null
  }

  /**
   * Job update
   */
  export type JobUpdateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Job
     */
    select?: JobSelect<ExtArgs> | null
    /**
     * Omit specific fields from the Job
     */
    omit?: JobOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: JobInclude<ExtArgs> | null
    /**
     * The data needed to update a Job.
     */
    data: XOR<JobUpdateInput, JobUncheckedUpdateInput>
    /**
     * Choose, which Job to update.
     */
    where: JobWhereUniqueInput
  }

  /**
   * Job updateMany
   */
  export type JobUpdateManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * The data used to update Jobs.
     */
    data: XOR<JobUpdateManyMutationInput, JobUncheckedUpdateManyInput>
    /**
     * Filter which Jobs to update
     */
    where?: JobWhereInput
    /**
     * Limit how many Jobs to update.
     */
    limit?: number
  }

  /**
   * Job updateManyAndReturn
   */
  export type JobUpdateManyAndReturnArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Job
     */
    select?: JobSelectUpdateManyAndReturn<ExtArgs> | null
    /**
     * Omit specific fields from the Job
     */
    omit?: JobOmit<ExtArgs> | null
    /**
     * The data used to update Jobs.
     */
    data: XOR<JobUpdateManyMutationInput, JobUncheckedUpdateManyInput>
    /**
     * Filter which Jobs to update
     */
    where?: JobWhereInput
    /**
     * Limit how many Jobs to update.
     */
    limit?: number
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: JobIncludeUpdateManyAndReturn<ExtArgs> | null
  }

  /**
   * Job upsert
   */
  export type JobUpsertArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Job
     */
    select?: JobSelect<ExtArgs> | null
    /**
     * Omit specific fields from the Job
     */
    omit?: JobOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: JobInclude<ExtArgs> | null
    /**
     * The filter to search for the Job to update in case it exists.
     */
    where: JobWhereUniqueInput
    /**
     * In case the Job found by the `where` argument doesn't exist, create a new Job with this data.
     */
    create: XOR<JobCreateInput, JobUncheckedCreateInput>
    /**
     * In case the Job was found with the provided `where` argument, update it with this data.
     */
    update: XOR<JobUpdateInput, JobUncheckedUpdateInput>
  }

  /**
   * Job delete
   */
  export type JobDeleteArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Job
     */
    select?: JobSelect<ExtArgs> | null
    /**
     * Omit specific fields from the Job
     */
    omit?: JobOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: JobInclude<ExtArgs> | null
    /**
     * Filter which Job to delete.
     */
    where: JobWhereUniqueInput
  }

  /**
   * Job deleteMany
   */
  export type JobDeleteManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Filter which Jobs to delete
     */
    where?: JobWhereInput
    /**
     * Limit how many Jobs to delete.
     */
    limit?: number
  }

  /**
   * Job.link
   */
  export type Job$linkArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the ResumeLink
     */
    select?: ResumeLinkSelect<ExtArgs> | null
    /**
     * Omit specific fields from the ResumeLink
     */
    omit?: ResumeLinkOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: ResumeLinkInclude<ExtArgs> | null
    where?: ResumeLinkWhereInput
  }

  /**
   * Job.profile
   */
  export type Job$profileArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the ProfileData
     */
    select?: ProfileDataSelect<ExtArgs> | null
    /**
     * Omit specific fields from the ProfileData
     */
    omit?: ProfileDataOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: ProfileDataInclude<ExtArgs> | null
    where?: ProfileDataWhereInput
  }

  /**
   * Job without action
   */
  export type JobDefaultArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Job
     */
    select?: JobSelect<ExtArgs> | null
    /**
     * Omit specific fields from the Job
     */
    omit?: JobOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: JobInclude<ExtArgs> | null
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
    createdAt: 'createdAt',
    deletedAt: 'deletedAt',
    sharingBlockedAt: 'sharingBlockedAt',
    organizationId: 'organizationId',
    deactivatedAt: 'deactivatedAt'
  };

  export type UserScalarFieldEnum = (typeof UserScalarFieldEnum)[keyof typeof UserScalarFieldEnum]


  export const OrganizationScalarFieldEnum: {
    id: 'id',
    name: 'name',
    limitsId: 'limitsId',
    createdAt: 'createdAt'
  };

  export type OrganizationScalarFieldEnum = (typeof OrganizationScalarFieldEnum)[keyof typeof OrganizationScalarFieldEnum]


  export const OrganizationBrandScalarFieldEnum: {
    organizationId: 'organizationId',
    logo: 'logo',
    website: 'website',
    email: 'email',
    phone: 'phone'
  };

  export type OrganizationBrandScalarFieldEnum = (typeof OrganizationBrandScalarFieldEnum)[keyof typeof OrganizationBrandScalarFieldEnum]


  export const ClientNameScalarFieldEnum: {
    organizationId: 'organizationId',
    key: 'key',
    name: 'name',
    shownAs: 'shownAs'
  };

  export type ClientNameScalarFieldEnum = (typeof ClientNameScalarFieldEnum)[keyof typeof ClientNameScalarFieldEnum]


  export const EmployeeScalarFieldEnum: {
    id: 'id',
    organizationId: 'organizationId',
    fullName: 'fullName',
    email: 'email',
    userId: 'userId',
    createdAt: 'createdAt'
  };

  export type EmployeeScalarFieldEnum = (typeof EmployeeScalarFieldEnum)[keyof typeof EmployeeScalarFieldEnum]


  export const OrganizationManagerScalarFieldEnum: {
    userId: 'userId',
    organizationId: 'organizationId',
    role: 'role'
  };

  export type OrganizationManagerScalarFieldEnum = (typeof OrganizationManagerScalarFieldEnum)[keyof typeof OrganizationManagerScalarFieldEnum]


  export const UserPreferencesScalarFieldEnum: {
    userId: 'userId',
    profileList: 'profileList',
    print: 'print',
    language: 'language',
    warnAboutReaders: 'warnAboutReaders',
    updatedAt: 'updatedAt'
  };

  export type UserPreferencesScalarFieldEnum = (typeof UserPreferencesScalarFieldEnum)[keyof typeof UserPreferencesScalarFieldEnum]


  export const UsageCounterScalarFieldEnum: {
    userId: 'userId',
    metric: 'metric',
    periodStart: 'periodStart',
    days: 'days',
    value: 'value'
  };

  export type UsageCounterScalarFieldEnum = (typeof UsageCounterScalarFieldEnum)[keyof typeof UsageCounterScalarFieldEnum]


  export const AccountPlansScalarFieldEnum: {
    limitsId: 'limitsId',
    plans: 'plans',
    version: 'version'
  };

  export type AccountPlansScalarFieldEnum = (typeof AccountPlansScalarFieldEnum)[keyof typeof AccountPlansScalarFieldEnum]


  export const SiteCountScalarFieldEnum: {
    day: 'day',
    event: 'event',
    source: 'source',
    count: 'count'
  };

  export type SiteCountScalarFieldEnum = (typeof SiteCountScalarFieldEnum)[keyof typeof SiteCountScalarFieldEnum]


  export const ProfileDataScalarFieldEnum: {
    id: 'id',
    title: 'title',
    project: 'project',
    content: 'content',
    createdById: 'createdById',
    organizationId: 'organizationId',
    employeeId: 'employeeId',
    visibility: 'visibility',
    createdAt: 'createdAt',
    updatedAt: 'updatedAt'
  };

  export type ProfileDataScalarFieldEnum = (typeof ProfileDataScalarFieldEnum)[keyof typeof ProfileDataScalarFieldEnum]


  export const ResumeLinkScalarFieldEnum: {
    id: 'id',
    code: 'code',
    profileDataId: 'profileDataId',
    hidden: 'hidden',
    anonymous: 'anonymous',
    alias: 'alias',
    access: 'access',
    templateId: 'templateId',
    settings: 'settings',
    createdById: 'createdById',
    createdAt: 'createdAt',
    updatedAt: 'updatedAt'
  };

  export type ResumeLinkScalarFieldEnum = (typeof ResumeLinkScalarFieldEnum)[keyof typeof ResumeLinkScalarFieldEnum]


  export const PageTicketScalarFieldEnum: {
    id: 'id',
    linkId: 'linkId',
    page: 'page',
    request: 'request',
    createdAt: 'createdAt',
    keptUntil: 'keptUntil',
    lockedUntil: 'lockedUntil'
  };

  export type PageTicketScalarFieldEnum = (typeof PageTicketScalarFieldEnum)[keyof typeof PageTicketScalarFieldEnum]


  export const JobScalarFieldEnum: {
    id: 'id',
    type: 'type',
    status: 'status',
    fileName: 'fileName',
    file: 'file',
    input: 'input',
    result: 'result',
    pdf: 'pdf',
    problem: 'problem',
    usePeriodStart: 'usePeriodStart',
    limitsId: 'limitsId',
    attempts: 'attempts',
    lockedUntil: 'lockedUntil',
    keptUntil: 'keptUntil',
    linkId: 'linkId',
    page: 'page',
    profileDataId: 'profileDataId',
    createdById: 'createdById',
    createdAt: 'createdAt',
    finishedAt: 'finishedAt',
    usedAt: 'usedAt'
  };

  export type JobScalarFieldEnum = (typeof JobScalarFieldEnum)[keyof typeof JobScalarFieldEnum]


  export const SortOrder: {
    asc: 'asc',
    desc: 'desc'
  };

  export type SortOrder = (typeof SortOrder)[keyof typeof SortOrder]


  export const NullableJsonNullValueInput: {
    DbNull: typeof DbNull,
    JsonNull: typeof JsonNull
  };

  export type NullableJsonNullValueInput = (typeof NullableJsonNullValueInput)[keyof typeof NullableJsonNullValueInput]


  export const JsonNullValueInput: {
    JsonNull: typeof JsonNull
  };

  export type JsonNullValueInput = (typeof JsonNullValueInput)[keyof typeof JsonNullValueInput]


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


  export const JsonNullValueFilter: {
    DbNull: typeof DbNull,
    JsonNull: typeof JsonNull,
    AnyNull: typeof AnyNull
  };

  export type JsonNullValueFilter = (typeof JsonNullValueFilter)[keyof typeof JsonNullValueFilter]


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
   * Reference to a field of type 'ManagerRole'
   */
  export type EnumManagerRoleFieldRefInput<$PrismaModel> = FieldRefInputType<$PrismaModel, 'ManagerRole'>
    


  /**
   * Reference to a field of type 'ManagerRole[]'
   */
  export type ListEnumManagerRoleFieldRefInput<$PrismaModel> = FieldRefInputType<$PrismaModel, 'ManagerRole[]'>
    


  /**
   * Reference to a field of type 'Json'
   */
  export type JsonFieldRefInput<$PrismaModel> = FieldRefInputType<$PrismaModel, 'Json'>
    


  /**
   * Reference to a field of type 'QueryMode'
   */
  export type EnumQueryModeFieldRefInput<$PrismaModel> = FieldRefInputType<$PrismaModel, 'QueryMode'>
    


  /**
   * Reference to a field of type 'Boolean'
   */
  export type BooleanFieldRefInput<$PrismaModel> = FieldRefInputType<$PrismaModel, 'Boolean'>
    


  /**
   * Reference to a field of type 'Int'
   */
  export type IntFieldRefInput<$PrismaModel> = FieldRefInputType<$PrismaModel, 'Int'>
    


  /**
   * Reference to a field of type 'Int[]'
   */
  export type ListIntFieldRefInput<$PrismaModel> = FieldRefInputType<$PrismaModel, 'Int[]'>
    


  /**
   * Reference to a field of type 'ProfileVisibility'
   */
  export type EnumProfileVisibilityFieldRefInput<$PrismaModel> = FieldRefInputType<$PrismaModel, 'ProfileVisibility'>
    


  /**
   * Reference to a field of type 'ProfileVisibility[]'
   */
  export type ListEnumProfileVisibilityFieldRefInput<$PrismaModel> = FieldRefInputType<$PrismaModel, 'ProfileVisibility[]'>
    


  /**
   * Reference to a field of type 'LinkAccess'
   */
  export type EnumLinkAccessFieldRefInput<$PrismaModel> = FieldRefInputType<$PrismaModel, 'LinkAccess'>
    


  /**
   * Reference to a field of type 'LinkAccess[]'
   */
  export type ListEnumLinkAccessFieldRefInput<$PrismaModel> = FieldRefInputType<$PrismaModel, 'LinkAccess[]'>
    


  /**
   * Reference to a field of type 'JobType'
   */
  export type EnumJobTypeFieldRefInput<$PrismaModel> = FieldRefInputType<$PrismaModel, 'JobType'>
    


  /**
   * Reference to a field of type 'JobType[]'
   */
  export type ListEnumJobTypeFieldRefInput<$PrismaModel> = FieldRefInputType<$PrismaModel, 'JobType[]'>
    


  /**
   * Reference to a field of type 'JobStatus'
   */
  export type EnumJobStatusFieldRefInput<$PrismaModel> = FieldRefInputType<$PrismaModel, 'JobStatus'>
    


  /**
   * Reference to a field of type 'JobStatus[]'
   */
  export type ListEnumJobStatusFieldRefInput<$PrismaModel> = FieldRefInputType<$PrismaModel, 'JobStatus[]'>
    


  /**
   * Reference to a field of type 'Bytes'
   */
  export type BytesFieldRefInput<$PrismaModel> = FieldRefInputType<$PrismaModel, 'Bytes'>
    


  /**
   * Reference to a field of type 'Bytes[]'
   */
  export type ListBytesFieldRefInput<$PrismaModel> = FieldRefInputType<$PrismaModel, 'Bytes[]'>
    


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
    createdAt?: DateTimeFilter<"User"> | Date | string
    deletedAt?: DateTimeNullableFilter<"User"> | Date | string | null
    sharingBlockedAt?: DateTimeNullableFilter<"User"> | Date | string | null
    organizationId?: StringNullableFilter<"User"> | string | null
    deactivatedAt?: DateTimeNullableFilter<"User"> | Date | string | null
    organization?: XOR<OrganizationNullableScalarRelationFilter, OrganizationWhereInput> | null
    employee?: XOR<EmployeeNullableScalarRelationFilter, EmployeeWhereInput> | null
    manager?: XOR<OrganizationManagerNullableScalarRelationFilter, OrganizationManagerWhereInput> | null
    profileData?: ProfileDataListRelationFilter
    jobs?: JobListRelationFilter
    preferences?: XOR<UserPreferencesNullableScalarRelationFilter, UserPreferencesWhereInput> | null
    resumeLinks?: ResumeLinkListRelationFilter
  }

  export type UserOrderByWithRelationInput = {
    id?: SortOrder
    createdAt?: SortOrder
    deletedAt?: SortOrderInput | SortOrder
    sharingBlockedAt?: SortOrderInput | SortOrder
    organizationId?: SortOrderInput | SortOrder
    deactivatedAt?: SortOrderInput | SortOrder
    organization?: OrganizationOrderByWithRelationInput
    employee?: EmployeeOrderByWithRelationInput
    manager?: OrganizationManagerOrderByWithRelationInput
    profileData?: ProfileDataOrderByRelationAggregateInput
    jobs?: JobOrderByRelationAggregateInput
    preferences?: UserPreferencesOrderByWithRelationInput
    resumeLinks?: ResumeLinkOrderByRelationAggregateInput
  }

  export type UserWhereUniqueInput = Prisma.AtLeast<{
    id?: string
    AND?: UserWhereInput | UserWhereInput[]
    OR?: UserWhereInput[]
    NOT?: UserWhereInput | UserWhereInput[]
    createdAt?: DateTimeFilter<"User"> | Date | string
    deletedAt?: DateTimeNullableFilter<"User"> | Date | string | null
    sharingBlockedAt?: DateTimeNullableFilter<"User"> | Date | string | null
    organizationId?: StringNullableFilter<"User"> | string | null
    deactivatedAt?: DateTimeNullableFilter<"User"> | Date | string | null
    organization?: XOR<OrganizationNullableScalarRelationFilter, OrganizationWhereInput> | null
    employee?: XOR<EmployeeNullableScalarRelationFilter, EmployeeWhereInput> | null
    manager?: XOR<OrganizationManagerNullableScalarRelationFilter, OrganizationManagerWhereInput> | null
    profileData?: ProfileDataListRelationFilter
    jobs?: JobListRelationFilter
    preferences?: XOR<UserPreferencesNullableScalarRelationFilter, UserPreferencesWhereInput> | null
    resumeLinks?: ResumeLinkListRelationFilter
  }, "id">

  export type UserOrderByWithAggregationInput = {
    id?: SortOrder
    createdAt?: SortOrder
    deletedAt?: SortOrderInput | SortOrder
    sharingBlockedAt?: SortOrderInput | SortOrder
    organizationId?: SortOrderInput | SortOrder
    deactivatedAt?: SortOrderInput | SortOrder
    _count?: UserCountOrderByAggregateInput
    _max?: UserMaxOrderByAggregateInput
    _min?: UserMinOrderByAggregateInput
  }

  export type UserScalarWhereWithAggregatesInput = {
    AND?: UserScalarWhereWithAggregatesInput | UserScalarWhereWithAggregatesInput[]
    OR?: UserScalarWhereWithAggregatesInput[]
    NOT?: UserScalarWhereWithAggregatesInput | UserScalarWhereWithAggregatesInput[]
    id?: StringWithAggregatesFilter<"User"> | string
    createdAt?: DateTimeWithAggregatesFilter<"User"> | Date | string
    deletedAt?: DateTimeNullableWithAggregatesFilter<"User"> | Date | string | null
    sharingBlockedAt?: DateTimeNullableWithAggregatesFilter<"User"> | Date | string | null
    organizationId?: StringNullableWithAggregatesFilter<"User"> | string | null
    deactivatedAt?: DateTimeNullableWithAggregatesFilter<"User"> | Date | string | null
  }

  export type OrganizationWhereInput = {
    AND?: OrganizationWhereInput | OrganizationWhereInput[]
    OR?: OrganizationWhereInput[]
    NOT?: OrganizationWhereInput | OrganizationWhereInput[]
    id?: StringFilter<"Organization"> | string
    name?: StringFilter<"Organization"> | string
    limitsId?: StringFilter<"Organization"> | string
    createdAt?: DateTimeFilter<"Organization"> | Date | string
    users?: UserListRelationFilter
    managers?: OrganizationManagerListRelationFilter
    employees?: EmployeeListRelationFilter
    profileData?: ProfileDataListRelationFilter
    brand?: XOR<OrganizationBrandNullableScalarRelationFilter, OrganizationBrandWhereInput> | null
    clientNames?: ClientNameListRelationFilter
  }

  export type OrganizationOrderByWithRelationInput = {
    id?: SortOrder
    name?: SortOrder
    limitsId?: SortOrder
    createdAt?: SortOrder
    users?: UserOrderByRelationAggregateInput
    managers?: OrganizationManagerOrderByRelationAggregateInput
    employees?: EmployeeOrderByRelationAggregateInput
    profileData?: ProfileDataOrderByRelationAggregateInput
    brand?: OrganizationBrandOrderByWithRelationInput
    clientNames?: ClientNameOrderByRelationAggregateInput
  }

  export type OrganizationWhereUniqueInput = Prisma.AtLeast<{
    id?: string
    AND?: OrganizationWhereInput | OrganizationWhereInput[]
    OR?: OrganizationWhereInput[]
    NOT?: OrganizationWhereInput | OrganizationWhereInput[]
    name?: StringFilter<"Organization"> | string
    limitsId?: StringFilter<"Organization"> | string
    createdAt?: DateTimeFilter<"Organization"> | Date | string
    users?: UserListRelationFilter
    managers?: OrganizationManagerListRelationFilter
    employees?: EmployeeListRelationFilter
    profileData?: ProfileDataListRelationFilter
    brand?: XOR<OrganizationBrandNullableScalarRelationFilter, OrganizationBrandWhereInput> | null
    clientNames?: ClientNameListRelationFilter
  }, "id">

  export type OrganizationOrderByWithAggregationInput = {
    id?: SortOrder
    name?: SortOrder
    limitsId?: SortOrder
    createdAt?: SortOrder
    _count?: OrganizationCountOrderByAggregateInput
    _max?: OrganizationMaxOrderByAggregateInput
    _min?: OrganizationMinOrderByAggregateInput
  }

  export type OrganizationScalarWhereWithAggregatesInput = {
    AND?: OrganizationScalarWhereWithAggregatesInput | OrganizationScalarWhereWithAggregatesInput[]
    OR?: OrganizationScalarWhereWithAggregatesInput[]
    NOT?: OrganizationScalarWhereWithAggregatesInput | OrganizationScalarWhereWithAggregatesInput[]
    id?: StringWithAggregatesFilter<"Organization"> | string
    name?: StringWithAggregatesFilter<"Organization"> | string
    limitsId?: StringWithAggregatesFilter<"Organization"> | string
    createdAt?: DateTimeWithAggregatesFilter<"Organization"> | Date | string
  }

  export type OrganizationBrandWhereInput = {
    AND?: OrganizationBrandWhereInput | OrganizationBrandWhereInput[]
    OR?: OrganizationBrandWhereInput[]
    NOT?: OrganizationBrandWhereInput | OrganizationBrandWhereInput[]
    organizationId?: StringFilter<"OrganizationBrand"> | string
    logo?: StringNullableFilter<"OrganizationBrand"> | string | null
    website?: StringFilter<"OrganizationBrand"> | string
    email?: StringFilter<"OrganizationBrand"> | string
    phone?: StringFilter<"OrganizationBrand"> | string
    organization?: XOR<OrganizationScalarRelationFilter, OrganizationWhereInput>
  }

  export type OrganizationBrandOrderByWithRelationInput = {
    organizationId?: SortOrder
    logo?: SortOrderInput | SortOrder
    website?: SortOrder
    email?: SortOrder
    phone?: SortOrder
    organization?: OrganizationOrderByWithRelationInput
  }

  export type OrganizationBrandWhereUniqueInput = Prisma.AtLeast<{
    organizationId?: string
    AND?: OrganizationBrandWhereInput | OrganizationBrandWhereInput[]
    OR?: OrganizationBrandWhereInput[]
    NOT?: OrganizationBrandWhereInput | OrganizationBrandWhereInput[]
    logo?: StringNullableFilter<"OrganizationBrand"> | string | null
    website?: StringFilter<"OrganizationBrand"> | string
    email?: StringFilter<"OrganizationBrand"> | string
    phone?: StringFilter<"OrganizationBrand"> | string
    organization?: XOR<OrganizationScalarRelationFilter, OrganizationWhereInput>
  }, "organizationId">

  export type OrganizationBrandOrderByWithAggregationInput = {
    organizationId?: SortOrder
    logo?: SortOrderInput | SortOrder
    website?: SortOrder
    email?: SortOrder
    phone?: SortOrder
    _count?: OrganizationBrandCountOrderByAggregateInput
    _max?: OrganizationBrandMaxOrderByAggregateInput
    _min?: OrganizationBrandMinOrderByAggregateInput
  }

  export type OrganizationBrandScalarWhereWithAggregatesInput = {
    AND?: OrganizationBrandScalarWhereWithAggregatesInput | OrganizationBrandScalarWhereWithAggregatesInput[]
    OR?: OrganizationBrandScalarWhereWithAggregatesInput[]
    NOT?: OrganizationBrandScalarWhereWithAggregatesInput | OrganizationBrandScalarWhereWithAggregatesInput[]
    organizationId?: StringWithAggregatesFilter<"OrganizationBrand"> | string
    logo?: StringNullableWithAggregatesFilter<"OrganizationBrand"> | string | null
    website?: StringWithAggregatesFilter<"OrganizationBrand"> | string
    email?: StringWithAggregatesFilter<"OrganizationBrand"> | string
    phone?: StringWithAggregatesFilter<"OrganizationBrand"> | string
  }

  export type ClientNameWhereInput = {
    AND?: ClientNameWhereInput | ClientNameWhereInput[]
    OR?: ClientNameWhereInput[]
    NOT?: ClientNameWhereInput | ClientNameWhereInput[]
    organizationId?: StringFilter<"ClientName"> | string
    key?: StringFilter<"ClientName"> | string
    name?: StringFilter<"ClientName"> | string
    shownAs?: StringFilter<"ClientName"> | string
    organization?: XOR<OrganizationScalarRelationFilter, OrganizationWhereInput>
  }

  export type ClientNameOrderByWithRelationInput = {
    organizationId?: SortOrder
    key?: SortOrder
    name?: SortOrder
    shownAs?: SortOrder
    organization?: OrganizationOrderByWithRelationInput
  }

  export type ClientNameWhereUniqueInput = Prisma.AtLeast<{
    organizationId_key?: ClientNameOrganizationIdKeyCompoundUniqueInput
    AND?: ClientNameWhereInput | ClientNameWhereInput[]
    OR?: ClientNameWhereInput[]
    NOT?: ClientNameWhereInput | ClientNameWhereInput[]
    organizationId?: StringFilter<"ClientName"> | string
    key?: StringFilter<"ClientName"> | string
    name?: StringFilter<"ClientName"> | string
    shownAs?: StringFilter<"ClientName"> | string
    organization?: XOR<OrganizationScalarRelationFilter, OrganizationWhereInput>
  }, "organizationId_key">

  export type ClientNameOrderByWithAggregationInput = {
    organizationId?: SortOrder
    key?: SortOrder
    name?: SortOrder
    shownAs?: SortOrder
    _count?: ClientNameCountOrderByAggregateInput
    _max?: ClientNameMaxOrderByAggregateInput
    _min?: ClientNameMinOrderByAggregateInput
  }

  export type ClientNameScalarWhereWithAggregatesInput = {
    AND?: ClientNameScalarWhereWithAggregatesInput | ClientNameScalarWhereWithAggregatesInput[]
    OR?: ClientNameScalarWhereWithAggregatesInput[]
    NOT?: ClientNameScalarWhereWithAggregatesInput | ClientNameScalarWhereWithAggregatesInput[]
    organizationId?: StringWithAggregatesFilter<"ClientName"> | string
    key?: StringWithAggregatesFilter<"ClientName"> | string
    name?: StringWithAggregatesFilter<"ClientName"> | string
    shownAs?: StringWithAggregatesFilter<"ClientName"> | string
  }

  export type EmployeeWhereInput = {
    AND?: EmployeeWhereInput | EmployeeWhereInput[]
    OR?: EmployeeWhereInput[]
    NOT?: EmployeeWhereInput | EmployeeWhereInput[]
    id?: StringFilter<"Employee"> | string
    organizationId?: StringFilter<"Employee"> | string
    fullName?: StringFilter<"Employee"> | string
    email?: StringNullableFilter<"Employee"> | string | null
    userId?: StringNullableFilter<"Employee"> | string | null
    createdAt?: DateTimeFilter<"Employee"> | Date | string
    organization?: XOR<OrganizationScalarRelationFilter, OrganizationWhereInput>
    user?: XOR<UserNullableScalarRelationFilter, UserWhereInput> | null
    profileData?: ProfileDataListRelationFilter
  }

  export type EmployeeOrderByWithRelationInput = {
    id?: SortOrder
    organizationId?: SortOrder
    fullName?: SortOrder
    email?: SortOrderInput | SortOrder
    userId?: SortOrderInput | SortOrder
    createdAt?: SortOrder
    organization?: OrganizationOrderByWithRelationInput
    user?: UserOrderByWithRelationInput
    profileData?: ProfileDataOrderByRelationAggregateInput
  }

  export type EmployeeWhereUniqueInput = Prisma.AtLeast<{
    id?: string
    userId?: string
    AND?: EmployeeWhereInput | EmployeeWhereInput[]
    OR?: EmployeeWhereInput[]
    NOT?: EmployeeWhereInput | EmployeeWhereInput[]
    organizationId?: StringFilter<"Employee"> | string
    fullName?: StringFilter<"Employee"> | string
    email?: StringNullableFilter<"Employee"> | string | null
    createdAt?: DateTimeFilter<"Employee"> | Date | string
    organization?: XOR<OrganizationScalarRelationFilter, OrganizationWhereInput>
    user?: XOR<UserNullableScalarRelationFilter, UserWhereInput> | null
    profileData?: ProfileDataListRelationFilter
  }, "id" | "userId">

  export type EmployeeOrderByWithAggregationInput = {
    id?: SortOrder
    organizationId?: SortOrder
    fullName?: SortOrder
    email?: SortOrderInput | SortOrder
    userId?: SortOrderInput | SortOrder
    createdAt?: SortOrder
    _count?: EmployeeCountOrderByAggregateInput
    _max?: EmployeeMaxOrderByAggregateInput
    _min?: EmployeeMinOrderByAggregateInput
  }

  export type EmployeeScalarWhereWithAggregatesInput = {
    AND?: EmployeeScalarWhereWithAggregatesInput | EmployeeScalarWhereWithAggregatesInput[]
    OR?: EmployeeScalarWhereWithAggregatesInput[]
    NOT?: EmployeeScalarWhereWithAggregatesInput | EmployeeScalarWhereWithAggregatesInput[]
    id?: StringWithAggregatesFilter<"Employee"> | string
    organizationId?: StringWithAggregatesFilter<"Employee"> | string
    fullName?: StringWithAggregatesFilter<"Employee"> | string
    email?: StringNullableWithAggregatesFilter<"Employee"> | string | null
    userId?: StringNullableWithAggregatesFilter<"Employee"> | string | null
    createdAt?: DateTimeWithAggregatesFilter<"Employee"> | Date | string
  }

  export type OrganizationManagerWhereInput = {
    AND?: OrganizationManagerWhereInput | OrganizationManagerWhereInput[]
    OR?: OrganizationManagerWhereInput[]
    NOT?: OrganizationManagerWhereInput | OrganizationManagerWhereInput[]
    userId?: StringFilter<"OrganizationManager"> | string
    organizationId?: StringFilter<"OrganizationManager"> | string
    role?: EnumManagerRoleFilter<"OrganizationManager"> | $Enums.ManagerRole
    user?: XOR<UserScalarRelationFilter, UserWhereInput>
    organization?: XOR<OrganizationScalarRelationFilter, OrganizationWhereInput>
  }

  export type OrganizationManagerOrderByWithRelationInput = {
    userId?: SortOrder
    organizationId?: SortOrder
    role?: SortOrder
    user?: UserOrderByWithRelationInput
    organization?: OrganizationOrderByWithRelationInput
  }

  export type OrganizationManagerWhereUniqueInput = Prisma.AtLeast<{
    userId?: string
    AND?: OrganizationManagerWhereInput | OrganizationManagerWhereInput[]
    OR?: OrganizationManagerWhereInput[]
    NOT?: OrganizationManagerWhereInput | OrganizationManagerWhereInput[]
    organizationId?: StringFilter<"OrganizationManager"> | string
    role?: EnumManagerRoleFilter<"OrganizationManager"> | $Enums.ManagerRole
    user?: XOR<UserScalarRelationFilter, UserWhereInput>
    organization?: XOR<OrganizationScalarRelationFilter, OrganizationWhereInput>
  }, "userId">

  export type OrganizationManagerOrderByWithAggregationInput = {
    userId?: SortOrder
    organizationId?: SortOrder
    role?: SortOrder
    _count?: OrganizationManagerCountOrderByAggregateInput
    _max?: OrganizationManagerMaxOrderByAggregateInput
    _min?: OrganizationManagerMinOrderByAggregateInput
  }

  export type OrganizationManagerScalarWhereWithAggregatesInput = {
    AND?: OrganizationManagerScalarWhereWithAggregatesInput | OrganizationManagerScalarWhereWithAggregatesInput[]
    OR?: OrganizationManagerScalarWhereWithAggregatesInput[]
    NOT?: OrganizationManagerScalarWhereWithAggregatesInput | OrganizationManagerScalarWhereWithAggregatesInput[]
    userId?: StringWithAggregatesFilter<"OrganizationManager"> | string
    organizationId?: StringWithAggregatesFilter<"OrganizationManager"> | string
    role?: EnumManagerRoleWithAggregatesFilter<"OrganizationManager"> | $Enums.ManagerRole
  }

  export type UserPreferencesWhereInput = {
    AND?: UserPreferencesWhereInput | UserPreferencesWhereInput[]
    OR?: UserPreferencesWhereInput[]
    NOT?: UserPreferencesWhereInput | UserPreferencesWhereInput[]
    userId?: StringFilter<"UserPreferences"> | string
    profileList?: JsonNullableFilter<"UserPreferences">
    print?: JsonNullableFilter<"UserPreferences">
    language?: StringNullableFilter<"UserPreferences"> | string | null
    warnAboutReaders?: BoolNullableFilter<"UserPreferences"> | boolean | null
    updatedAt?: DateTimeFilter<"UserPreferences"> | Date | string
    user?: XOR<UserScalarRelationFilter, UserWhereInput>
  }

  export type UserPreferencesOrderByWithRelationInput = {
    userId?: SortOrder
    profileList?: SortOrderInput | SortOrder
    print?: SortOrderInput | SortOrder
    language?: SortOrderInput | SortOrder
    warnAboutReaders?: SortOrderInput | SortOrder
    updatedAt?: SortOrder
    user?: UserOrderByWithRelationInput
  }

  export type UserPreferencesWhereUniqueInput = Prisma.AtLeast<{
    userId?: string
    AND?: UserPreferencesWhereInput | UserPreferencesWhereInput[]
    OR?: UserPreferencesWhereInput[]
    NOT?: UserPreferencesWhereInput | UserPreferencesWhereInput[]
    profileList?: JsonNullableFilter<"UserPreferences">
    print?: JsonNullableFilter<"UserPreferences">
    language?: StringNullableFilter<"UserPreferences"> | string | null
    warnAboutReaders?: BoolNullableFilter<"UserPreferences"> | boolean | null
    updatedAt?: DateTimeFilter<"UserPreferences"> | Date | string
    user?: XOR<UserScalarRelationFilter, UserWhereInput>
  }, "userId">

  export type UserPreferencesOrderByWithAggregationInput = {
    userId?: SortOrder
    profileList?: SortOrderInput | SortOrder
    print?: SortOrderInput | SortOrder
    language?: SortOrderInput | SortOrder
    warnAboutReaders?: SortOrderInput | SortOrder
    updatedAt?: SortOrder
    _count?: UserPreferencesCountOrderByAggregateInput
    _max?: UserPreferencesMaxOrderByAggregateInput
    _min?: UserPreferencesMinOrderByAggregateInput
  }

  export type UserPreferencesScalarWhereWithAggregatesInput = {
    AND?: UserPreferencesScalarWhereWithAggregatesInput | UserPreferencesScalarWhereWithAggregatesInput[]
    OR?: UserPreferencesScalarWhereWithAggregatesInput[]
    NOT?: UserPreferencesScalarWhereWithAggregatesInput | UserPreferencesScalarWhereWithAggregatesInput[]
    userId?: StringWithAggregatesFilter<"UserPreferences"> | string
    profileList?: JsonNullableWithAggregatesFilter<"UserPreferences">
    print?: JsonNullableWithAggregatesFilter<"UserPreferences">
    language?: StringNullableWithAggregatesFilter<"UserPreferences"> | string | null
    warnAboutReaders?: BoolNullableWithAggregatesFilter<"UserPreferences"> | boolean | null
    updatedAt?: DateTimeWithAggregatesFilter<"UserPreferences"> | Date | string
  }

  export type UsageCounterWhereInput = {
    AND?: UsageCounterWhereInput | UsageCounterWhereInput[]
    OR?: UsageCounterWhereInput[]
    NOT?: UsageCounterWhereInput | UsageCounterWhereInput[]
    userId?: StringFilter<"UsageCounter"> | string
    metric?: StringFilter<"UsageCounter"> | string
    periodStart?: DateTimeFilter<"UsageCounter"> | Date | string
    days?: IntNullableFilter<"UsageCounter"> | number | null
    value?: IntFilter<"UsageCounter"> | number
  }

  export type UsageCounterOrderByWithRelationInput = {
    userId?: SortOrder
    metric?: SortOrder
    periodStart?: SortOrder
    days?: SortOrderInput | SortOrder
    value?: SortOrder
  }

  export type UsageCounterWhereUniqueInput = Prisma.AtLeast<{
    userId_metric?: UsageCounterUserIdMetricCompoundUniqueInput
    AND?: UsageCounterWhereInput | UsageCounterWhereInput[]
    OR?: UsageCounterWhereInput[]
    NOT?: UsageCounterWhereInput | UsageCounterWhereInput[]
    userId?: StringFilter<"UsageCounter"> | string
    metric?: StringFilter<"UsageCounter"> | string
    periodStart?: DateTimeFilter<"UsageCounter"> | Date | string
    days?: IntNullableFilter<"UsageCounter"> | number | null
    value?: IntFilter<"UsageCounter"> | number
  }, "userId_metric">

  export type UsageCounterOrderByWithAggregationInput = {
    userId?: SortOrder
    metric?: SortOrder
    periodStart?: SortOrder
    days?: SortOrderInput | SortOrder
    value?: SortOrder
    _count?: UsageCounterCountOrderByAggregateInput
    _avg?: UsageCounterAvgOrderByAggregateInput
    _max?: UsageCounterMaxOrderByAggregateInput
    _min?: UsageCounterMinOrderByAggregateInput
    _sum?: UsageCounterSumOrderByAggregateInput
  }

  export type UsageCounterScalarWhereWithAggregatesInput = {
    AND?: UsageCounterScalarWhereWithAggregatesInput | UsageCounterScalarWhereWithAggregatesInput[]
    OR?: UsageCounterScalarWhereWithAggregatesInput[]
    NOT?: UsageCounterScalarWhereWithAggregatesInput | UsageCounterScalarWhereWithAggregatesInput[]
    userId?: StringWithAggregatesFilter<"UsageCounter"> | string
    metric?: StringWithAggregatesFilter<"UsageCounter"> | string
    periodStart?: DateTimeWithAggregatesFilter<"UsageCounter"> | Date | string
    days?: IntNullableWithAggregatesFilter<"UsageCounter"> | number | null
    value?: IntWithAggregatesFilter<"UsageCounter"> | number
  }

  export type AccountPlansWhereInput = {
    AND?: AccountPlansWhereInput | AccountPlansWhereInput[]
    OR?: AccountPlansWhereInput[]
    NOT?: AccountPlansWhereInput | AccountPlansWhereInput[]
    limitsId?: StringFilter<"AccountPlans"> | string
    plans?: JsonFilter<"AccountPlans">
    version?: IntFilter<"AccountPlans"> | number
  }

  export type AccountPlansOrderByWithRelationInput = {
    limitsId?: SortOrder
    plans?: SortOrder
    version?: SortOrder
  }

  export type AccountPlansWhereUniqueInput = Prisma.AtLeast<{
    limitsId?: string
    AND?: AccountPlansWhereInput | AccountPlansWhereInput[]
    OR?: AccountPlansWhereInput[]
    NOT?: AccountPlansWhereInput | AccountPlansWhereInput[]
    plans?: JsonFilter<"AccountPlans">
    version?: IntFilter<"AccountPlans"> | number
  }, "limitsId">

  export type AccountPlansOrderByWithAggregationInput = {
    limitsId?: SortOrder
    plans?: SortOrder
    version?: SortOrder
    _count?: AccountPlansCountOrderByAggregateInput
    _avg?: AccountPlansAvgOrderByAggregateInput
    _max?: AccountPlansMaxOrderByAggregateInput
    _min?: AccountPlansMinOrderByAggregateInput
    _sum?: AccountPlansSumOrderByAggregateInput
  }

  export type AccountPlansScalarWhereWithAggregatesInput = {
    AND?: AccountPlansScalarWhereWithAggregatesInput | AccountPlansScalarWhereWithAggregatesInput[]
    OR?: AccountPlansScalarWhereWithAggregatesInput[]
    NOT?: AccountPlansScalarWhereWithAggregatesInput | AccountPlansScalarWhereWithAggregatesInput[]
    limitsId?: StringWithAggregatesFilter<"AccountPlans"> | string
    plans?: JsonWithAggregatesFilter<"AccountPlans">
    version?: IntWithAggregatesFilter<"AccountPlans"> | number
  }

  export type SiteCountWhereInput = {
    AND?: SiteCountWhereInput | SiteCountWhereInput[]
    OR?: SiteCountWhereInput[]
    NOT?: SiteCountWhereInput | SiteCountWhereInput[]
    day?: DateTimeFilter<"SiteCount"> | Date | string
    event?: StringFilter<"SiteCount"> | string
    source?: StringFilter<"SiteCount"> | string
    count?: IntFilter<"SiteCount"> | number
  }

  export type SiteCountOrderByWithRelationInput = {
    day?: SortOrder
    event?: SortOrder
    source?: SortOrder
    count?: SortOrder
  }

  export type SiteCountWhereUniqueInput = Prisma.AtLeast<{
    day_event_source?: SiteCountDayEventSourceCompoundUniqueInput
    AND?: SiteCountWhereInput | SiteCountWhereInput[]
    OR?: SiteCountWhereInput[]
    NOT?: SiteCountWhereInput | SiteCountWhereInput[]
    day?: DateTimeFilter<"SiteCount"> | Date | string
    event?: StringFilter<"SiteCount"> | string
    source?: StringFilter<"SiteCount"> | string
    count?: IntFilter<"SiteCount"> | number
  }, "day_event_source">

  export type SiteCountOrderByWithAggregationInput = {
    day?: SortOrder
    event?: SortOrder
    source?: SortOrder
    count?: SortOrder
    _count?: SiteCountCountOrderByAggregateInput
    _avg?: SiteCountAvgOrderByAggregateInput
    _max?: SiteCountMaxOrderByAggregateInput
    _min?: SiteCountMinOrderByAggregateInput
    _sum?: SiteCountSumOrderByAggregateInput
  }

  export type SiteCountScalarWhereWithAggregatesInput = {
    AND?: SiteCountScalarWhereWithAggregatesInput | SiteCountScalarWhereWithAggregatesInput[]
    OR?: SiteCountScalarWhereWithAggregatesInput[]
    NOT?: SiteCountScalarWhereWithAggregatesInput | SiteCountScalarWhereWithAggregatesInput[]
    day?: DateTimeWithAggregatesFilter<"SiteCount"> | Date | string
    event?: StringWithAggregatesFilter<"SiteCount"> | string
    source?: StringWithAggregatesFilter<"SiteCount"> | string
    count?: IntWithAggregatesFilter<"SiteCount"> | number
  }

  export type ProfileDataWhereInput = {
    AND?: ProfileDataWhereInput | ProfileDataWhereInput[]
    OR?: ProfileDataWhereInput[]
    NOT?: ProfileDataWhereInput | ProfileDataWhereInput[]
    id?: StringFilter<"ProfileData"> | string
    title?: StringFilter<"ProfileData"> | string
    project?: StringFilter<"ProfileData"> | string
    content?: JsonFilter<"ProfileData">
    createdById?: StringFilter<"ProfileData"> | string
    organizationId?: StringNullableFilter<"ProfileData"> | string | null
    employeeId?: StringNullableFilter<"ProfileData"> | string | null
    visibility?: EnumProfileVisibilityFilter<"ProfileData"> | $Enums.ProfileVisibility
    createdAt?: DateTimeFilter<"ProfileData"> | Date | string
    updatedAt?: DateTimeFilter<"ProfileData"> | Date | string
    createdBy?: XOR<UserScalarRelationFilter, UserWhereInput>
    organization?: XOR<OrganizationNullableScalarRelationFilter, OrganizationWhereInput> | null
    employee?: XOR<EmployeeNullableScalarRelationFilter, EmployeeWhereInput> | null
    links?: ResumeLinkListRelationFilter
    jobs?: JobListRelationFilter
  }

  export type ProfileDataOrderByWithRelationInput = {
    id?: SortOrder
    title?: SortOrder
    project?: SortOrder
    content?: SortOrder
    createdById?: SortOrder
    organizationId?: SortOrderInput | SortOrder
    employeeId?: SortOrderInput | SortOrder
    visibility?: SortOrder
    createdAt?: SortOrder
    updatedAt?: SortOrder
    createdBy?: UserOrderByWithRelationInput
    organization?: OrganizationOrderByWithRelationInput
    employee?: EmployeeOrderByWithRelationInput
    links?: ResumeLinkOrderByRelationAggregateInput
    jobs?: JobOrderByRelationAggregateInput
  }

  export type ProfileDataWhereUniqueInput = Prisma.AtLeast<{
    id?: string
    AND?: ProfileDataWhereInput | ProfileDataWhereInput[]
    OR?: ProfileDataWhereInput[]
    NOT?: ProfileDataWhereInput | ProfileDataWhereInput[]
    title?: StringFilter<"ProfileData"> | string
    project?: StringFilter<"ProfileData"> | string
    content?: JsonFilter<"ProfileData">
    createdById?: StringFilter<"ProfileData"> | string
    organizationId?: StringNullableFilter<"ProfileData"> | string | null
    employeeId?: StringNullableFilter<"ProfileData"> | string | null
    visibility?: EnumProfileVisibilityFilter<"ProfileData"> | $Enums.ProfileVisibility
    createdAt?: DateTimeFilter<"ProfileData"> | Date | string
    updatedAt?: DateTimeFilter<"ProfileData"> | Date | string
    createdBy?: XOR<UserScalarRelationFilter, UserWhereInput>
    organization?: XOR<OrganizationNullableScalarRelationFilter, OrganizationWhereInput> | null
    employee?: XOR<EmployeeNullableScalarRelationFilter, EmployeeWhereInput> | null
    links?: ResumeLinkListRelationFilter
    jobs?: JobListRelationFilter
  }, "id">

  export type ProfileDataOrderByWithAggregationInput = {
    id?: SortOrder
    title?: SortOrder
    project?: SortOrder
    content?: SortOrder
    createdById?: SortOrder
    organizationId?: SortOrderInput | SortOrder
    employeeId?: SortOrderInput | SortOrder
    visibility?: SortOrder
    createdAt?: SortOrder
    updatedAt?: SortOrder
    _count?: ProfileDataCountOrderByAggregateInput
    _max?: ProfileDataMaxOrderByAggregateInput
    _min?: ProfileDataMinOrderByAggregateInput
  }

  export type ProfileDataScalarWhereWithAggregatesInput = {
    AND?: ProfileDataScalarWhereWithAggregatesInput | ProfileDataScalarWhereWithAggregatesInput[]
    OR?: ProfileDataScalarWhereWithAggregatesInput[]
    NOT?: ProfileDataScalarWhereWithAggregatesInput | ProfileDataScalarWhereWithAggregatesInput[]
    id?: StringWithAggregatesFilter<"ProfileData"> | string
    title?: StringWithAggregatesFilter<"ProfileData"> | string
    project?: StringWithAggregatesFilter<"ProfileData"> | string
    content?: JsonWithAggregatesFilter<"ProfileData">
    createdById?: StringWithAggregatesFilter<"ProfileData"> | string
    organizationId?: StringNullableWithAggregatesFilter<"ProfileData"> | string | null
    employeeId?: StringNullableWithAggregatesFilter<"ProfileData"> | string | null
    visibility?: EnumProfileVisibilityWithAggregatesFilter<"ProfileData"> | $Enums.ProfileVisibility
    createdAt?: DateTimeWithAggregatesFilter<"ProfileData"> | Date | string
    updatedAt?: DateTimeWithAggregatesFilter<"ProfileData"> | Date | string
  }

  export type ResumeLinkWhereInput = {
    AND?: ResumeLinkWhereInput | ResumeLinkWhereInput[]
    OR?: ResumeLinkWhereInput[]
    NOT?: ResumeLinkWhereInput | ResumeLinkWhereInput[]
    id?: StringFilter<"ResumeLink"> | string
    code?: StringFilter<"ResumeLink"> | string
    profileDataId?: StringFilter<"ResumeLink"> | string
    hidden?: StringNullableListFilter<"ResumeLink">
    anonymous?: BoolFilter<"ResumeLink"> | boolean
    alias?: StringFilter<"ResumeLink"> | string
    access?: EnumLinkAccessFilter<"ResumeLink"> | $Enums.LinkAccess
    templateId?: StringFilter<"ResumeLink"> | string
    settings?: JsonFilter<"ResumeLink">
    createdById?: StringFilter<"ResumeLink"> | string
    createdAt?: DateTimeFilter<"ResumeLink"> | Date | string
    updatedAt?: DateTimeFilter<"ResumeLink"> | Date | string
    createdBy?: XOR<UserScalarRelationFilter, UserWhereInput>
    profileData?: XOR<ProfileDataScalarRelationFilter, ProfileDataWhereInput>
    tickets?: PageTicketListRelationFilter
    jobs?: JobListRelationFilter
  }

  export type ResumeLinkOrderByWithRelationInput = {
    id?: SortOrder
    code?: SortOrder
    profileDataId?: SortOrder
    hidden?: SortOrder
    anonymous?: SortOrder
    alias?: SortOrder
    access?: SortOrder
    templateId?: SortOrder
    settings?: SortOrder
    createdById?: SortOrder
    createdAt?: SortOrder
    updatedAt?: SortOrder
    createdBy?: UserOrderByWithRelationInput
    profileData?: ProfileDataOrderByWithRelationInput
    tickets?: PageTicketOrderByRelationAggregateInput
    jobs?: JobOrderByRelationAggregateInput
  }

  export type ResumeLinkWhereUniqueInput = Prisma.AtLeast<{
    id?: string
    code?: string
    AND?: ResumeLinkWhereInput | ResumeLinkWhereInput[]
    OR?: ResumeLinkWhereInput[]
    NOT?: ResumeLinkWhereInput | ResumeLinkWhereInput[]
    profileDataId?: StringFilter<"ResumeLink"> | string
    hidden?: StringNullableListFilter<"ResumeLink">
    anonymous?: BoolFilter<"ResumeLink"> | boolean
    alias?: StringFilter<"ResumeLink"> | string
    access?: EnumLinkAccessFilter<"ResumeLink"> | $Enums.LinkAccess
    templateId?: StringFilter<"ResumeLink"> | string
    settings?: JsonFilter<"ResumeLink">
    createdById?: StringFilter<"ResumeLink"> | string
    createdAt?: DateTimeFilter<"ResumeLink"> | Date | string
    updatedAt?: DateTimeFilter<"ResumeLink"> | Date | string
    createdBy?: XOR<UserScalarRelationFilter, UserWhereInput>
    profileData?: XOR<ProfileDataScalarRelationFilter, ProfileDataWhereInput>
    tickets?: PageTicketListRelationFilter
    jobs?: JobListRelationFilter
  }, "id" | "code">

  export type ResumeLinkOrderByWithAggregationInput = {
    id?: SortOrder
    code?: SortOrder
    profileDataId?: SortOrder
    hidden?: SortOrder
    anonymous?: SortOrder
    alias?: SortOrder
    access?: SortOrder
    templateId?: SortOrder
    settings?: SortOrder
    createdById?: SortOrder
    createdAt?: SortOrder
    updatedAt?: SortOrder
    _count?: ResumeLinkCountOrderByAggregateInput
    _max?: ResumeLinkMaxOrderByAggregateInput
    _min?: ResumeLinkMinOrderByAggregateInput
  }

  export type ResumeLinkScalarWhereWithAggregatesInput = {
    AND?: ResumeLinkScalarWhereWithAggregatesInput | ResumeLinkScalarWhereWithAggregatesInput[]
    OR?: ResumeLinkScalarWhereWithAggregatesInput[]
    NOT?: ResumeLinkScalarWhereWithAggregatesInput | ResumeLinkScalarWhereWithAggregatesInput[]
    id?: StringWithAggregatesFilter<"ResumeLink"> | string
    code?: StringWithAggregatesFilter<"ResumeLink"> | string
    profileDataId?: StringWithAggregatesFilter<"ResumeLink"> | string
    hidden?: StringNullableListFilter<"ResumeLink">
    anonymous?: BoolWithAggregatesFilter<"ResumeLink"> | boolean
    alias?: StringWithAggregatesFilter<"ResumeLink"> | string
    access?: EnumLinkAccessWithAggregatesFilter<"ResumeLink"> | $Enums.LinkAccess
    templateId?: StringWithAggregatesFilter<"ResumeLink"> | string
    settings?: JsonWithAggregatesFilter<"ResumeLink">
    createdById?: StringWithAggregatesFilter<"ResumeLink"> | string
    createdAt?: DateTimeWithAggregatesFilter<"ResumeLink"> | Date | string
    updatedAt?: DateTimeWithAggregatesFilter<"ResumeLink"> | Date | string
  }

  export type PageTicketWhereInput = {
    AND?: PageTicketWhereInput | PageTicketWhereInput[]
    OR?: PageTicketWhereInput[]
    NOT?: PageTicketWhereInput | PageTicketWhereInput[]
    id?: StringFilter<"PageTicket"> | string
    linkId?: StringFilter<"PageTicket"> | string
    page?: StringFilter<"PageTicket"> | string
    request?: StringFilter<"PageTicket"> | string
    createdAt?: DateTimeFilter<"PageTicket"> | Date | string
    keptUntil?: DateTimeFilter<"PageTicket"> | Date | string
    lockedUntil?: DateTimeNullableFilter<"PageTicket"> | Date | string | null
    link?: XOR<ResumeLinkScalarRelationFilter, ResumeLinkWhereInput>
  }

  export type PageTicketOrderByWithRelationInput = {
    id?: SortOrder
    linkId?: SortOrder
    page?: SortOrder
    request?: SortOrder
    createdAt?: SortOrder
    keptUntil?: SortOrder
    lockedUntil?: SortOrderInput | SortOrder
    link?: ResumeLinkOrderByWithRelationInput
  }

  export type PageTicketWhereUniqueInput = Prisma.AtLeast<{
    id?: string
    AND?: PageTicketWhereInput | PageTicketWhereInput[]
    OR?: PageTicketWhereInput[]
    NOT?: PageTicketWhereInput | PageTicketWhereInput[]
    linkId?: StringFilter<"PageTicket"> | string
    page?: StringFilter<"PageTicket"> | string
    request?: StringFilter<"PageTicket"> | string
    createdAt?: DateTimeFilter<"PageTicket"> | Date | string
    keptUntil?: DateTimeFilter<"PageTicket"> | Date | string
    lockedUntil?: DateTimeNullableFilter<"PageTicket"> | Date | string | null
    link?: XOR<ResumeLinkScalarRelationFilter, ResumeLinkWhereInput>
  }, "id">

  export type PageTicketOrderByWithAggregationInput = {
    id?: SortOrder
    linkId?: SortOrder
    page?: SortOrder
    request?: SortOrder
    createdAt?: SortOrder
    keptUntil?: SortOrder
    lockedUntil?: SortOrderInput | SortOrder
    _count?: PageTicketCountOrderByAggregateInput
    _max?: PageTicketMaxOrderByAggregateInput
    _min?: PageTicketMinOrderByAggregateInput
  }

  export type PageTicketScalarWhereWithAggregatesInput = {
    AND?: PageTicketScalarWhereWithAggregatesInput | PageTicketScalarWhereWithAggregatesInput[]
    OR?: PageTicketScalarWhereWithAggregatesInput[]
    NOT?: PageTicketScalarWhereWithAggregatesInput | PageTicketScalarWhereWithAggregatesInput[]
    id?: StringWithAggregatesFilter<"PageTicket"> | string
    linkId?: StringWithAggregatesFilter<"PageTicket"> | string
    page?: StringWithAggregatesFilter<"PageTicket"> | string
    request?: StringWithAggregatesFilter<"PageTicket"> | string
    createdAt?: DateTimeWithAggregatesFilter<"PageTicket"> | Date | string
    keptUntil?: DateTimeWithAggregatesFilter<"PageTicket"> | Date | string
    lockedUntil?: DateTimeNullableWithAggregatesFilter<"PageTicket"> | Date | string | null
  }

  export type JobWhereInput = {
    AND?: JobWhereInput | JobWhereInput[]
    OR?: JobWhereInput[]
    NOT?: JobWhereInput | JobWhereInput[]
    id?: StringFilter<"Job"> | string
    type?: EnumJobTypeFilter<"Job"> | $Enums.JobType
    status?: EnumJobStatusFilter<"Job"> | $Enums.JobStatus
    fileName?: StringFilter<"Job"> | string
    file?: BytesNullableFilter<"Job"> | Bytes | null
    input?: JsonNullableFilter<"Job">
    result?: JsonNullableFilter<"Job">
    pdf?: BytesNullableFilter<"Job"> | Bytes | null
    problem?: StringNullableFilter<"Job"> | string | null
    usePeriodStart?: DateTimeFilter<"Job"> | Date | string
    limitsId?: StringNullableFilter<"Job"> | string | null
    attempts?: IntFilter<"Job"> | number
    lockedUntil?: DateTimeNullableFilter<"Job"> | Date | string | null
    keptUntil?: DateTimeNullableFilter<"Job"> | Date | string | null
    linkId?: StringNullableFilter<"Job"> | string | null
    page?: StringNullableFilter<"Job"> | string | null
    profileDataId?: StringNullableFilter<"Job"> | string | null
    createdById?: StringFilter<"Job"> | string
    createdAt?: DateTimeFilter<"Job"> | Date | string
    finishedAt?: DateTimeNullableFilter<"Job"> | Date | string | null
    usedAt?: DateTimeNullableFilter<"Job"> | Date | string | null
    createdBy?: XOR<UserScalarRelationFilter, UserWhereInput>
    link?: XOR<ResumeLinkNullableScalarRelationFilter, ResumeLinkWhereInput> | null
    profile?: XOR<ProfileDataNullableScalarRelationFilter, ProfileDataWhereInput> | null
  }

  export type JobOrderByWithRelationInput = {
    id?: SortOrder
    type?: SortOrder
    status?: SortOrder
    fileName?: SortOrder
    file?: SortOrderInput | SortOrder
    input?: SortOrderInput | SortOrder
    result?: SortOrderInput | SortOrder
    pdf?: SortOrderInput | SortOrder
    problem?: SortOrderInput | SortOrder
    usePeriodStart?: SortOrder
    limitsId?: SortOrderInput | SortOrder
    attempts?: SortOrder
    lockedUntil?: SortOrderInput | SortOrder
    keptUntil?: SortOrderInput | SortOrder
    linkId?: SortOrderInput | SortOrder
    page?: SortOrderInput | SortOrder
    profileDataId?: SortOrderInput | SortOrder
    createdById?: SortOrder
    createdAt?: SortOrder
    finishedAt?: SortOrderInput | SortOrder
    usedAt?: SortOrderInput | SortOrder
    createdBy?: UserOrderByWithRelationInput
    link?: ResumeLinkOrderByWithRelationInput
    profile?: ProfileDataOrderByWithRelationInput
  }

  export type JobWhereUniqueInput = Prisma.AtLeast<{
    id?: string
    page?: string
    AND?: JobWhereInput | JobWhereInput[]
    OR?: JobWhereInput[]
    NOT?: JobWhereInput | JobWhereInput[]
    type?: EnumJobTypeFilter<"Job"> | $Enums.JobType
    status?: EnumJobStatusFilter<"Job"> | $Enums.JobStatus
    fileName?: StringFilter<"Job"> | string
    file?: BytesNullableFilter<"Job"> | Bytes | null
    input?: JsonNullableFilter<"Job">
    result?: JsonNullableFilter<"Job">
    pdf?: BytesNullableFilter<"Job"> | Bytes | null
    problem?: StringNullableFilter<"Job"> | string | null
    usePeriodStart?: DateTimeFilter<"Job"> | Date | string
    limitsId?: StringNullableFilter<"Job"> | string | null
    attempts?: IntFilter<"Job"> | number
    lockedUntil?: DateTimeNullableFilter<"Job"> | Date | string | null
    keptUntil?: DateTimeNullableFilter<"Job"> | Date | string | null
    linkId?: StringNullableFilter<"Job"> | string | null
    profileDataId?: StringNullableFilter<"Job"> | string | null
    createdById?: StringFilter<"Job"> | string
    createdAt?: DateTimeFilter<"Job"> | Date | string
    finishedAt?: DateTimeNullableFilter<"Job"> | Date | string | null
    usedAt?: DateTimeNullableFilter<"Job"> | Date | string | null
    createdBy?: XOR<UserScalarRelationFilter, UserWhereInput>
    link?: XOR<ResumeLinkNullableScalarRelationFilter, ResumeLinkWhereInput> | null
    profile?: XOR<ProfileDataNullableScalarRelationFilter, ProfileDataWhereInput> | null
  }, "id" | "page">

  export type JobOrderByWithAggregationInput = {
    id?: SortOrder
    type?: SortOrder
    status?: SortOrder
    fileName?: SortOrder
    file?: SortOrderInput | SortOrder
    input?: SortOrderInput | SortOrder
    result?: SortOrderInput | SortOrder
    pdf?: SortOrderInput | SortOrder
    problem?: SortOrderInput | SortOrder
    usePeriodStart?: SortOrder
    limitsId?: SortOrderInput | SortOrder
    attempts?: SortOrder
    lockedUntil?: SortOrderInput | SortOrder
    keptUntil?: SortOrderInput | SortOrder
    linkId?: SortOrderInput | SortOrder
    page?: SortOrderInput | SortOrder
    profileDataId?: SortOrderInput | SortOrder
    createdById?: SortOrder
    createdAt?: SortOrder
    finishedAt?: SortOrderInput | SortOrder
    usedAt?: SortOrderInput | SortOrder
    _count?: JobCountOrderByAggregateInput
    _avg?: JobAvgOrderByAggregateInput
    _max?: JobMaxOrderByAggregateInput
    _min?: JobMinOrderByAggregateInput
    _sum?: JobSumOrderByAggregateInput
  }

  export type JobScalarWhereWithAggregatesInput = {
    AND?: JobScalarWhereWithAggregatesInput | JobScalarWhereWithAggregatesInput[]
    OR?: JobScalarWhereWithAggregatesInput[]
    NOT?: JobScalarWhereWithAggregatesInput | JobScalarWhereWithAggregatesInput[]
    id?: StringWithAggregatesFilter<"Job"> | string
    type?: EnumJobTypeWithAggregatesFilter<"Job"> | $Enums.JobType
    status?: EnumJobStatusWithAggregatesFilter<"Job"> | $Enums.JobStatus
    fileName?: StringWithAggregatesFilter<"Job"> | string
    file?: BytesNullableWithAggregatesFilter<"Job"> | Bytes | null
    input?: JsonNullableWithAggregatesFilter<"Job">
    result?: JsonNullableWithAggregatesFilter<"Job">
    pdf?: BytesNullableWithAggregatesFilter<"Job"> | Bytes | null
    problem?: StringNullableWithAggregatesFilter<"Job"> | string | null
    usePeriodStart?: DateTimeWithAggregatesFilter<"Job"> | Date | string
    limitsId?: StringNullableWithAggregatesFilter<"Job"> | string | null
    attempts?: IntWithAggregatesFilter<"Job"> | number
    lockedUntil?: DateTimeNullableWithAggregatesFilter<"Job"> | Date | string | null
    keptUntil?: DateTimeNullableWithAggregatesFilter<"Job"> | Date | string | null
    linkId?: StringNullableWithAggregatesFilter<"Job"> | string | null
    page?: StringNullableWithAggregatesFilter<"Job"> | string | null
    profileDataId?: StringNullableWithAggregatesFilter<"Job"> | string | null
    createdById?: StringWithAggregatesFilter<"Job"> | string
    createdAt?: DateTimeWithAggregatesFilter<"Job"> | Date | string
    finishedAt?: DateTimeNullableWithAggregatesFilter<"Job"> | Date | string | null
    usedAt?: DateTimeNullableWithAggregatesFilter<"Job"> | Date | string | null
  }

  export type UserCreateInput = {
    id: string
    createdAt?: Date | string
    deletedAt?: Date | string | null
    sharingBlockedAt?: Date | string | null
    deactivatedAt?: Date | string | null
    organization?: OrganizationCreateNestedOneWithoutUsersInput
    employee?: EmployeeCreateNestedOneWithoutUserInput
    manager?: OrganizationManagerCreateNestedOneWithoutUserInput
    profileData?: ProfileDataCreateNestedManyWithoutCreatedByInput
    jobs?: JobCreateNestedManyWithoutCreatedByInput
    preferences?: UserPreferencesCreateNestedOneWithoutUserInput
    resumeLinks?: ResumeLinkCreateNestedManyWithoutCreatedByInput
  }

  export type UserUncheckedCreateInput = {
    id: string
    createdAt?: Date | string
    deletedAt?: Date | string | null
    sharingBlockedAt?: Date | string | null
    organizationId?: string | null
    deactivatedAt?: Date | string | null
    employee?: EmployeeUncheckedCreateNestedOneWithoutUserInput
    manager?: OrganizationManagerUncheckedCreateNestedOneWithoutUserInput
    profileData?: ProfileDataUncheckedCreateNestedManyWithoutCreatedByInput
    jobs?: JobUncheckedCreateNestedManyWithoutCreatedByInput
    preferences?: UserPreferencesUncheckedCreateNestedOneWithoutUserInput
    resumeLinks?: ResumeLinkUncheckedCreateNestedManyWithoutCreatedByInput
  }

  export type UserUpdateInput = {
    id?: StringFieldUpdateOperationsInput | string
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    deletedAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    sharingBlockedAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    deactivatedAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    organization?: OrganizationUpdateOneWithoutUsersNestedInput
    employee?: EmployeeUpdateOneWithoutUserNestedInput
    manager?: OrganizationManagerUpdateOneWithoutUserNestedInput
    profileData?: ProfileDataUpdateManyWithoutCreatedByNestedInput
    jobs?: JobUpdateManyWithoutCreatedByNestedInput
    preferences?: UserPreferencesUpdateOneWithoutUserNestedInput
    resumeLinks?: ResumeLinkUpdateManyWithoutCreatedByNestedInput
  }

  export type UserUncheckedUpdateInput = {
    id?: StringFieldUpdateOperationsInput | string
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    deletedAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    sharingBlockedAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    organizationId?: NullableStringFieldUpdateOperationsInput | string | null
    deactivatedAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    employee?: EmployeeUncheckedUpdateOneWithoutUserNestedInput
    manager?: OrganizationManagerUncheckedUpdateOneWithoutUserNestedInput
    profileData?: ProfileDataUncheckedUpdateManyWithoutCreatedByNestedInput
    jobs?: JobUncheckedUpdateManyWithoutCreatedByNestedInput
    preferences?: UserPreferencesUncheckedUpdateOneWithoutUserNestedInput
    resumeLinks?: ResumeLinkUncheckedUpdateManyWithoutCreatedByNestedInput
  }

  export type UserCreateManyInput = {
    id: string
    createdAt?: Date | string
    deletedAt?: Date | string | null
    sharingBlockedAt?: Date | string | null
    organizationId?: string | null
    deactivatedAt?: Date | string | null
  }

  export type UserUpdateManyMutationInput = {
    id?: StringFieldUpdateOperationsInput | string
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    deletedAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    sharingBlockedAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    deactivatedAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
  }

  export type UserUncheckedUpdateManyInput = {
    id?: StringFieldUpdateOperationsInput | string
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    deletedAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    sharingBlockedAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    organizationId?: NullableStringFieldUpdateOperationsInput | string | null
    deactivatedAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
  }

  export type OrganizationCreateInput = {
    id?: string
    name: string
    limitsId: string
    createdAt?: Date | string
    users?: UserCreateNestedManyWithoutOrganizationInput
    managers?: OrganizationManagerCreateNestedManyWithoutOrganizationInput
    employees?: EmployeeCreateNestedManyWithoutOrganizationInput
    profileData?: ProfileDataCreateNestedManyWithoutOrganizationInput
    brand?: OrganizationBrandCreateNestedOneWithoutOrganizationInput
    clientNames?: ClientNameCreateNestedManyWithoutOrganizationInput
  }

  export type OrganizationUncheckedCreateInput = {
    id?: string
    name: string
    limitsId: string
    createdAt?: Date | string
    users?: UserUncheckedCreateNestedManyWithoutOrganizationInput
    managers?: OrganizationManagerUncheckedCreateNestedManyWithoutOrganizationInput
    employees?: EmployeeUncheckedCreateNestedManyWithoutOrganizationInput
    profileData?: ProfileDataUncheckedCreateNestedManyWithoutOrganizationInput
    brand?: OrganizationBrandUncheckedCreateNestedOneWithoutOrganizationInput
    clientNames?: ClientNameUncheckedCreateNestedManyWithoutOrganizationInput
  }

  export type OrganizationUpdateInput = {
    id?: StringFieldUpdateOperationsInput | string
    name?: StringFieldUpdateOperationsInput | string
    limitsId?: StringFieldUpdateOperationsInput | string
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    users?: UserUpdateManyWithoutOrganizationNestedInput
    managers?: OrganizationManagerUpdateManyWithoutOrganizationNestedInput
    employees?: EmployeeUpdateManyWithoutOrganizationNestedInput
    profileData?: ProfileDataUpdateManyWithoutOrganizationNestedInput
    brand?: OrganizationBrandUpdateOneWithoutOrganizationNestedInput
    clientNames?: ClientNameUpdateManyWithoutOrganizationNestedInput
  }

  export type OrganizationUncheckedUpdateInput = {
    id?: StringFieldUpdateOperationsInput | string
    name?: StringFieldUpdateOperationsInput | string
    limitsId?: StringFieldUpdateOperationsInput | string
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    users?: UserUncheckedUpdateManyWithoutOrganizationNestedInput
    managers?: OrganizationManagerUncheckedUpdateManyWithoutOrganizationNestedInput
    employees?: EmployeeUncheckedUpdateManyWithoutOrganizationNestedInput
    profileData?: ProfileDataUncheckedUpdateManyWithoutOrganizationNestedInput
    brand?: OrganizationBrandUncheckedUpdateOneWithoutOrganizationNestedInput
    clientNames?: ClientNameUncheckedUpdateManyWithoutOrganizationNestedInput
  }

  export type OrganizationCreateManyInput = {
    id?: string
    name: string
    limitsId: string
    createdAt?: Date | string
  }

  export type OrganizationUpdateManyMutationInput = {
    id?: StringFieldUpdateOperationsInput | string
    name?: StringFieldUpdateOperationsInput | string
    limitsId?: StringFieldUpdateOperationsInput | string
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type OrganizationUncheckedUpdateManyInput = {
    id?: StringFieldUpdateOperationsInput | string
    name?: StringFieldUpdateOperationsInput | string
    limitsId?: StringFieldUpdateOperationsInput | string
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type OrganizationBrandCreateInput = {
    logo?: string | null
    website?: string
    email?: string
    phone?: string
    organization: OrganizationCreateNestedOneWithoutBrandInput
  }

  export type OrganizationBrandUncheckedCreateInput = {
    organizationId: string
    logo?: string | null
    website?: string
    email?: string
    phone?: string
  }

  export type OrganizationBrandUpdateInput = {
    logo?: NullableStringFieldUpdateOperationsInput | string | null
    website?: StringFieldUpdateOperationsInput | string
    email?: StringFieldUpdateOperationsInput | string
    phone?: StringFieldUpdateOperationsInput | string
    organization?: OrganizationUpdateOneRequiredWithoutBrandNestedInput
  }

  export type OrganizationBrandUncheckedUpdateInput = {
    organizationId?: StringFieldUpdateOperationsInput | string
    logo?: NullableStringFieldUpdateOperationsInput | string | null
    website?: StringFieldUpdateOperationsInput | string
    email?: StringFieldUpdateOperationsInput | string
    phone?: StringFieldUpdateOperationsInput | string
  }

  export type OrganizationBrandCreateManyInput = {
    organizationId: string
    logo?: string | null
    website?: string
    email?: string
    phone?: string
  }

  export type OrganizationBrandUpdateManyMutationInput = {
    logo?: NullableStringFieldUpdateOperationsInput | string | null
    website?: StringFieldUpdateOperationsInput | string
    email?: StringFieldUpdateOperationsInput | string
    phone?: StringFieldUpdateOperationsInput | string
  }

  export type OrganizationBrandUncheckedUpdateManyInput = {
    organizationId?: StringFieldUpdateOperationsInput | string
    logo?: NullableStringFieldUpdateOperationsInput | string | null
    website?: StringFieldUpdateOperationsInput | string
    email?: StringFieldUpdateOperationsInput | string
    phone?: StringFieldUpdateOperationsInput | string
  }

  export type ClientNameCreateInput = {
    key: string
    name: string
    shownAs: string
    organization: OrganizationCreateNestedOneWithoutClientNamesInput
  }

  export type ClientNameUncheckedCreateInput = {
    organizationId: string
    key: string
    name: string
    shownAs: string
  }

  export type ClientNameUpdateInput = {
    key?: StringFieldUpdateOperationsInput | string
    name?: StringFieldUpdateOperationsInput | string
    shownAs?: StringFieldUpdateOperationsInput | string
    organization?: OrganizationUpdateOneRequiredWithoutClientNamesNestedInput
  }

  export type ClientNameUncheckedUpdateInput = {
    organizationId?: StringFieldUpdateOperationsInput | string
    key?: StringFieldUpdateOperationsInput | string
    name?: StringFieldUpdateOperationsInput | string
    shownAs?: StringFieldUpdateOperationsInput | string
  }

  export type ClientNameCreateManyInput = {
    organizationId: string
    key: string
    name: string
    shownAs: string
  }

  export type ClientNameUpdateManyMutationInput = {
    key?: StringFieldUpdateOperationsInput | string
    name?: StringFieldUpdateOperationsInput | string
    shownAs?: StringFieldUpdateOperationsInput | string
  }

  export type ClientNameUncheckedUpdateManyInput = {
    organizationId?: StringFieldUpdateOperationsInput | string
    key?: StringFieldUpdateOperationsInput | string
    name?: StringFieldUpdateOperationsInput | string
    shownAs?: StringFieldUpdateOperationsInput | string
  }

  export type EmployeeCreateInput = {
    id?: string
    fullName: string
    email?: string | null
    createdAt?: Date | string
    organization: OrganizationCreateNestedOneWithoutEmployeesInput
    user?: UserCreateNestedOneWithoutEmployeeInput
    profileData?: ProfileDataCreateNestedManyWithoutEmployeeInput
  }

  export type EmployeeUncheckedCreateInput = {
    id?: string
    organizationId: string
    fullName: string
    email?: string | null
    userId?: string | null
    createdAt?: Date | string
    profileData?: ProfileDataUncheckedCreateNestedManyWithoutEmployeeInput
  }

  export type EmployeeUpdateInput = {
    id?: StringFieldUpdateOperationsInput | string
    fullName?: StringFieldUpdateOperationsInput | string
    email?: NullableStringFieldUpdateOperationsInput | string | null
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    organization?: OrganizationUpdateOneRequiredWithoutEmployeesNestedInput
    user?: UserUpdateOneWithoutEmployeeNestedInput
    profileData?: ProfileDataUpdateManyWithoutEmployeeNestedInput
  }

  export type EmployeeUncheckedUpdateInput = {
    id?: StringFieldUpdateOperationsInput | string
    organizationId?: StringFieldUpdateOperationsInput | string
    fullName?: StringFieldUpdateOperationsInput | string
    email?: NullableStringFieldUpdateOperationsInput | string | null
    userId?: NullableStringFieldUpdateOperationsInput | string | null
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    profileData?: ProfileDataUncheckedUpdateManyWithoutEmployeeNestedInput
  }

  export type EmployeeCreateManyInput = {
    id?: string
    organizationId: string
    fullName: string
    email?: string | null
    userId?: string | null
    createdAt?: Date | string
  }

  export type EmployeeUpdateManyMutationInput = {
    id?: StringFieldUpdateOperationsInput | string
    fullName?: StringFieldUpdateOperationsInput | string
    email?: NullableStringFieldUpdateOperationsInput | string | null
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type EmployeeUncheckedUpdateManyInput = {
    id?: StringFieldUpdateOperationsInput | string
    organizationId?: StringFieldUpdateOperationsInput | string
    fullName?: StringFieldUpdateOperationsInput | string
    email?: NullableStringFieldUpdateOperationsInput | string | null
    userId?: NullableStringFieldUpdateOperationsInput | string | null
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type OrganizationManagerCreateInput = {
    role: $Enums.ManagerRole
    user: UserCreateNestedOneWithoutManagerInput
    organization: OrganizationCreateNestedOneWithoutManagersInput
  }

  export type OrganizationManagerUncheckedCreateInput = {
    userId: string
    organizationId: string
    role: $Enums.ManagerRole
  }

  export type OrganizationManagerUpdateInput = {
    role?: EnumManagerRoleFieldUpdateOperationsInput | $Enums.ManagerRole
    user?: UserUpdateOneRequiredWithoutManagerNestedInput
    organization?: OrganizationUpdateOneRequiredWithoutManagersNestedInput
  }

  export type OrganizationManagerUncheckedUpdateInput = {
    userId?: StringFieldUpdateOperationsInput | string
    organizationId?: StringFieldUpdateOperationsInput | string
    role?: EnumManagerRoleFieldUpdateOperationsInput | $Enums.ManagerRole
  }

  export type OrganizationManagerCreateManyInput = {
    userId: string
    organizationId: string
    role: $Enums.ManagerRole
  }

  export type OrganizationManagerUpdateManyMutationInput = {
    role?: EnumManagerRoleFieldUpdateOperationsInput | $Enums.ManagerRole
  }

  export type OrganizationManagerUncheckedUpdateManyInput = {
    userId?: StringFieldUpdateOperationsInput | string
    organizationId?: StringFieldUpdateOperationsInput | string
    role?: EnumManagerRoleFieldUpdateOperationsInput | $Enums.ManagerRole
  }

  export type UserPreferencesCreateInput = {
    profileList?: NullableJsonNullValueInput | InputJsonValue
    print?: NullableJsonNullValueInput | InputJsonValue
    language?: string | null
    warnAboutReaders?: boolean | null
    updatedAt?: Date | string
    user: UserCreateNestedOneWithoutPreferencesInput
  }

  export type UserPreferencesUncheckedCreateInput = {
    userId: string
    profileList?: NullableJsonNullValueInput | InputJsonValue
    print?: NullableJsonNullValueInput | InputJsonValue
    language?: string | null
    warnAboutReaders?: boolean | null
    updatedAt?: Date | string
  }

  export type UserPreferencesUpdateInput = {
    profileList?: NullableJsonNullValueInput | InputJsonValue
    print?: NullableJsonNullValueInput | InputJsonValue
    language?: NullableStringFieldUpdateOperationsInput | string | null
    warnAboutReaders?: NullableBoolFieldUpdateOperationsInput | boolean | null
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
    user?: UserUpdateOneRequiredWithoutPreferencesNestedInput
  }

  export type UserPreferencesUncheckedUpdateInput = {
    userId?: StringFieldUpdateOperationsInput | string
    profileList?: NullableJsonNullValueInput | InputJsonValue
    print?: NullableJsonNullValueInput | InputJsonValue
    language?: NullableStringFieldUpdateOperationsInput | string | null
    warnAboutReaders?: NullableBoolFieldUpdateOperationsInput | boolean | null
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type UserPreferencesCreateManyInput = {
    userId: string
    profileList?: NullableJsonNullValueInput | InputJsonValue
    print?: NullableJsonNullValueInput | InputJsonValue
    language?: string | null
    warnAboutReaders?: boolean | null
    updatedAt?: Date | string
  }

  export type UserPreferencesUpdateManyMutationInput = {
    profileList?: NullableJsonNullValueInput | InputJsonValue
    print?: NullableJsonNullValueInput | InputJsonValue
    language?: NullableStringFieldUpdateOperationsInput | string | null
    warnAboutReaders?: NullableBoolFieldUpdateOperationsInput | boolean | null
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type UserPreferencesUncheckedUpdateManyInput = {
    userId?: StringFieldUpdateOperationsInput | string
    profileList?: NullableJsonNullValueInput | InputJsonValue
    print?: NullableJsonNullValueInput | InputJsonValue
    language?: NullableStringFieldUpdateOperationsInput | string | null
    warnAboutReaders?: NullableBoolFieldUpdateOperationsInput | boolean | null
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type UsageCounterCreateInput = {
    userId: string
    metric: string
    periodStart: Date | string
    days?: number | null
    value: number
  }

  export type UsageCounterUncheckedCreateInput = {
    userId: string
    metric: string
    periodStart: Date | string
    days?: number | null
    value: number
  }

  export type UsageCounterUpdateInput = {
    userId?: StringFieldUpdateOperationsInput | string
    metric?: StringFieldUpdateOperationsInput | string
    periodStart?: DateTimeFieldUpdateOperationsInput | Date | string
    days?: NullableIntFieldUpdateOperationsInput | number | null
    value?: IntFieldUpdateOperationsInput | number
  }

  export type UsageCounterUncheckedUpdateInput = {
    userId?: StringFieldUpdateOperationsInput | string
    metric?: StringFieldUpdateOperationsInput | string
    periodStart?: DateTimeFieldUpdateOperationsInput | Date | string
    days?: NullableIntFieldUpdateOperationsInput | number | null
    value?: IntFieldUpdateOperationsInput | number
  }

  export type UsageCounterCreateManyInput = {
    userId: string
    metric: string
    periodStart: Date | string
    days?: number | null
    value: number
  }

  export type UsageCounterUpdateManyMutationInput = {
    userId?: StringFieldUpdateOperationsInput | string
    metric?: StringFieldUpdateOperationsInput | string
    periodStart?: DateTimeFieldUpdateOperationsInput | Date | string
    days?: NullableIntFieldUpdateOperationsInput | number | null
    value?: IntFieldUpdateOperationsInput | number
  }

  export type UsageCounterUncheckedUpdateManyInput = {
    userId?: StringFieldUpdateOperationsInput | string
    metric?: StringFieldUpdateOperationsInput | string
    periodStart?: DateTimeFieldUpdateOperationsInput | Date | string
    days?: NullableIntFieldUpdateOperationsInput | number | null
    value?: IntFieldUpdateOperationsInput | number
  }

  export type AccountPlansCreateInput = {
    limitsId: string
    plans: JsonNullValueInput | InputJsonValue
    version: number
  }

  export type AccountPlansUncheckedCreateInput = {
    limitsId: string
    plans: JsonNullValueInput | InputJsonValue
    version: number
  }

  export type AccountPlansUpdateInput = {
    limitsId?: StringFieldUpdateOperationsInput | string
    plans?: JsonNullValueInput | InputJsonValue
    version?: IntFieldUpdateOperationsInput | number
  }

  export type AccountPlansUncheckedUpdateInput = {
    limitsId?: StringFieldUpdateOperationsInput | string
    plans?: JsonNullValueInput | InputJsonValue
    version?: IntFieldUpdateOperationsInput | number
  }

  export type AccountPlansCreateManyInput = {
    limitsId: string
    plans: JsonNullValueInput | InputJsonValue
    version: number
  }

  export type AccountPlansUpdateManyMutationInput = {
    limitsId?: StringFieldUpdateOperationsInput | string
    plans?: JsonNullValueInput | InputJsonValue
    version?: IntFieldUpdateOperationsInput | number
  }

  export type AccountPlansUncheckedUpdateManyInput = {
    limitsId?: StringFieldUpdateOperationsInput | string
    plans?: JsonNullValueInput | InputJsonValue
    version?: IntFieldUpdateOperationsInput | number
  }

  export type SiteCountCreateInput = {
    day: Date | string
    event: string
    source?: string
    count?: number
  }

  export type SiteCountUncheckedCreateInput = {
    day: Date | string
    event: string
    source?: string
    count?: number
  }

  export type SiteCountUpdateInput = {
    day?: DateTimeFieldUpdateOperationsInput | Date | string
    event?: StringFieldUpdateOperationsInput | string
    source?: StringFieldUpdateOperationsInput | string
    count?: IntFieldUpdateOperationsInput | number
  }

  export type SiteCountUncheckedUpdateInput = {
    day?: DateTimeFieldUpdateOperationsInput | Date | string
    event?: StringFieldUpdateOperationsInput | string
    source?: StringFieldUpdateOperationsInput | string
    count?: IntFieldUpdateOperationsInput | number
  }

  export type SiteCountCreateManyInput = {
    day: Date | string
    event: string
    source?: string
    count?: number
  }

  export type SiteCountUpdateManyMutationInput = {
    day?: DateTimeFieldUpdateOperationsInput | Date | string
    event?: StringFieldUpdateOperationsInput | string
    source?: StringFieldUpdateOperationsInput | string
    count?: IntFieldUpdateOperationsInput | number
  }

  export type SiteCountUncheckedUpdateManyInput = {
    day?: DateTimeFieldUpdateOperationsInput | Date | string
    event?: StringFieldUpdateOperationsInput | string
    source?: StringFieldUpdateOperationsInput | string
    count?: IntFieldUpdateOperationsInput | number
  }

  export type ProfileDataCreateInput = {
    id?: string
    title: string
    project?: string
    content: JsonNullValueInput | InputJsonValue
    visibility?: $Enums.ProfileVisibility
    createdAt?: Date | string
    updatedAt?: Date | string
    createdBy: UserCreateNestedOneWithoutProfileDataInput
    organization?: OrganizationCreateNestedOneWithoutProfileDataInput
    employee?: EmployeeCreateNestedOneWithoutProfileDataInput
    links?: ResumeLinkCreateNestedManyWithoutProfileDataInput
    jobs?: JobCreateNestedManyWithoutProfileInput
  }

  export type ProfileDataUncheckedCreateInput = {
    id?: string
    title: string
    project?: string
    content: JsonNullValueInput | InputJsonValue
    createdById: string
    organizationId?: string | null
    employeeId?: string | null
    visibility?: $Enums.ProfileVisibility
    createdAt?: Date | string
    updatedAt?: Date | string
    links?: ResumeLinkUncheckedCreateNestedManyWithoutProfileDataInput
    jobs?: JobUncheckedCreateNestedManyWithoutProfileInput
  }

  export type ProfileDataUpdateInput = {
    id?: StringFieldUpdateOperationsInput | string
    title?: StringFieldUpdateOperationsInput | string
    project?: StringFieldUpdateOperationsInput | string
    content?: JsonNullValueInput | InputJsonValue
    visibility?: EnumProfileVisibilityFieldUpdateOperationsInput | $Enums.ProfileVisibility
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
    createdBy?: UserUpdateOneRequiredWithoutProfileDataNestedInput
    organization?: OrganizationUpdateOneWithoutProfileDataNestedInput
    employee?: EmployeeUpdateOneWithoutProfileDataNestedInput
    links?: ResumeLinkUpdateManyWithoutProfileDataNestedInput
    jobs?: JobUpdateManyWithoutProfileNestedInput
  }

  export type ProfileDataUncheckedUpdateInput = {
    id?: StringFieldUpdateOperationsInput | string
    title?: StringFieldUpdateOperationsInput | string
    project?: StringFieldUpdateOperationsInput | string
    content?: JsonNullValueInput | InputJsonValue
    createdById?: StringFieldUpdateOperationsInput | string
    organizationId?: NullableStringFieldUpdateOperationsInput | string | null
    employeeId?: NullableStringFieldUpdateOperationsInput | string | null
    visibility?: EnumProfileVisibilityFieldUpdateOperationsInput | $Enums.ProfileVisibility
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
    links?: ResumeLinkUncheckedUpdateManyWithoutProfileDataNestedInput
    jobs?: JobUncheckedUpdateManyWithoutProfileNestedInput
  }

  export type ProfileDataCreateManyInput = {
    id?: string
    title: string
    project?: string
    content: JsonNullValueInput | InputJsonValue
    createdById: string
    organizationId?: string | null
    employeeId?: string | null
    visibility?: $Enums.ProfileVisibility
    createdAt?: Date | string
    updatedAt?: Date | string
  }

  export type ProfileDataUpdateManyMutationInput = {
    id?: StringFieldUpdateOperationsInput | string
    title?: StringFieldUpdateOperationsInput | string
    project?: StringFieldUpdateOperationsInput | string
    content?: JsonNullValueInput | InputJsonValue
    visibility?: EnumProfileVisibilityFieldUpdateOperationsInput | $Enums.ProfileVisibility
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type ProfileDataUncheckedUpdateManyInput = {
    id?: StringFieldUpdateOperationsInput | string
    title?: StringFieldUpdateOperationsInput | string
    project?: StringFieldUpdateOperationsInput | string
    content?: JsonNullValueInput | InputJsonValue
    createdById?: StringFieldUpdateOperationsInput | string
    organizationId?: NullableStringFieldUpdateOperationsInput | string | null
    employeeId?: NullableStringFieldUpdateOperationsInput | string | null
    visibility?: EnumProfileVisibilityFieldUpdateOperationsInput | $Enums.ProfileVisibility
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type ResumeLinkCreateInput = {
    id?: string
    code: string
    hidden?: ResumeLinkCreatehiddenInput | string[]
    anonymous?: boolean
    alias?: string
    access: $Enums.LinkAccess
    templateId: string
    settings?: JsonNullValueInput | InputJsonValue
    createdAt?: Date | string
    updatedAt?: Date | string
    createdBy: UserCreateNestedOneWithoutResumeLinksInput
    profileData: ProfileDataCreateNestedOneWithoutLinksInput
    tickets?: PageTicketCreateNestedManyWithoutLinkInput
    jobs?: JobCreateNestedManyWithoutLinkInput
  }

  export type ResumeLinkUncheckedCreateInput = {
    id?: string
    code: string
    profileDataId: string
    hidden?: ResumeLinkCreatehiddenInput | string[]
    anonymous?: boolean
    alias?: string
    access: $Enums.LinkAccess
    templateId: string
    settings?: JsonNullValueInput | InputJsonValue
    createdById: string
    createdAt?: Date | string
    updatedAt?: Date | string
    tickets?: PageTicketUncheckedCreateNestedManyWithoutLinkInput
    jobs?: JobUncheckedCreateNestedManyWithoutLinkInput
  }

  export type ResumeLinkUpdateInput = {
    id?: StringFieldUpdateOperationsInput | string
    code?: StringFieldUpdateOperationsInput | string
    hidden?: ResumeLinkUpdatehiddenInput | string[]
    anonymous?: BoolFieldUpdateOperationsInput | boolean
    alias?: StringFieldUpdateOperationsInput | string
    access?: EnumLinkAccessFieldUpdateOperationsInput | $Enums.LinkAccess
    templateId?: StringFieldUpdateOperationsInput | string
    settings?: JsonNullValueInput | InputJsonValue
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
    createdBy?: UserUpdateOneRequiredWithoutResumeLinksNestedInput
    profileData?: ProfileDataUpdateOneRequiredWithoutLinksNestedInput
    tickets?: PageTicketUpdateManyWithoutLinkNestedInput
    jobs?: JobUpdateManyWithoutLinkNestedInput
  }

  export type ResumeLinkUncheckedUpdateInput = {
    id?: StringFieldUpdateOperationsInput | string
    code?: StringFieldUpdateOperationsInput | string
    profileDataId?: StringFieldUpdateOperationsInput | string
    hidden?: ResumeLinkUpdatehiddenInput | string[]
    anonymous?: BoolFieldUpdateOperationsInput | boolean
    alias?: StringFieldUpdateOperationsInput | string
    access?: EnumLinkAccessFieldUpdateOperationsInput | $Enums.LinkAccess
    templateId?: StringFieldUpdateOperationsInput | string
    settings?: JsonNullValueInput | InputJsonValue
    createdById?: StringFieldUpdateOperationsInput | string
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
    tickets?: PageTicketUncheckedUpdateManyWithoutLinkNestedInput
    jobs?: JobUncheckedUpdateManyWithoutLinkNestedInput
  }

  export type ResumeLinkCreateManyInput = {
    id?: string
    code: string
    profileDataId: string
    hidden?: ResumeLinkCreatehiddenInput | string[]
    anonymous?: boolean
    alias?: string
    access: $Enums.LinkAccess
    templateId: string
    settings?: JsonNullValueInput | InputJsonValue
    createdById: string
    createdAt?: Date | string
    updatedAt?: Date | string
  }

  export type ResumeLinkUpdateManyMutationInput = {
    id?: StringFieldUpdateOperationsInput | string
    code?: StringFieldUpdateOperationsInput | string
    hidden?: ResumeLinkUpdatehiddenInput | string[]
    anonymous?: BoolFieldUpdateOperationsInput | boolean
    alias?: StringFieldUpdateOperationsInput | string
    access?: EnumLinkAccessFieldUpdateOperationsInput | $Enums.LinkAccess
    templateId?: StringFieldUpdateOperationsInput | string
    settings?: JsonNullValueInput | InputJsonValue
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type ResumeLinkUncheckedUpdateManyInput = {
    id?: StringFieldUpdateOperationsInput | string
    code?: StringFieldUpdateOperationsInput | string
    profileDataId?: StringFieldUpdateOperationsInput | string
    hidden?: ResumeLinkUpdatehiddenInput | string[]
    anonymous?: BoolFieldUpdateOperationsInput | boolean
    alias?: StringFieldUpdateOperationsInput | string
    access?: EnumLinkAccessFieldUpdateOperationsInput | $Enums.LinkAccess
    templateId?: StringFieldUpdateOperationsInput | string
    settings?: JsonNullValueInput | InputJsonValue
    createdById?: StringFieldUpdateOperationsInput | string
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type PageTicketCreateInput = {
    id: string
    page: string
    request: string
    createdAt: Date | string
    keptUntil: Date | string
    lockedUntil?: Date | string | null
    link: ResumeLinkCreateNestedOneWithoutTicketsInput
  }

  export type PageTicketUncheckedCreateInput = {
    id: string
    linkId: string
    page: string
    request: string
    createdAt: Date | string
    keptUntil: Date | string
    lockedUntil?: Date | string | null
  }

  export type PageTicketUpdateInput = {
    id?: StringFieldUpdateOperationsInput | string
    page?: StringFieldUpdateOperationsInput | string
    request?: StringFieldUpdateOperationsInput | string
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    keptUntil?: DateTimeFieldUpdateOperationsInput | Date | string
    lockedUntil?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    link?: ResumeLinkUpdateOneRequiredWithoutTicketsNestedInput
  }

  export type PageTicketUncheckedUpdateInput = {
    id?: StringFieldUpdateOperationsInput | string
    linkId?: StringFieldUpdateOperationsInput | string
    page?: StringFieldUpdateOperationsInput | string
    request?: StringFieldUpdateOperationsInput | string
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    keptUntil?: DateTimeFieldUpdateOperationsInput | Date | string
    lockedUntil?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
  }

  export type PageTicketCreateManyInput = {
    id: string
    linkId: string
    page: string
    request: string
    createdAt: Date | string
    keptUntil: Date | string
    lockedUntil?: Date | string | null
  }

  export type PageTicketUpdateManyMutationInput = {
    id?: StringFieldUpdateOperationsInput | string
    page?: StringFieldUpdateOperationsInput | string
    request?: StringFieldUpdateOperationsInput | string
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    keptUntil?: DateTimeFieldUpdateOperationsInput | Date | string
    lockedUntil?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
  }

  export type PageTicketUncheckedUpdateManyInput = {
    id?: StringFieldUpdateOperationsInput | string
    linkId?: StringFieldUpdateOperationsInput | string
    page?: StringFieldUpdateOperationsInput | string
    request?: StringFieldUpdateOperationsInput | string
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    keptUntil?: DateTimeFieldUpdateOperationsInput | Date | string
    lockedUntil?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
  }

  export type JobCreateInput = {
    id?: string
    type: $Enums.JobType
    status?: $Enums.JobStatus
    fileName: string
    file?: Bytes | null
    input?: NullableJsonNullValueInput | InputJsonValue
    result?: NullableJsonNullValueInput | InputJsonValue
    pdf?: Bytes | null
    problem?: string | null
    usePeriodStart: Date | string
    limitsId?: string | null
    attempts?: number
    lockedUntil?: Date | string | null
    keptUntil?: Date | string | null
    page?: string | null
    createdAt?: Date | string
    finishedAt?: Date | string | null
    usedAt?: Date | string | null
    createdBy: UserCreateNestedOneWithoutJobsInput
    link?: ResumeLinkCreateNestedOneWithoutJobsInput
    profile?: ProfileDataCreateNestedOneWithoutJobsInput
  }

  export type JobUncheckedCreateInput = {
    id?: string
    type: $Enums.JobType
    status?: $Enums.JobStatus
    fileName: string
    file?: Bytes | null
    input?: NullableJsonNullValueInput | InputJsonValue
    result?: NullableJsonNullValueInput | InputJsonValue
    pdf?: Bytes | null
    problem?: string | null
    usePeriodStart: Date | string
    limitsId?: string | null
    attempts?: number
    lockedUntil?: Date | string | null
    keptUntil?: Date | string | null
    linkId?: string | null
    page?: string | null
    profileDataId?: string | null
    createdById: string
    createdAt?: Date | string
    finishedAt?: Date | string | null
    usedAt?: Date | string | null
  }

  export type JobUpdateInput = {
    id?: StringFieldUpdateOperationsInput | string
    type?: EnumJobTypeFieldUpdateOperationsInput | $Enums.JobType
    status?: EnumJobStatusFieldUpdateOperationsInput | $Enums.JobStatus
    fileName?: StringFieldUpdateOperationsInput | string
    file?: NullableBytesFieldUpdateOperationsInput | Bytes | null
    input?: NullableJsonNullValueInput | InputJsonValue
    result?: NullableJsonNullValueInput | InputJsonValue
    pdf?: NullableBytesFieldUpdateOperationsInput | Bytes | null
    problem?: NullableStringFieldUpdateOperationsInput | string | null
    usePeriodStart?: DateTimeFieldUpdateOperationsInput | Date | string
    limitsId?: NullableStringFieldUpdateOperationsInput | string | null
    attempts?: IntFieldUpdateOperationsInput | number
    lockedUntil?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    keptUntil?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    page?: NullableStringFieldUpdateOperationsInput | string | null
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    finishedAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    usedAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    createdBy?: UserUpdateOneRequiredWithoutJobsNestedInput
    link?: ResumeLinkUpdateOneWithoutJobsNestedInput
    profile?: ProfileDataUpdateOneWithoutJobsNestedInput
  }

  export type JobUncheckedUpdateInput = {
    id?: StringFieldUpdateOperationsInput | string
    type?: EnumJobTypeFieldUpdateOperationsInput | $Enums.JobType
    status?: EnumJobStatusFieldUpdateOperationsInput | $Enums.JobStatus
    fileName?: StringFieldUpdateOperationsInput | string
    file?: NullableBytesFieldUpdateOperationsInput | Bytes | null
    input?: NullableJsonNullValueInput | InputJsonValue
    result?: NullableJsonNullValueInput | InputJsonValue
    pdf?: NullableBytesFieldUpdateOperationsInput | Bytes | null
    problem?: NullableStringFieldUpdateOperationsInput | string | null
    usePeriodStart?: DateTimeFieldUpdateOperationsInput | Date | string
    limitsId?: NullableStringFieldUpdateOperationsInput | string | null
    attempts?: IntFieldUpdateOperationsInput | number
    lockedUntil?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    keptUntil?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    linkId?: NullableStringFieldUpdateOperationsInput | string | null
    page?: NullableStringFieldUpdateOperationsInput | string | null
    profileDataId?: NullableStringFieldUpdateOperationsInput | string | null
    createdById?: StringFieldUpdateOperationsInput | string
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    finishedAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    usedAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
  }

  export type JobCreateManyInput = {
    id?: string
    type: $Enums.JobType
    status?: $Enums.JobStatus
    fileName: string
    file?: Bytes | null
    input?: NullableJsonNullValueInput | InputJsonValue
    result?: NullableJsonNullValueInput | InputJsonValue
    pdf?: Bytes | null
    problem?: string | null
    usePeriodStart: Date | string
    limitsId?: string | null
    attempts?: number
    lockedUntil?: Date | string | null
    keptUntil?: Date | string | null
    linkId?: string | null
    page?: string | null
    profileDataId?: string | null
    createdById: string
    createdAt?: Date | string
    finishedAt?: Date | string | null
    usedAt?: Date | string | null
  }

  export type JobUpdateManyMutationInput = {
    id?: StringFieldUpdateOperationsInput | string
    type?: EnumJobTypeFieldUpdateOperationsInput | $Enums.JobType
    status?: EnumJobStatusFieldUpdateOperationsInput | $Enums.JobStatus
    fileName?: StringFieldUpdateOperationsInput | string
    file?: NullableBytesFieldUpdateOperationsInput | Bytes | null
    input?: NullableJsonNullValueInput | InputJsonValue
    result?: NullableJsonNullValueInput | InputJsonValue
    pdf?: NullableBytesFieldUpdateOperationsInput | Bytes | null
    problem?: NullableStringFieldUpdateOperationsInput | string | null
    usePeriodStart?: DateTimeFieldUpdateOperationsInput | Date | string
    limitsId?: NullableStringFieldUpdateOperationsInput | string | null
    attempts?: IntFieldUpdateOperationsInput | number
    lockedUntil?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    keptUntil?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    page?: NullableStringFieldUpdateOperationsInput | string | null
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    finishedAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    usedAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
  }

  export type JobUncheckedUpdateManyInput = {
    id?: StringFieldUpdateOperationsInput | string
    type?: EnumJobTypeFieldUpdateOperationsInput | $Enums.JobType
    status?: EnumJobStatusFieldUpdateOperationsInput | $Enums.JobStatus
    fileName?: StringFieldUpdateOperationsInput | string
    file?: NullableBytesFieldUpdateOperationsInput | Bytes | null
    input?: NullableJsonNullValueInput | InputJsonValue
    result?: NullableJsonNullValueInput | InputJsonValue
    pdf?: NullableBytesFieldUpdateOperationsInput | Bytes | null
    problem?: NullableStringFieldUpdateOperationsInput | string | null
    usePeriodStart?: DateTimeFieldUpdateOperationsInput | Date | string
    limitsId?: NullableStringFieldUpdateOperationsInput | string | null
    attempts?: IntFieldUpdateOperationsInput | number
    lockedUntil?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    keptUntil?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    linkId?: NullableStringFieldUpdateOperationsInput | string | null
    page?: NullableStringFieldUpdateOperationsInput | string | null
    profileDataId?: NullableStringFieldUpdateOperationsInput | string | null
    createdById?: StringFieldUpdateOperationsInput | string
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    finishedAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    usedAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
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

  export type OrganizationNullableScalarRelationFilter = {
    is?: OrganizationWhereInput | null
    isNot?: OrganizationWhereInput | null
  }

  export type EmployeeNullableScalarRelationFilter = {
    is?: EmployeeWhereInput | null
    isNot?: EmployeeWhereInput | null
  }

  export type OrganizationManagerNullableScalarRelationFilter = {
    is?: OrganizationManagerWhereInput | null
    isNot?: OrganizationManagerWhereInput | null
  }

  export type ProfileDataListRelationFilter = {
    every?: ProfileDataWhereInput
    some?: ProfileDataWhereInput
    none?: ProfileDataWhereInput
  }

  export type JobListRelationFilter = {
    every?: JobWhereInput
    some?: JobWhereInput
    none?: JobWhereInput
  }

  export type UserPreferencesNullableScalarRelationFilter = {
    is?: UserPreferencesWhereInput | null
    isNot?: UserPreferencesWhereInput | null
  }

  export type ResumeLinkListRelationFilter = {
    every?: ResumeLinkWhereInput
    some?: ResumeLinkWhereInput
    none?: ResumeLinkWhereInput
  }

  export type SortOrderInput = {
    sort: SortOrder
    nulls?: NullsOrder
  }

  export type ProfileDataOrderByRelationAggregateInput = {
    _count?: SortOrder
  }

  export type JobOrderByRelationAggregateInput = {
    _count?: SortOrder
  }

  export type ResumeLinkOrderByRelationAggregateInput = {
    _count?: SortOrder
  }

  export type UserCountOrderByAggregateInput = {
    id?: SortOrder
    createdAt?: SortOrder
    deletedAt?: SortOrder
    sharingBlockedAt?: SortOrder
    organizationId?: SortOrder
    deactivatedAt?: SortOrder
  }

  export type UserMaxOrderByAggregateInput = {
    id?: SortOrder
    createdAt?: SortOrder
    deletedAt?: SortOrder
    sharingBlockedAt?: SortOrder
    organizationId?: SortOrder
    deactivatedAt?: SortOrder
  }

  export type UserMinOrderByAggregateInput = {
    id?: SortOrder
    createdAt?: SortOrder
    deletedAt?: SortOrder
    sharingBlockedAt?: SortOrder
    organizationId?: SortOrder
    deactivatedAt?: SortOrder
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

  export type UserListRelationFilter = {
    every?: UserWhereInput
    some?: UserWhereInput
    none?: UserWhereInput
  }

  export type OrganizationManagerListRelationFilter = {
    every?: OrganizationManagerWhereInput
    some?: OrganizationManagerWhereInput
    none?: OrganizationManagerWhereInput
  }

  export type EmployeeListRelationFilter = {
    every?: EmployeeWhereInput
    some?: EmployeeWhereInput
    none?: EmployeeWhereInput
  }

  export type OrganizationBrandNullableScalarRelationFilter = {
    is?: OrganizationBrandWhereInput | null
    isNot?: OrganizationBrandWhereInput | null
  }

  export type ClientNameListRelationFilter = {
    every?: ClientNameWhereInput
    some?: ClientNameWhereInput
    none?: ClientNameWhereInput
  }

  export type UserOrderByRelationAggregateInput = {
    _count?: SortOrder
  }

  export type OrganizationManagerOrderByRelationAggregateInput = {
    _count?: SortOrder
  }

  export type EmployeeOrderByRelationAggregateInput = {
    _count?: SortOrder
  }

  export type ClientNameOrderByRelationAggregateInput = {
    _count?: SortOrder
  }

  export type OrganizationCountOrderByAggregateInput = {
    id?: SortOrder
    name?: SortOrder
    limitsId?: SortOrder
    createdAt?: SortOrder
  }

  export type OrganizationMaxOrderByAggregateInput = {
    id?: SortOrder
    name?: SortOrder
    limitsId?: SortOrder
    createdAt?: SortOrder
  }

  export type OrganizationMinOrderByAggregateInput = {
    id?: SortOrder
    name?: SortOrder
    limitsId?: SortOrder
    createdAt?: SortOrder
  }

  export type OrganizationScalarRelationFilter = {
    is?: OrganizationWhereInput
    isNot?: OrganizationWhereInput
  }

  export type OrganizationBrandCountOrderByAggregateInput = {
    organizationId?: SortOrder
    logo?: SortOrder
    website?: SortOrder
    email?: SortOrder
    phone?: SortOrder
  }

  export type OrganizationBrandMaxOrderByAggregateInput = {
    organizationId?: SortOrder
    logo?: SortOrder
    website?: SortOrder
    email?: SortOrder
    phone?: SortOrder
  }

  export type OrganizationBrandMinOrderByAggregateInput = {
    organizationId?: SortOrder
    logo?: SortOrder
    website?: SortOrder
    email?: SortOrder
    phone?: SortOrder
  }

  export type ClientNameOrganizationIdKeyCompoundUniqueInput = {
    organizationId: string
    key: string
  }

  export type ClientNameCountOrderByAggregateInput = {
    organizationId?: SortOrder
    key?: SortOrder
    name?: SortOrder
    shownAs?: SortOrder
  }

  export type ClientNameMaxOrderByAggregateInput = {
    organizationId?: SortOrder
    key?: SortOrder
    name?: SortOrder
    shownAs?: SortOrder
  }

  export type ClientNameMinOrderByAggregateInput = {
    organizationId?: SortOrder
    key?: SortOrder
    name?: SortOrder
    shownAs?: SortOrder
  }

  export type UserNullableScalarRelationFilter = {
    is?: UserWhereInput | null
    isNot?: UserWhereInput | null
  }

  export type EmployeeCountOrderByAggregateInput = {
    id?: SortOrder
    organizationId?: SortOrder
    fullName?: SortOrder
    email?: SortOrder
    userId?: SortOrder
    createdAt?: SortOrder
  }

  export type EmployeeMaxOrderByAggregateInput = {
    id?: SortOrder
    organizationId?: SortOrder
    fullName?: SortOrder
    email?: SortOrder
    userId?: SortOrder
    createdAt?: SortOrder
  }

  export type EmployeeMinOrderByAggregateInput = {
    id?: SortOrder
    organizationId?: SortOrder
    fullName?: SortOrder
    email?: SortOrder
    userId?: SortOrder
    createdAt?: SortOrder
  }

  export type EnumManagerRoleFilter<$PrismaModel = never> = {
    equals?: $Enums.ManagerRole | EnumManagerRoleFieldRefInput<$PrismaModel>
    in?: $Enums.ManagerRole[] | ListEnumManagerRoleFieldRefInput<$PrismaModel>
    notIn?: $Enums.ManagerRole[] | ListEnumManagerRoleFieldRefInput<$PrismaModel>
    not?: NestedEnumManagerRoleFilter<$PrismaModel> | $Enums.ManagerRole
  }

  export type UserScalarRelationFilter = {
    is?: UserWhereInput
    isNot?: UserWhereInput
  }

  export type OrganizationManagerCountOrderByAggregateInput = {
    userId?: SortOrder
    organizationId?: SortOrder
    role?: SortOrder
  }

  export type OrganizationManagerMaxOrderByAggregateInput = {
    userId?: SortOrder
    organizationId?: SortOrder
    role?: SortOrder
  }

  export type OrganizationManagerMinOrderByAggregateInput = {
    userId?: SortOrder
    organizationId?: SortOrder
    role?: SortOrder
  }

  export type EnumManagerRoleWithAggregatesFilter<$PrismaModel = never> = {
    equals?: $Enums.ManagerRole | EnumManagerRoleFieldRefInput<$PrismaModel>
    in?: $Enums.ManagerRole[] | ListEnumManagerRoleFieldRefInput<$PrismaModel>
    notIn?: $Enums.ManagerRole[] | ListEnumManagerRoleFieldRefInput<$PrismaModel>
    not?: NestedEnumManagerRoleWithAggregatesFilter<$PrismaModel> | $Enums.ManagerRole
    _count?: NestedIntFilter<$PrismaModel>
    _min?: NestedEnumManagerRoleFilter<$PrismaModel>
    _max?: NestedEnumManagerRoleFilter<$PrismaModel>
  }
  export type JsonNullableFilter<$PrismaModel = never> =
    | PatchUndefined<
        Either<Required<JsonNullableFilterBase<$PrismaModel>>, Exclude<keyof Required<JsonNullableFilterBase<$PrismaModel>>, 'path'>>,
        Required<JsonNullableFilterBase<$PrismaModel>>
      >
    | OptionalFlat<Omit<Required<JsonNullableFilterBase<$PrismaModel>>, 'path'>>

  export type JsonNullableFilterBase<$PrismaModel = never> = {
    equals?: InputJsonValue | JsonFieldRefInput<$PrismaModel> | JsonNullValueFilter
    path?: string[]
    mode?: QueryMode | EnumQueryModeFieldRefInput<$PrismaModel>
    string_contains?: string | StringFieldRefInput<$PrismaModel>
    string_starts_with?: string | StringFieldRefInput<$PrismaModel>
    string_ends_with?: string | StringFieldRefInput<$PrismaModel>
    array_starts_with?: InputJsonValue | JsonFieldRefInput<$PrismaModel> | null
    array_ends_with?: InputJsonValue | JsonFieldRefInput<$PrismaModel> | null
    array_contains?: InputJsonValue | JsonFieldRefInput<$PrismaModel> | null
    lt?: InputJsonValue | JsonFieldRefInput<$PrismaModel>
    lte?: InputJsonValue | JsonFieldRefInput<$PrismaModel>
    gt?: InputJsonValue | JsonFieldRefInput<$PrismaModel>
    gte?: InputJsonValue | JsonFieldRefInput<$PrismaModel>
    not?: InputJsonValue | JsonFieldRefInput<$PrismaModel> | JsonNullValueFilter
  }

  export type BoolNullableFilter<$PrismaModel = never> = {
    equals?: boolean | BooleanFieldRefInput<$PrismaModel> | null
    not?: NestedBoolNullableFilter<$PrismaModel> | boolean | null
  }

  export type UserPreferencesCountOrderByAggregateInput = {
    userId?: SortOrder
    profileList?: SortOrder
    print?: SortOrder
    language?: SortOrder
    warnAboutReaders?: SortOrder
    updatedAt?: SortOrder
  }

  export type UserPreferencesMaxOrderByAggregateInput = {
    userId?: SortOrder
    language?: SortOrder
    warnAboutReaders?: SortOrder
    updatedAt?: SortOrder
  }

  export type UserPreferencesMinOrderByAggregateInput = {
    userId?: SortOrder
    language?: SortOrder
    warnAboutReaders?: SortOrder
    updatedAt?: SortOrder
  }
  export type JsonNullableWithAggregatesFilter<$PrismaModel = never> =
    | PatchUndefined<
        Either<Required<JsonNullableWithAggregatesFilterBase<$PrismaModel>>, Exclude<keyof Required<JsonNullableWithAggregatesFilterBase<$PrismaModel>>, 'path'>>,
        Required<JsonNullableWithAggregatesFilterBase<$PrismaModel>>
      >
    | OptionalFlat<Omit<Required<JsonNullableWithAggregatesFilterBase<$PrismaModel>>, 'path'>>

  export type JsonNullableWithAggregatesFilterBase<$PrismaModel = never> = {
    equals?: InputJsonValue | JsonFieldRefInput<$PrismaModel> | JsonNullValueFilter
    path?: string[]
    mode?: QueryMode | EnumQueryModeFieldRefInput<$PrismaModel>
    string_contains?: string | StringFieldRefInput<$PrismaModel>
    string_starts_with?: string | StringFieldRefInput<$PrismaModel>
    string_ends_with?: string | StringFieldRefInput<$PrismaModel>
    array_starts_with?: InputJsonValue | JsonFieldRefInput<$PrismaModel> | null
    array_ends_with?: InputJsonValue | JsonFieldRefInput<$PrismaModel> | null
    array_contains?: InputJsonValue | JsonFieldRefInput<$PrismaModel> | null
    lt?: InputJsonValue | JsonFieldRefInput<$PrismaModel>
    lte?: InputJsonValue | JsonFieldRefInput<$PrismaModel>
    gt?: InputJsonValue | JsonFieldRefInput<$PrismaModel>
    gte?: InputJsonValue | JsonFieldRefInput<$PrismaModel>
    not?: InputJsonValue | JsonFieldRefInput<$PrismaModel> | JsonNullValueFilter
    _count?: NestedIntNullableFilter<$PrismaModel>
    _min?: NestedJsonNullableFilter<$PrismaModel>
    _max?: NestedJsonNullableFilter<$PrismaModel>
  }

  export type BoolNullableWithAggregatesFilter<$PrismaModel = never> = {
    equals?: boolean | BooleanFieldRefInput<$PrismaModel> | null
    not?: NestedBoolNullableWithAggregatesFilter<$PrismaModel> | boolean | null
    _count?: NestedIntNullableFilter<$PrismaModel>
    _min?: NestedBoolNullableFilter<$PrismaModel>
    _max?: NestedBoolNullableFilter<$PrismaModel>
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

  export type UsageCounterUserIdMetricCompoundUniqueInput = {
    userId: string
    metric: string
  }

  export type UsageCounterCountOrderByAggregateInput = {
    userId?: SortOrder
    metric?: SortOrder
    periodStart?: SortOrder
    days?: SortOrder
    value?: SortOrder
  }

  export type UsageCounterAvgOrderByAggregateInput = {
    days?: SortOrder
    value?: SortOrder
  }

  export type UsageCounterMaxOrderByAggregateInput = {
    userId?: SortOrder
    metric?: SortOrder
    periodStart?: SortOrder
    days?: SortOrder
    value?: SortOrder
  }

  export type UsageCounterMinOrderByAggregateInput = {
    userId?: SortOrder
    metric?: SortOrder
    periodStart?: SortOrder
    days?: SortOrder
    value?: SortOrder
  }

  export type UsageCounterSumOrderByAggregateInput = {
    days?: SortOrder
    value?: SortOrder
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
  export type JsonFilter<$PrismaModel = never> =
    | PatchUndefined<
        Either<Required<JsonFilterBase<$PrismaModel>>, Exclude<keyof Required<JsonFilterBase<$PrismaModel>>, 'path'>>,
        Required<JsonFilterBase<$PrismaModel>>
      >
    | OptionalFlat<Omit<Required<JsonFilterBase<$PrismaModel>>, 'path'>>

  export type JsonFilterBase<$PrismaModel = never> = {
    equals?: InputJsonValue | JsonFieldRefInput<$PrismaModel> | JsonNullValueFilter
    path?: string[]
    mode?: QueryMode | EnumQueryModeFieldRefInput<$PrismaModel>
    string_contains?: string | StringFieldRefInput<$PrismaModel>
    string_starts_with?: string | StringFieldRefInput<$PrismaModel>
    string_ends_with?: string | StringFieldRefInput<$PrismaModel>
    array_starts_with?: InputJsonValue | JsonFieldRefInput<$PrismaModel> | null
    array_ends_with?: InputJsonValue | JsonFieldRefInput<$PrismaModel> | null
    array_contains?: InputJsonValue | JsonFieldRefInput<$PrismaModel> | null
    lt?: InputJsonValue | JsonFieldRefInput<$PrismaModel>
    lte?: InputJsonValue | JsonFieldRefInput<$PrismaModel>
    gt?: InputJsonValue | JsonFieldRefInput<$PrismaModel>
    gte?: InputJsonValue | JsonFieldRefInput<$PrismaModel>
    not?: InputJsonValue | JsonFieldRefInput<$PrismaModel> | JsonNullValueFilter
  }

  export type AccountPlansCountOrderByAggregateInput = {
    limitsId?: SortOrder
    plans?: SortOrder
    version?: SortOrder
  }

  export type AccountPlansAvgOrderByAggregateInput = {
    version?: SortOrder
  }

  export type AccountPlansMaxOrderByAggregateInput = {
    limitsId?: SortOrder
    version?: SortOrder
  }

  export type AccountPlansMinOrderByAggregateInput = {
    limitsId?: SortOrder
    version?: SortOrder
  }

  export type AccountPlansSumOrderByAggregateInput = {
    version?: SortOrder
  }
  export type JsonWithAggregatesFilter<$PrismaModel = never> =
    | PatchUndefined<
        Either<Required<JsonWithAggregatesFilterBase<$PrismaModel>>, Exclude<keyof Required<JsonWithAggregatesFilterBase<$PrismaModel>>, 'path'>>,
        Required<JsonWithAggregatesFilterBase<$PrismaModel>>
      >
    | OptionalFlat<Omit<Required<JsonWithAggregatesFilterBase<$PrismaModel>>, 'path'>>

  export type JsonWithAggregatesFilterBase<$PrismaModel = never> = {
    equals?: InputJsonValue | JsonFieldRefInput<$PrismaModel> | JsonNullValueFilter
    path?: string[]
    mode?: QueryMode | EnumQueryModeFieldRefInput<$PrismaModel>
    string_contains?: string | StringFieldRefInput<$PrismaModel>
    string_starts_with?: string | StringFieldRefInput<$PrismaModel>
    string_ends_with?: string | StringFieldRefInput<$PrismaModel>
    array_starts_with?: InputJsonValue | JsonFieldRefInput<$PrismaModel> | null
    array_ends_with?: InputJsonValue | JsonFieldRefInput<$PrismaModel> | null
    array_contains?: InputJsonValue | JsonFieldRefInput<$PrismaModel> | null
    lt?: InputJsonValue | JsonFieldRefInput<$PrismaModel>
    lte?: InputJsonValue | JsonFieldRefInput<$PrismaModel>
    gt?: InputJsonValue | JsonFieldRefInput<$PrismaModel>
    gte?: InputJsonValue | JsonFieldRefInput<$PrismaModel>
    not?: InputJsonValue | JsonFieldRefInput<$PrismaModel> | JsonNullValueFilter
    _count?: NestedIntFilter<$PrismaModel>
    _min?: NestedJsonFilter<$PrismaModel>
    _max?: NestedJsonFilter<$PrismaModel>
  }

  export type SiteCountDayEventSourceCompoundUniqueInput = {
    day: Date | string
    event: string
    source: string
  }

  export type SiteCountCountOrderByAggregateInput = {
    day?: SortOrder
    event?: SortOrder
    source?: SortOrder
    count?: SortOrder
  }

  export type SiteCountAvgOrderByAggregateInput = {
    count?: SortOrder
  }

  export type SiteCountMaxOrderByAggregateInput = {
    day?: SortOrder
    event?: SortOrder
    source?: SortOrder
    count?: SortOrder
  }

  export type SiteCountMinOrderByAggregateInput = {
    day?: SortOrder
    event?: SortOrder
    source?: SortOrder
    count?: SortOrder
  }

  export type SiteCountSumOrderByAggregateInput = {
    count?: SortOrder
  }

  export type EnumProfileVisibilityFilter<$PrismaModel = never> = {
    equals?: $Enums.ProfileVisibility | EnumProfileVisibilityFieldRefInput<$PrismaModel>
    in?: $Enums.ProfileVisibility[] | ListEnumProfileVisibilityFieldRefInput<$PrismaModel>
    notIn?: $Enums.ProfileVisibility[] | ListEnumProfileVisibilityFieldRefInput<$PrismaModel>
    not?: NestedEnumProfileVisibilityFilter<$PrismaModel> | $Enums.ProfileVisibility
  }

  export type ProfileDataCountOrderByAggregateInput = {
    id?: SortOrder
    title?: SortOrder
    project?: SortOrder
    content?: SortOrder
    createdById?: SortOrder
    organizationId?: SortOrder
    employeeId?: SortOrder
    visibility?: SortOrder
    createdAt?: SortOrder
    updatedAt?: SortOrder
  }

  export type ProfileDataMaxOrderByAggregateInput = {
    id?: SortOrder
    title?: SortOrder
    project?: SortOrder
    createdById?: SortOrder
    organizationId?: SortOrder
    employeeId?: SortOrder
    visibility?: SortOrder
    createdAt?: SortOrder
    updatedAt?: SortOrder
  }

  export type ProfileDataMinOrderByAggregateInput = {
    id?: SortOrder
    title?: SortOrder
    project?: SortOrder
    createdById?: SortOrder
    organizationId?: SortOrder
    employeeId?: SortOrder
    visibility?: SortOrder
    createdAt?: SortOrder
    updatedAt?: SortOrder
  }

  export type EnumProfileVisibilityWithAggregatesFilter<$PrismaModel = never> = {
    equals?: $Enums.ProfileVisibility | EnumProfileVisibilityFieldRefInput<$PrismaModel>
    in?: $Enums.ProfileVisibility[] | ListEnumProfileVisibilityFieldRefInput<$PrismaModel>
    notIn?: $Enums.ProfileVisibility[] | ListEnumProfileVisibilityFieldRefInput<$PrismaModel>
    not?: NestedEnumProfileVisibilityWithAggregatesFilter<$PrismaModel> | $Enums.ProfileVisibility
    _count?: NestedIntFilter<$PrismaModel>
    _min?: NestedEnumProfileVisibilityFilter<$PrismaModel>
    _max?: NestedEnumProfileVisibilityFilter<$PrismaModel>
  }

  export type StringNullableListFilter<$PrismaModel = never> = {
    equals?: string[] | ListStringFieldRefInput<$PrismaModel> | null
    has?: string | StringFieldRefInput<$PrismaModel> | null
    hasEvery?: string[] | ListStringFieldRefInput<$PrismaModel>
    hasSome?: string[] | ListStringFieldRefInput<$PrismaModel>
    isEmpty?: boolean
  }

  export type BoolFilter<$PrismaModel = never> = {
    equals?: boolean | BooleanFieldRefInput<$PrismaModel>
    not?: NestedBoolFilter<$PrismaModel> | boolean
  }

  export type EnumLinkAccessFilter<$PrismaModel = never> = {
    equals?: $Enums.LinkAccess | EnumLinkAccessFieldRefInput<$PrismaModel>
    in?: $Enums.LinkAccess[] | ListEnumLinkAccessFieldRefInput<$PrismaModel>
    notIn?: $Enums.LinkAccess[] | ListEnumLinkAccessFieldRefInput<$PrismaModel>
    not?: NestedEnumLinkAccessFilter<$PrismaModel> | $Enums.LinkAccess
  }

  export type ProfileDataScalarRelationFilter = {
    is?: ProfileDataWhereInput
    isNot?: ProfileDataWhereInput
  }

  export type PageTicketListRelationFilter = {
    every?: PageTicketWhereInput
    some?: PageTicketWhereInput
    none?: PageTicketWhereInput
  }

  export type PageTicketOrderByRelationAggregateInput = {
    _count?: SortOrder
  }

  export type ResumeLinkCountOrderByAggregateInput = {
    id?: SortOrder
    code?: SortOrder
    profileDataId?: SortOrder
    hidden?: SortOrder
    anonymous?: SortOrder
    alias?: SortOrder
    access?: SortOrder
    templateId?: SortOrder
    settings?: SortOrder
    createdById?: SortOrder
    createdAt?: SortOrder
    updatedAt?: SortOrder
  }

  export type ResumeLinkMaxOrderByAggregateInput = {
    id?: SortOrder
    code?: SortOrder
    profileDataId?: SortOrder
    anonymous?: SortOrder
    alias?: SortOrder
    access?: SortOrder
    templateId?: SortOrder
    createdById?: SortOrder
    createdAt?: SortOrder
    updatedAt?: SortOrder
  }

  export type ResumeLinkMinOrderByAggregateInput = {
    id?: SortOrder
    code?: SortOrder
    profileDataId?: SortOrder
    anonymous?: SortOrder
    alias?: SortOrder
    access?: SortOrder
    templateId?: SortOrder
    createdById?: SortOrder
    createdAt?: SortOrder
    updatedAt?: SortOrder
  }

  export type BoolWithAggregatesFilter<$PrismaModel = never> = {
    equals?: boolean | BooleanFieldRefInput<$PrismaModel>
    not?: NestedBoolWithAggregatesFilter<$PrismaModel> | boolean
    _count?: NestedIntFilter<$PrismaModel>
    _min?: NestedBoolFilter<$PrismaModel>
    _max?: NestedBoolFilter<$PrismaModel>
  }

  export type EnumLinkAccessWithAggregatesFilter<$PrismaModel = never> = {
    equals?: $Enums.LinkAccess | EnumLinkAccessFieldRefInput<$PrismaModel>
    in?: $Enums.LinkAccess[] | ListEnumLinkAccessFieldRefInput<$PrismaModel>
    notIn?: $Enums.LinkAccess[] | ListEnumLinkAccessFieldRefInput<$PrismaModel>
    not?: NestedEnumLinkAccessWithAggregatesFilter<$PrismaModel> | $Enums.LinkAccess
    _count?: NestedIntFilter<$PrismaModel>
    _min?: NestedEnumLinkAccessFilter<$PrismaModel>
    _max?: NestedEnumLinkAccessFilter<$PrismaModel>
  }

  export type ResumeLinkScalarRelationFilter = {
    is?: ResumeLinkWhereInput
    isNot?: ResumeLinkWhereInput
  }

  export type PageTicketCountOrderByAggregateInput = {
    id?: SortOrder
    linkId?: SortOrder
    page?: SortOrder
    request?: SortOrder
    createdAt?: SortOrder
    keptUntil?: SortOrder
    lockedUntil?: SortOrder
  }

  export type PageTicketMaxOrderByAggregateInput = {
    id?: SortOrder
    linkId?: SortOrder
    page?: SortOrder
    request?: SortOrder
    createdAt?: SortOrder
    keptUntil?: SortOrder
    lockedUntil?: SortOrder
  }

  export type PageTicketMinOrderByAggregateInput = {
    id?: SortOrder
    linkId?: SortOrder
    page?: SortOrder
    request?: SortOrder
    createdAt?: SortOrder
    keptUntil?: SortOrder
    lockedUntil?: SortOrder
  }

  export type EnumJobTypeFilter<$PrismaModel = never> = {
    equals?: $Enums.JobType | EnumJobTypeFieldRefInput<$PrismaModel>
    in?: $Enums.JobType[] | ListEnumJobTypeFieldRefInput<$PrismaModel>
    notIn?: $Enums.JobType[] | ListEnumJobTypeFieldRefInput<$PrismaModel>
    not?: NestedEnumJobTypeFilter<$PrismaModel> | $Enums.JobType
  }

  export type EnumJobStatusFilter<$PrismaModel = never> = {
    equals?: $Enums.JobStatus | EnumJobStatusFieldRefInput<$PrismaModel>
    in?: $Enums.JobStatus[] | ListEnumJobStatusFieldRefInput<$PrismaModel>
    notIn?: $Enums.JobStatus[] | ListEnumJobStatusFieldRefInput<$PrismaModel>
    not?: NestedEnumJobStatusFilter<$PrismaModel> | $Enums.JobStatus
  }

  export type BytesNullableFilter<$PrismaModel = never> = {
    equals?: Bytes | BytesFieldRefInput<$PrismaModel> | null
    in?: Bytes[] | ListBytesFieldRefInput<$PrismaModel> | null
    notIn?: Bytes[] | ListBytesFieldRefInput<$PrismaModel> | null
    not?: NestedBytesNullableFilter<$PrismaModel> | Bytes | null
  }

  export type ResumeLinkNullableScalarRelationFilter = {
    is?: ResumeLinkWhereInput | null
    isNot?: ResumeLinkWhereInput | null
  }

  export type ProfileDataNullableScalarRelationFilter = {
    is?: ProfileDataWhereInput | null
    isNot?: ProfileDataWhereInput | null
  }

  export type JobCountOrderByAggregateInput = {
    id?: SortOrder
    type?: SortOrder
    status?: SortOrder
    fileName?: SortOrder
    file?: SortOrder
    input?: SortOrder
    result?: SortOrder
    pdf?: SortOrder
    problem?: SortOrder
    usePeriodStart?: SortOrder
    limitsId?: SortOrder
    attempts?: SortOrder
    lockedUntil?: SortOrder
    keptUntil?: SortOrder
    linkId?: SortOrder
    page?: SortOrder
    profileDataId?: SortOrder
    createdById?: SortOrder
    createdAt?: SortOrder
    finishedAt?: SortOrder
    usedAt?: SortOrder
  }

  export type JobAvgOrderByAggregateInput = {
    attempts?: SortOrder
  }

  export type JobMaxOrderByAggregateInput = {
    id?: SortOrder
    type?: SortOrder
    status?: SortOrder
    fileName?: SortOrder
    file?: SortOrder
    pdf?: SortOrder
    problem?: SortOrder
    usePeriodStart?: SortOrder
    limitsId?: SortOrder
    attempts?: SortOrder
    lockedUntil?: SortOrder
    keptUntil?: SortOrder
    linkId?: SortOrder
    page?: SortOrder
    profileDataId?: SortOrder
    createdById?: SortOrder
    createdAt?: SortOrder
    finishedAt?: SortOrder
    usedAt?: SortOrder
  }

  export type JobMinOrderByAggregateInput = {
    id?: SortOrder
    type?: SortOrder
    status?: SortOrder
    fileName?: SortOrder
    file?: SortOrder
    pdf?: SortOrder
    problem?: SortOrder
    usePeriodStart?: SortOrder
    limitsId?: SortOrder
    attempts?: SortOrder
    lockedUntil?: SortOrder
    keptUntil?: SortOrder
    linkId?: SortOrder
    page?: SortOrder
    profileDataId?: SortOrder
    createdById?: SortOrder
    createdAt?: SortOrder
    finishedAt?: SortOrder
    usedAt?: SortOrder
  }

  export type JobSumOrderByAggregateInput = {
    attempts?: SortOrder
  }

  export type EnumJobTypeWithAggregatesFilter<$PrismaModel = never> = {
    equals?: $Enums.JobType | EnumJobTypeFieldRefInput<$PrismaModel>
    in?: $Enums.JobType[] | ListEnumJobTypeFieldRefInput<$PrismaModel>
    notIn?: $Enums.JobType[] | ListEnumJobTypeFieldRefInput<$PrismaModel>
    not?: NestedEnumJobTypeWithAggregatesFilter<$PrismaModel> | $Enums.JobType
    _count?: NestedIntFilter<$PrismaModel>
    _min?: NestedEnumJobTypeFilter<$PrismaModel>
    _max?: NestedEnumJobTypeFilter<$PrismaModel>
  }

  export type EnumJobStatusWithAggregatesFilter<$PrismaModel = never> = {
    equals?: $Enums.JobStatus | EnumJobStatusFieldRefInput<$PrismaModel>
    in?: $Enums.JobStatus[] | ListEnumJobStatusFieldRefInput<$PrismaModel>
    notIn?: $Enums.JobStatus[] | ListEnumJobStatusFieldRefInput<$PrismaModel>
    not?: NestedEnumJobStatusWithAggregatesFilter<$PrismaModel> | $Enums.JobStatus
    _count?: NestedIntFilter<$PrismaModel>
    _min?: NestedEnumJobStatusFilter<$PrismaModel>
    _max?: NestedEnumJobStatusFilter<$PrismaModel>
  }

  export type BytesNullableWithAggregatesFilter<$PrismaModel = never> = {
    equals?: Bytes | BytesFieldRefInput<$PrismaModel> | null
    in?: Bytes[] | ListBytesFieldRefInput<$PrismaModel> | null
    notIn?: Bytes[] | ListBytesFieldRefInput<$PrismaModel> | null
    not?: NestedBytesNullableWithAggregatesFilter<$PrismaModel> | Bytes | null
    _count?: NestedIntNullableFilter<$PrismaModel>
    _min?: NestedBytesNullableFilter<$PrismaModel>
    _max?: NestedBytesNullableFilter<$PrismaModel>
  }

  export type OrganizationCreateNestedOneWithoutUsersInput = {
    create?: XOR<OrganizationCreateWithoutUsersInput, OrganizationUncheckedCreateWithoutUsersInput>
    connectOrCreate?: OrganizationCreateOrConnectWithoutUsersInput
    connect?: OrganizationWhereUniqueInput
  }

  export type EmployeeCreateNestedOneWithoutUserInput = {
    create?: XOR<EmployeeCreateWithoutUserInput, EmployeeUncheckedCreateWithoutUserInput>
    connectOrCreate?: EmployeeCreateOrConnectWithoutUserInput
    connect?: EmployeeWhereUniqueInput
  }

  export type OrganizationManagerCreateNestedOneWithoutUserInput = {
    create?: XOR<OrganizationManagerCreateWithoutUserInput, OrganizationManagerUncheckedCreateWithoutUserInput>
    connectOrCreate?: OrganizationManagerCreateOrConnectWithoutUserInput
    connect?: OrganizationManagerWhereUniqueInput
  }

  export type ProfileDataCreateNestedManyWithoutCreatedByInput = {
    create?: XOR<ProfileDataCreateWithoutCreatedByInput, ProfileDataUncheckedCreateWithoutCreatedByInput> | ProfileDataCreateWithoutCreatedByInput[] | ProfileDataUncheckedCreateWithoutCreatedByInput[]
    connectOrCreate?: ProfileDataCreateOrConnectWithoutCreatedByInput | ProfileDataCreateOrConnectWithoutCreatedByInput[]
    createMany?: ProfileDataCreateManyCreatedByInputEnvelope
    connect?: ProfileDataWhereUniqueInput | ProfileDataWhereUniqueInput[]
  }

  export type JobCreateNestedManyWithoutCreatedByInput = {
    create?: XOR<JobCreateWithoutCreatedByInput, JobUncheckedCreateWithoutCreatedByInput> | JobCreateWithoutCreatedByInput[] | JobUncheckedCreateWithoutCreatedByInput[]
    connectOrCreate?: JobCreateOrConnectWithoutCreatedByInput | JobCreateOrConnectWithoutCreatedByInput[]
    createMany?: JobCreateManyCreatedByInputEnvelope
    connect?: JobWhereUniqueInput | JobWhereUniqueInput[]
  }

  export type UserPreferencesCreateNestedOneWithoutUserInput = {
    create?: XOR<UserPreferencesCreateWithoutUserInput, UserPreferencesUncheckedCreateWithoutUserInput>
    connectOrCreate?: UserPreferencesCreateOrConnectWithoutUserInput
    connect?: UserPreferencesWhereUniqueInput
  }

  export type ResumeLinkCreateNestedManyWithoutCreatedByInput = {
    create?: XOR<ResumeLinkCreateWithoutCreatedByInput, ResumeLinkUncheckedCreateWithoutCreatedByInput> | ResumeLinkCreateWithoutCreatedByInput[] | ResumeLinkUncheckedCreateWithoutCreatedByInput[]
    connectOrCreate?: ResumeLinkCreateOrConnectWithoutCreatedByInput | ResumeLinkCreateOrConnectWithoutCreatedByInput[]
    createMany?: ResumeLinkCreateManyCreatedByInputEnvelope
    connect?: ResumeLinkWhereUniqueInput | ResumeLinkWhereUniqueInput[]
  }

  export type EmployeeUncheckedCreateNestedOneWithoutUserInput = {
    create?: XOR<EmployeeCreateWithoutUserInput, EmployeeUncheckedCreateWithoutUserInput>
    connectOrCreate?: EmployeeCreateOrConnectWithoutUserInput
    connect?: EmployeeWhereUniqueInput
  }

  export type OrganizationManagerUncheckedCreateNestedOneWithoutUserInput = {
    create?: XOR<OrganizationManagerCreateWithoutUserInput, OrganizationManagerUncheckedCreateWithoutUserInput>
    connectOrCreate?: OrganizationManagerCreateOrConnectWithoutUserInput
    connect?: OrganizationManagerWhereUniqueInput
  }

  export type ProfileDataUncheckedCreateNestedManyWithoutCreatedByInput = {
    create?: XOR<ProfileDataCreateWithoutCreatedByInput, ProfileDataUncheckedCreateWithoutCreatedByInput> | ProfileDataCreateWithoutCreatedByInput[] | ProfileDataUncheckedCreateWithoutCreatedByInput[]
    connectOrCreate?: ProfileDataCreateOrConnectWithoutCreatedByInput | ProfileDataCreateOrConnectWithoutCreatedByInput[]
    createMany?: ProfileDataCreateManyCreatedByInputEnvelope
    connect?: ProfileDataWhereUniqueInput | ProfileDataWhereUniqueInput[]
  }

  export type JobUncheckedCreateNestedManyWithoutCreatedByInput = {
    create?: XOR<JobCreateWithoutCreatedByInput, JobUncheckedCreateWithoutCreatedByInput> | JobCreateWithoutCreatedByInput[] | JobUncheckedCreateWithoutCreatedByInput[]
    connectOrCreate?: JobCreateOrConnectWithoutCreatedByInput | JobCreateOrConnectWithoutCreatedByInput[]
    createMany?: JobCreateManyCreatedByInputEnvelope
    connect?: JobWhereUniqueInput | JobWhereUniqueInput[]
  }

  export type UserPreferencesUncheckedCreateNestedOneWithoutUserInput = {
    create?: XOR<UserPreferencesCreateWithoutUserInput, UserPreferencesUncheckedCreateWithoutUserInput>
    connectOrCreate?: UserPreferencesCreateOrConnectWithoutUserInput
    connect?: UserPreferencesWhereUniqueInput
  }

  export type ResumeLinkUncheckedCreateNestedManyWithoutCreatedByInput = {
    create?: XOR<ResumeLinkCreateWithoutCreatedByInput, ResumeLinkUncheckedCreateWithoutCreatedByInput> | ResumeLinkCreateWithoutCreatedByInput[] | ResumeLinkUncheckedCreateWithoutCreatedByInput[]
    connectOrCreate?: ResumeLinkCreateOrConnectWithoutCreatedByInput | ResumeLinkCreateOrConnectWithoutCreatedByInput[]
    createMany?: ResumeLinkCreateManyCreatedByInputEnvelope
    connect?: ResumeLinkWhereUniqueInput | ResumeLinkWhereUniqueInput[]
  }

  export type StringFieldUpdateOperationsInput = {
    set?: string
  }

  export type DateTimeFieldUpdateOperationsInput = {
    set?: Date | string
  }

  export type NullableDateTimeFieldUpdateOperationsInput = {
    set?: Date | string | null
  }

  export type OrganizationUpdateOneWithoutUsersNestedInput = {
    create?: XOR<OrganizationCreateWithoutUsersInput, OrganizationUncheckedCreateWithoutUsersInput>
    connectOrCreate?: OrganizationCreateOrConnectWithoutUsersInput
    upsert?: OrganizationUpsertWithoutUsersInput
    disconnect?: OrganizationWhereInput | boolean
    delete?: OrganizationWhereInput | boolean
    connect?: OrganizationWhereUniqueInput
    update?: XOR<XOR<OrganizationUpdateToOneWithWhereWithoutUsersInput, OrganizationUpdateWithoutUsersInput>, OrganizationUncheckedUpdateWithoutUsersInput>
  }

  export type EmployeeUpdateOneWithoutUserNestedInput = {
    create?: XOR<EmployeeCreateWithoutUserInput, EmployeeUncheckedCreateWithoutUserInput>
    connectOrCreate?: EmployeeCreateOrConnectWithoutUserInput
    upsert?: EmployeeUpsertWithoutUserInput
    disconnect?: EmployeeWhereInput | boolean
    delete?: EmployeeWhereInput | boolean
    connect?: EmployeeWhereUniqueInput
    update?: XOR<XOR<EmployeeUpdateToOneWithWhereWithoutUserInput, EmployeeUpdateWithoutUserInput>, EmployeeUncheckedUpdateWithoutUserInput>
  }

  export type OrganizationManagerUpdateOneWithoutUserNestedInput = {
    create?: XOR<OrganizationManagerCreateWithoutUserInput, OrganizationManagerUncheckedCreateWithoutUserInput>
    connectOrCreate?: OrganizationManagerCreateOrConnectWithoutUserInput
    upsert?: OrganizationManagerUpsertWithoutUserInput
    disconnect?: OrganizationManagerWhereInput | boolean
    delete?: OrganizationManagerWhereInput | boolean
    connect?: OrganizationManagerWhereUniqueInput
    update?: XOR<XOR<OrganizationManagerUpdateToOneWithWhereWithoutUserInput, OrganizationManagerUpdateWithoutUserInput>, OrganizationManagerUncheckedUpdateWithoutUserInput>
  }

  export type ProfileDataUpdateManyWithoutCreatedByNestedInput = {
    create?: XOR<ProfileDataCreateWithoutCreatedByInput, ProfileDataUncheckedCreateWithoutCreatedByInput> | ProfileDataCreateWithoutCreatedByInput[] | ProfileDataUncheckedCreateWithoutCreatedByInput[]
    connectOrCreate?: ProfileDataCreateOrConnectWithoutCreatedByInput | ProfileDataCreateOrConnectWithoutCreatedByInput[]
    upsert?: ProfileDataUpsertWithWhereUniqueWithoutCreatedByInput | ProfileDataUpsertWithWhereUniqueWithoutCreatedByInput[]
    createMany?: ProfileDataCreateManyCreatedByInputEnvelope
    set?: ProfileDataWhereUniqueInput | ProfileDataWhereUniqueInput[]
    disconnect?: ProfileDataWhereUniqueInput | ProfileDataWhereUniqueInput[]
    delete?: ProfileDataWhereUniqueInput | ProfileDataWhereUniqueInput[]
    connect?: ProfileDataWhereUniqueInput | ProfileDataWhereUniqueInput[]
    update?: ProfileDataUpdateWithWhereUniqueWithoutCreatedByInput | ProfileDataUpdateWithWhereUniqueWithoutCreatedByInput[]
    updateMany?: ProfileDataUpdateManyWithWhereWithoutCreatedByInput | ProfileDataUpdateManyWithWhereWithoutCreatedByInput[]
    deleteMany?: ProfileDataScalarWhereInput | ProfileDataScalarWhereInput[]
  }

  export type JobUpdateManyWithoutCreatedByNestedInput = {
    create?: XOR<JobCreateWithoutCreatedByInput, JobUncheckedCreateWithoutCreatedByInput> | JobCreateWithoutCreatedByInput[] | JobUncheckedCreateWithoutCreatedByInput[]
    connectOrCreate?: JobCreateOrConnectWithoutCreatedByInput | JobCreateOrConnectWithoutCreatedByInput[]
    upsert?: JobUpsertWithWhereUniqueWithoutCreatedByInput | JobUpsertWithWhereUniqueWithoutCreatedByInput[]
    createMany?: JobCreateManyCreatedByInputEnvelope
    set?: JobWhereUniqueInput | JobWhereUniqueInput[]
    disconnect?: JobWhereUniqueInput | JobWhereUniqueInput[]
    delete?: JobWhereUniqueInput | JobWhereUniqueInput[]
    connect?: JobWhereUniqueInput | JobWhereUniqueInput[]
    update?: JobUpdateWithWhereUniqueWithoutCreatedByInput | JobUpdateWithWhereUniqueWithoutCreatedByInput[]
    updateMany?: JobUpdateManyWithWhereWithoutCreatedByInput | JobUpdateManyWithWhereWithoutCreatedByInput[]
    deleteMany?: JobScalarWhereInput | JobScalarWhereInput[]
  }

  export type UserPreferencesUpdateOneWithoutUserNestedInput = {
    create?: XOR<UserPreferencesCreateWithoutUserInput, UserPreferencesUncheckedCreateWithoutUserInput>
    connectOrCreate?: UserPreferencesCreateOrConnectWithoutUserInput
    upsert?: UserPreferencesUpsertWithoutUserInput
    disconnect?: UserPreferencesWhereInput | boolean
    delete?: UserPreferencesWhereInput | boolean
    connect?: UserPreferencesWhereUniqueInput
    update?: XOR<XOR<UserPreferencesUpdateToOneWithWhereWithoutUserInput, UserPreferencesUpdateWithoutUserInput>, UserPreferencesUncheckedUpdateWithoutUserInput>
  }

  export type ResumeLinkUpdateManyWithoutCreatedByNestedInput = {
    create?: XOR<ResumeLinkCreateWithoutCreatedByInput, ResumeLinkUncheckedCreateWithoutCreatedByInput> | ResumeLinkCreateWithoutCreatedByInput[] | ResumeLinkUncheckedCreateWithoutCreatedByInput[]
    connectOrCreate?: ResumeLinkCreateOrConnectWithoutCreatedByInput | ResumeLinkCreateOrConnectWithoutCreatedByInput[]
    upsert?: ResumeLinkUpsertWithWhereUniqueWithoutCreatedByInput | ResumeLinkUpsertWithWhereUniqueWithoutCreatedByInput[]
    createMany?: ResumeLinkCreateManyCreatedByInputEnvelope
    set?: ResumeLinkWhereUniqueInput | ResumeLinkWhereUniqueInput[]
    disconnect?: ResumeLinkWhereUniqueInput | ResumeLinkWhereUniqueInput[]
    delete?: ResumeLinkWhereUniqueInput | ResumeLinkWhereUniqueInput[]
    connect?: ResumeLinkWhereUniqueInput | ResumeLinkWhereUniqueInput[]
    update?: ResumeLinkUpdateWithWhereUniqueWithoutCreatedByInput | ResumeLinkUpdateWithWhereUniqueWithoutCreatedByInput[]
    updateMany?: ResumeLinkUpdateManyWithWhereWithoutCreatedByInput | ResumeLinkUpdateManyWithWhereWithoutCreatedByInput[]
    deleteMany?: ResumeLinkScalarWhereInput | ResumeLinkScalarWhereInput[]
  }

  export type NullableStringFieldUpdateOperationsInput = {
    set?: string | null
  }

  export type EmployeeUncheckedUpdateOneWithoutUserNestedInput = {
    create?: XOR<EmployeeCreateWithoutUserInput, EmployeeUncheckedCreateWithoutUserInput>
    connectOrCreate?: EmployeeCreateOrConnectWithoutUserInput
    upsert?: EmployeeUpsertWithoutUserInput
    disconnect?: EmployeeWhereInput | boolean
    delete?: EmployeeWhereInput | boolean
    connect?: EmployeeWhereUniqueInput
    update?: XOR<XOR<EmployeeUpdateToOneWithWhereWithoutUserInput, EmployeeUpdateWithoutUserInput>, EmployeeUncheckedUpdateWithoutUserInput>
  }

  export type OrganizationManagerUncheckedUpdateOneWithoutUserNestedInput = {
    create?: XOR<OrganizationManagerCreateWithoutUserInput, OrganizationManagerUncheckedCreateWithoutUserInput>
    connectOrCreate?: OrganizationManagerCreateOrConnectWithoutUserInput
    upsert?: OrganizationManagerUpsertWithoutUserInput
    disconnect?: OrganizationManagerWhereInput | boolean
    delete?: OrganizationManagerWhereInput | boolean
    connect?: OrganizationManagerWhereUniqueInput
    update?: XOR<XOR<OrganizationManagerUpdateToOneWithWhereWithoutUserInput, OrganizationManagerUpdateWithoutUserInput>, OrganizationManagerUncheckedUpdateWithoutUserInput>
  }

  export type ProfileDataUncheckedUpdateManyWithoutCreatedByNestedInput = {
    create?: XOR<ProfileDataCreateWithoutCreatedByInput, ProfileDataUncheckedCreateWithoutCreatedByInput> | ProfileDataCreateWithoutCreatedByInput[] | ProfileDataUncheckedCreateWithoutCreatedByInput[]
    connectOrCreate?: ProfileDataCreateOrConnectWithoutCreatedByInput | ProfileDataCreateOrConnectWithoutCreatedByInput[]
    upsert?: ProfileDataUpsertWithWhereUniqueWithoutCreatedByInput | ProfileDataUpsertWithWhereUniqueWithoutCreatedByInput[]
    createMany?: ProfileDataCreateManyCreatedByInputEnvelope
    set?: ProfileDataWhereUniqueInput | ProfileDataWhereUniqueInput[]
    disconnect?: ProfileDataWhereUniqueInput | ProfileDataWhereUniqueInput[]
    delete?: ProfileDataWhereUniqueInput | ProfileDataWhereUniqueInput[]
    connect?: ProfileDataWhereUniqueInput | ProfileDataWhereUniqueInput[]
    update?: ProfileDataUpdateWithWhereUniqueWithoutCreatedByInput | ProfileDataUpdateWithWhereUniqueWithoutCreatedByInput[]
    updateMany?: ProfileDataUpdateManyWithWhereWithoutCreatedByInput | ProfileDataUpdateManyWithWhereWithoutCreatedByInput[]
    deleteMany?: ProfileDataScalarWhereInput | ProfileDataScalarWhereInput[]
  }

  export type JobUncheckedUpdateManyWithoutCreatedByNestedInput = {
    create?: XOR<JobCreateWithoutCreatedByInput, JobUncheckedCreateWithoutCreatedByInput> | JobCreateWithoutCreatedByInput[] | JobUncheckedCreateWithoutCreatedByInput[]
    connectOrCreate?: JobCreateOrConnectWithoutCreatedByInput | JobCreateOrConnectWithoutCreatedByInput[]
    upsert?: JobUpsertWithWhereUniqueWithoutCreatedByInput | JobUpsertWithWhereUniqueWithoutCreatedByInput[]
    createMany?: JobCreateManyCreatedByInputEnvelope
    set?: JobWhereUniqueInput | JobWhereUniqueInput[]
    disconnect?: JobWhereUniqueInput | JobWhereUniqueInput[]
    delete?: JobWhereUniqueInput | JobWhereUniqueInput[]
    connect?: JobWhereUniqueInput | JobWhereUniqueInput[]
    update?: JobUpdateWithWhereUniqueWithoutCreatedByInput | JobUpdateWithWhereUniqueWithoutCreatedByInput[]
    updateMany?: JobUpdateManyWithWhereWithoutCreatedByInput | JobUpdateManyWithWhereWithoutCreatedByInput[]
    deleteMany?: JobScalarWhereInput | JobScalarWhereInput[]
  }

  export type UserPreferencesUncheckedUpdateOneWithoutUserNestedInput = {
    create?: XOR<UserPreferencesCreateWithoutUserInput, UserPreferencesUncheckedCreateWithoutUserInput>
    connectOrCreate?: UserPreferencesCreateOrConnectWithoutUserInput
    upsert?: UserPreferencesUpsertWithoutUserInput
    disconnect?: UserPreferencesWhereInput | boolean
    delete?: UserPreferencesWhereInput | boolean
    connect?: UserPreferencesWhereUniqueInput
    update?: XOR<XOR<UserPreferencesUpdateToOneWithWhereWithoutUserInput, UserPreferencesUpdateWithoutUserInput>, UserPreferencesUncheckedUpdateWithoutUserInput>
  }

  export type ResumeLinkUncheckedUpdateManyWithoutCreatedByNestedInput = {
    create?: XOR<ResumeLinkCreateWithoutCreatedByInput, ResumeLinkUncheckedCreateWithoutCreatedByInput> | ResumeLinkCreateWithoutCreatedByInput[] | ResumeLinkUncheckedCreateWithoutCreatedByInput[]
    connectOrCreate?: ResumeLinkCreateOrConnectWithoutCreatedByInput | ResumeLinkCreateOrConnectWithoutCreatedByInput[]
    upsert?: ResumeLinkUpsertWithWhereUniqueWithoutCreatedByInput | ResumeLinkUpsertWithWhereUniqueWithoutCreatedByInput[]
    createMany?: ResumeLinkCreateManyCreatedByInputEnvelope
    set?: ResumeLinkWhereUniqueInput | ResumeLinkWhereUniqueInput[]
    disconnect?: ResumeLinkWhereUniqueInput | ResumeLinkWhereUniqueInput[]
    delete?: ResumeLinkWhereUniqueInput | ResumeLinkWhereUniqueInput[]
    connect?: ResumeLinkWhereUniqueInput | ResumeLinkWhereUniqueInput[]
    update?: ResumeLinkUpdateWithWhereUniqueWithoutCreatedByInput | ResumeLinkUpdateWithWhereUniqueWithoutCreatedByInput[]
    updateMany?: ResumeLinkUpdateManyWithWhereWithoutCreatedByInput | ResumeLinkUpdateManyWithWhereWithoutCreatedByInput[]
    deleteMany?: ResumeLinkScalarWhereInput | ResumeLinkScalarWhereInput[]
  }

  export type UserCreateNestedManyWithoutOrganizationInput = {
    create?: XOR<UserCreateWithoutOrganizationInput, UserUncheckedCreateWithoutOrganizationInput> | UserCreateWithoutOrganizationInput[] | UserUncheckedCreateWithoutOrganizationInput[]
    connectOrCreate?: UserCreateOrConnectWithoutOrganizationInput | UserCreateOrConnectWithoutOrganizationInput[]
    createMany?: UserCreateManyOrganizationInputEnvelope
    connect?: UserWhereUniqueInput | UserWhereUniqueInput[]
  }

  export type OrganizationManagerCreateNestedManyWithoutOrganizationInput = {
    create?: XOR<OrganizationManagerCreateWithoutOrganizationInput, OrganizationManagerUncheckedCreateWithoutOrganizationInput> | OrganizationManagerCreateWithoutOrganizationInput[] | OrganizationManagerUncheckedCreateWithoutOrganizationInput[]
    connectOrCreate?: OrganizationManagerCreateOrConnectWithoutOrganizationInput | OrganizationManagerCreateOrConnectWithoutOrganizationInput[]
    createMany?: OrganizationManagerCreateManyOrganizationInputEnvelope
    connect?: OrganizationManagerWhereUniqueInput | OrganizationManagerWhereUniqueInput[]
  }

  export type EmployeeCreateNestedManyWithoutOrganizationInput = {
    create?: XOR<EmployeeCreateWithoutOrganizationInput, EmployeeUncheckedCreateWithoutOrganizationInput> | EmployeeCreateWithoutOrganizationInput[] | EmployeeUncheckedCreateWithoutOrganizationInput[]
    connectOrCreate?: EmployeeCreateOrConnectWithoutOrganizationInput | EmployeeCreateOrConnectWithoutOrganizationInput[]
    createMany?: EmployeeCreateManyOrganizationInputEnvelope
    connect?: EmployeeWhereUniqueInput | EmployeeWhereUniqueInput[]
  }

  export type ProfileDataCreateNestedManyWithoutOrganizationInput = {
    create?: XOR<ProfileDataCreateWithoutOrganizationInput, ProfileDataUncheckedCreateWithoutOrganizationInput> | ProfileDataCreateWithoutOrganizationInput[] | ProfileDataUncheckedCreateWithoutOrganizationInput[]
    connectOrCreate?: ProfileDataCreateOrConnectWithoutOrganizationInput | ProfileDataCreateOrConnectWithoutOrganizationInput[]
    createMany?: ProfileDataCreateManyOrganizationInputEnvelope
    connect?: ProfileDataWhereUniqueInput | ProfileDataWhereUniqueInput[]
  }

  export type OrganizationBrandCreateNestedOneWithoutOrganizationInput = {
    create?: XOR<OrganizationBrandCreateWithoutOrganizationInput, OrganizationBrandUncheckedCreateWithoutOrganizationInput>
    connectOrCreate?: OrganizationBrandCreateOrConnectWithoutOrganizationInput
    connect?: OrganizationBrandWhereUniqueInput
  }

  export type ClientNameCreateNestedManyWithoutOrganizationInput = {
    create?: XOR<ClientNameCreateWithoutOrganizationInput, ClientNameUncheckedCreateWithoutOrganizationInput> | ClientNameCreateWithoutOrganizationInput[] | ClientNameUncheckedCreateWithoutOrganizationInput[]
    connectOrCreate?: ClientNameCreateOrConnectWithoutOrganizationInput | ClientNameCreateOrConnectWithoutOrganizationInput[]
    createMany?: ClientNameCreateManyOrganizationInputEnvelope
    connect?: ClientNameWhereUniqueInput | ClientNameWhereUniqueInput[]
  }

  export type UserUncheckedCreateNestedManyWithoutOrganizationInput = {
    create?: XOR<UserCreateWithoutOrganizationInput, UserUncheckedCreateWithoutOrganizationInput> | UserCreateWithoutOrganizationInput[] | UserUncheckedCreateWithoutOrganizationInput[]
    connectOrCreate?: UserCreateOrConnectWithoutOrganizationInput | UserCreateOrConnectWithoutOrganizationInput[]
    createMany?: UserCreateManyOrganizationInputEnvelope
    connect?: UserWhereUniqueInput | UserWhereUniqueInput[]
  }

  export type OrganizationManagerUncheckedCreateNestedManyWithoutOrganizationInput = {
    create?: XOR<OrganizationManagerCreateWithoutOrganizationInput, OrganizationManagerUncheckedCreateWithoutOrganizationInput> | OrganizationManagerCreateWithoutOrganizationInput[] | OrganizationManagerUncheckedCreateWithoutOrganizationInput[]
    connectOrCreate?: OrganizationManagerCreateOrConnectWithoutOrganizationInput | OrganizationManagerCreateOrConnectWithoutOrganizationInput[]
    createMany?: OrganizationManagerCreateManyOrganizationInputEnvelope
    connect?: OrganizationManagerWhereUniqueInput | OrganizationManagerWhereUniqueInput[]
  }

  export type EmployeeUncheckedCreateNestedManyWithoutOrganizationInput = {
    create?: XOR<EmployeeCreateWithoutOrganizationInput, EmployeeUncheckedCreateWithoutOrganizationInput> | EmployeeCreateWithoutOrganizationInput[] | EmployeeUncheckedCreateWithoutOrganizationInput[]
    connectOrCreate?: EmployeeCreateOrConnectWithoutOrganizationInput | EmployeeCreateOrConnectWithoutOrganizationInput[]
    createMany?: EmployeeCreateManyOrganizationInputEnvelope
    connect?: EmployeeWhereUniqueInput | EmployeeWhereUniqueInput[]
  }

  export type ProfileDataUncheckedCreateNestedManyWithoutOrganizationInput = {
    create?: XOR<ProfileDataCreateWithoutOrganizationInput, ProfileDataUncheckedCreateWithoutOrganizationInput> | ProfileDataCreateWithoutOrganizationInput[] | ProfileDataUncheckedCreateWithoutOrganizationInput[]
    connectOrCreate?: ProfileDataCreateOrConnectWithoutOrganizationInput | ProfileDataCreateOrConnectWithoutOrganizationInput[]
    createMany?: ProfileDataCreateManyOrganizationInputEnvelope
    connect?: ProfileDataWhereUniqueInput | ProfileDataWhereUniqueInput[]
  }

  export type OrganizationBrandUncheckedCreateNestedOneWithoutOrganizationInput = {
    create?: XOR<OrganizationBrandCreateWithoutOrganizationInput, OrganizationBrandUncheckedCreateWithoutOrganizationInput>
    connectOrCreate?: OrganizationBrandCreateOrConnectWithoutOrganizationInput
    connect?: OrganizationBrandWhereUniqueInput
  }

  export type ClientNameUncheckedCreateNestedManyWithoutOrganizationInput = {
    create?: XOR<ClientNameCreateWithoutOrganizationInput, ClientNameUncheckedCreateWithoutOrganizationInput> | ClientNameCreateWithoutOrganizationInput[] | ClientNameUncheckedCreateWithoutOrganizationInput[]
    connectOrCreate?: ClientNameCreateOrConnectWithoutOrganizationInput | ClientNameCreateOrConnectWithoutOrganizationInput[]
    createMany?: ClientNameCreateManyOrganizationInputEnvelope
    connect?: ClientNameWhereUniqueInput | ClientNameWhereUniqueInput[]
  }

  export type UserUpdateManyWithoutOrganizationNestedInput = {
    create?: XOR<UserCreateWithoutOrganizationInput, UserUncheckedCreateWithoutOrganizationInput> | UserCreateWithoutOrganizationInput[] | UserUncheckedCreateWithoutOrganizationInput[]
    connectOrCreate?: UserCreateOrConnectWithoutOrganizationInput | UserCreateOrConnectWithoutOrganizationInput[]
    upsert?: UserUpsertWithWhereUniqueWithoutOrganizationInput | UserUpsertWithWhereUniqueWithoutOrganizationInput[]
    createMany?: UserCreateManyOrganizationInputEnvelope
    set?: UserWhereUniqueInput | UserWhereUniqueInput[]
    disconnect?: UserWhereUniqueInput | UserWhereUniqueInput[]
    delete?: UserWhereUniqueInput | UserWhereUniqueInput[]
    connect?: UserWhereUniqueInput | UserWhereUniqueInput[]
    update?: UserUpdateWithWhereUniqueWithoutOrganizationInput | UserUpdateWithWhereUniqueWithoutOrganizationInput[]
    updateMany?: UserUpdateManyWithWhereWithoutOrganizationInput | UserUpdateManyWithWhereWithoutOrganizationInput[]
    deleteMany?: UserScalarWhereInput | UserScalarWhereInput[]
  }

  export type OrganizationManagerUpdateManyWithoutOrganizationNestedInput = {
    create?: XOR<OrganizationManagerCreateWithoutOrganizationInput, OrganizationManagerUncheckedCreateWithoutOrganizationInput> | OrganizationManagerCreateWithoutOrganizationInput[] | OrganizationManagerUncheckedCreateWithoutOrganizationInput[]
    connectOrCreate?: OrganizationManagerCreateOrConnectWithoutOrganizationInput | OrganizationManagerCreateOrConnectWithoutOrganizationInput[]
    upsert?: OrganizationManagerUpsertWithWhereUniqueWithoutOrganizationInput | OrganizationManagerUpsertWithWhereUniqueWithoutOrganizationInput[]
    createMany?: OrganizationManagerCreateManyOrganizationInputEnvelope
    set?: OrganizationManagerWhereUniqueInput | OrganizationManagerWhereUniqueInput[]
    disconnect?: OrganizationManagerWhereUniqueInput | OrganizationManagerWhereUniqueInput[]
    delete?: OrganizationManagerWhereUniqueInput | OrganizationManagerWhereUniqueInput[]
    connect?: OrganizationManagerWhereUniqueInput | OrganizationManagerWhereUniqueInput[]
    update?: OrganizationManagerUpdateWithWhereUniqueWithoutOrganizationInput | OrganizationManagerUpdateWithWhereUniqueWithoutOrganizationInput[]
    updateMany?: OrganizationManagerUpdateManyWithWhereWithoutOrganizationInput | OrganizationManagerUpdateManyWithWhereWithoutOrganizationInput[]
    deleteMany?: OrganizationManagerScalarWhereInput | OrganizationManagerScalarWhereInput[]
  }

  export type EmployeeUpdateManyWithoutOrganizationNestedInput = {
    create?: XOR<EmployeeCreateWithoutOrganizationInput, EmployeeUncheckedCreateWithoutOrganizationInput> | EmployeeCreateWithoutOrganizationInput[] | EmployeeUncheckedCreateWithoutOrganizationInput[]
    connectOrCreate?: EmployeeCreateOrConnectWithoutOrganizationInput | EmployeeCreateOrConnectWithoutOrganizationInput[]
    upsert?: EmployeeUpsertWithWhereUniqueWithoutOrganizationInput | EmployeeUpsertWithWhereUniqueWithoutOrganizationInput[]
    createMany?: EmployeeCreateManyOrganizationInputEnvelope
    set?: EmployeeWhereUniqueInput | EmployeeWhereUniqueInput[]
    disconnect?: EmployeeWhereUniqueInput | EmployeeWhereUniqueInput[]
    delete?: EmployeeWhereUniqueInput | EmployeeWhereUniqueInput[]
    connect?: EmployeeWhereUniqueInput | EmployeeWhereUniqueInput[]
    update?: EmployeeUpdateWithWhereUniqueWithoutOrganizationInput | EmployeeUpdateWithWhereUniqueWithoutOrganizationInput[]
    updateMany?: EmployeeUpdateManyWithWhereWithoutOrganizationInput | EmployeeUpdateManyWithWhereWithoutOrganizationInput[]
    deleteMany?: EmployeeScalarWhereInput | EmployeeScalarWhereInput[]
  }

  export type ProfileDataUpdateManyWithoutOrganizationNestedInput = {
    create?: XOR<ProfileDataCreateWithoutOrganizationInput, ProfileDataUncheckedCreateWithoutOrganizationInput> | ProfileDataCreateWithoutOrganizationInput[] | ProfileDataUncheckedCreateWithoutOrganizationInput[]
    connectOrCreate?: ProfileDataCreateOrConnectWithoutOrganizationInput | ProfileDataCreateOrConnectWithoutOrganizationInput[]
    upsert?: ProfileDataUpsertWithWhereUniqueWithoutOrganizationInput | ProfileDataUpsertWithWhereUniqueWithoutOrganizationInput[]
    createMany?: ProfileDataCreateManyOrganizationInputEnvelope
    set?: ProfileDataWhereUniqueInput | ProfileDataWhereUniqueInput[]
    disconnect?: ProfileDataWhereUniqueInput | ProfileDataWhereUniqueInput[]
    delete?: ProfileDataWhereUniqueInput | ProfileDataWhereUniqueInput[]
    connect?: ProfileDataWhereUniqueInput | ProfileDataWhereUniqueInput[]
    update?: ProfileDataUpdateWithWhereUniqueWithoutOrganizationInput | ProfileDataUpdateWithWhereUniqueWithoutOrganizationInput[]
    updateMany?: ProfileDataUpdateManyWithWhereWithoutOrganizationInput | ProfileDataUpdateManyWithWhereWithoutOrganizationInput[]
    deleteMany?: ProfileDataScalarWhereInput | ProfileDataScalarWhereInput[]
  }

  export type OrganizationBrandUpdateOneWithoutOrganizationNestedInput = {
    create?: XOR<OrganizationBrandCreateWithoutOrganizationInput, OrganizationBrandUncheckedCreateWithoutOrganizationInput>
    connectOrCreate?: OrganizationBrandCreateOrConnectWithoutOrganizationInput
    upsert?: OrganizationBrandUpsertWithoutOrganizationInput
    disconnect?: OrganizationBrandWhereInput | boolean
    delete?: OrganizationBrandWhereInput | boolean
    connect?: OrganizationBrandWhereUniqueInput
    update?: XOR<XOR<OrganizationBrandUpdateToOneWithWhereWithoutOrganizationInput, OrganizationBrandUpdateWithoutOrganizationInput>, OrganizationBrandUncheckedUpdateWithoutOrganizationInput>
  }

  export type ClientNameUpdateManyWithoutOrganizationNestedInput = {
    create?: XOR<ClientNameCreateWithoutOrganizationInput, ClientNameUncheckedCreateWithoutOrganizationInput> | ClientNameCreateWithoutOrganizationInput[] | ClientNameUncheckedCreateWithoutOrganizationInput[]
    connectOrCreate?: ClientNameCreateOrConnectWithoutOrganizationInput | ClientNameCreateOrConnectWithoutOrganizationInput[]
    upsert?: ClientNameUpsertWithWhereUniqueWithoutOrganizationInput | ClientNameUpsertWithWhereUniqueWithoutOrganizationInput[]
    createMany?: ClientNameCreateManyOrganizationInputEnvelope
    set?: ClientNameWhereUniqueInput | ClientNameWhereUniqueInput[]
    disconnect?: ClientNameWhereUniqueInput | ClientNameWhereUniqueInput[]
    delete?: ClientNameWhereUniqueInput | ClientNameWhereUniqueInput[]
    connect?: ClientNameWhereUniqueInput | ClientNameWhereUniqueInput[]
    update?: ClientNameUpdateWithWhereUniqueWithoutOrganizationInput | ClientNameUpdateWithWhereUniqueWithoutOrganizationInput[]
    updateMany?: ClientNameUpdateManyWithWhereWithoutOrganizationInput | ClientNameUpdateManyWithWhereWithoutOrganizationInput[]
    deleteMany?: ClientNameScalarWhereInput | ClientNameScalarWhereInput[]
  }

  export type UserUncheckedUpdateManyWithoutOrganizationNestedInput = {
    create?: XOR<UserCreateWithoutOrganizationInput, UserUncheckedCreateWithoutOrganizationInput> | UserCreateWithoutOrganizationInput[] | UserUncheckedCreateWithoutOrganizationInput[]
    connectOrCreate?: UserCreateOrConnectWithoutOrganizationInput | UserCreateOrConnectWithoutOrganizationInput[]
    upsert?: UserUpsertWithWhereUniqueWithoutOrganizationInput | UserUpsertWithWhereUniqueWithoutOrganizationInput[]
    createMany?: UserCreateManyOrganizationInputEnvelope
    set?: UserWhereUniqueInput | UserWhereUniqueInput[]
    disconnect?: UserWhereUniqueInput | UserWhereUniqueInput[]
    delete?: UserWhereUniqueInput | UserWhereUniqueInput[]
    connect?: UserWhereUniqueInput | UserWhereUniqueInput[]
    update?: UserUpdateWithWhereUniqueWithoutOrganizationInput | UserUpdateWithWhereUniqueWithoutOrganizationInput[]
    updateMany?: UserUpdateManyWithWhereWithoutOrganizationInput | UserUpdateManyWithWhereWithoutOrganizationInput[]
    deleteMany?: UserScalarWhereInput | UserScalarWhereInput[]
  }

  export type OrganizationManagerUncheckedUpdateManyWithoutOrganizationNestedInput = {
    create?: XOR<OrganizationManagerCreateWithoutOrganizationInput, OrganizationManagerUncheckedCreateWithoutOrganizationInput> | OrganizationManagerCreateWithoutOrganizationInput[] | OrganizationManagerUncheckedCreateWithoutOrganizationInput[]
    connectOrCreate?: OrganizationManagerCreateOrConnectWithoutOrganizationInput | OrganizationManagerCreateOrConnectWithoutOrganizationInput[]
    upsert?: OrganizationManagerUpsertWithWhereUniqueWithoutOrganizationInput | OrganizationManagerUpsertWithWhereUniqueWithoutOrganizationInput[]
    createMany?: OrganizationManagerCreateManyOrganizationInputEnvelope
    set?: OrganizationManagerWhereUniqueInput | OrganizationManagerWhereUniqueInput[]
    disconnect?: OrganizationManagerWhereUniqueInput | OrganizationManagerWhereUniqueInput[]
    delete?: OrganizationManagerWhereUniqueInput | OrganizationManagerWhereUniqueInput[]
    connect?: OrganizationManagerWhereUniqueInput | OrganizationManagerWhereUniqueInput[]
    update?: OrganizationManagerUpdateWithWhereUniqueWithoutOrganizationInput | OrganizationManagerUpdateWithWhereUniqueWithoutOrganizationInput[]
    updateMany?: OrganizationManagerUpdateManyWithWhereWithoutOrganizationInput | OrganizationManagerUpdateManyWithWhereWithoutOrganizationInput[]
    deleteMany?: OrganizationManagerScalarWhereInput | OrganizationManagerScalarWhereInput[]
  }

  export type EmployeeUncheckedUpdateManyWithoutOrganizationNestedInput = {
    create?: XOR<EmployeeCreateWithoutOrganizationInput, EmployeeUncheckedCreateWithoutOrganizationInput> | EmployeeCreateWithoutOrganizationInput[] | EmployeeUncheckedCreateWithoutOrganizationInput[]
    connectOrCreate?: EmployeeCreateOrConnectWithoutOrganizationInput | EmployeeCreateOrConnectWithoutOrganizationInput[]
    upsert?: EmployeeUpsertWithWhereUniqueWithoutOrganizationInput | EmployeeUpsertWithWhereUniqueWithoutOrganizationInput[]
    createMany?: EmployeeCreateManyOrganizationInputEnvelope
    set?: EmployeeWhereUniqueInput | EmployeeWhereUniqueInput[]
    disconnect?: EmployeeWhereUniqueInput | EmployeeWhereUniqueInput[]
    delete?: EmployeeWhereUniqueInput | EmployeeWhereUniqueInput[]
    connect?: EmployeeWhereUniqueInput | EmployeeWhereUniqueInput[]
    update?: EmployeeUpdateWithWhereUniqueWithoutOrganizationInput | EmployeeUpdateWithWhereUniqueWithoutOrganizationInput[]
    updateMany?: EmployeeUpdateManyWithWhereWithoutOrganizationInput | EmployeeUpdateManyWithWhereWithoutOrganizationInput[]
    deleteMany?: EmployeeScalarWhereInput | EmployeeScalarWhereInput[]
  }

  export type ProfileDataUncheckedUpdateManyWithoutOrganizationNestedInput = {
    create?: XOR<ProfileDataCreateWithoutOrganizationInput, ProfileDataUncheckedCreateWithoutOrganizationInput> | ProfileDataCreateWithoutOrganizationInput[] | ProfileDataUncheckedCreateWithoutOrganizationInput[]
    connectOrCreate?: ProfileDataCreateOrConnectWithoutOrganizationInput | ProfileDataCreateOrConnectWithoutOrganizationInput[]
    upsert?: ProfileDataUpsertWithWhereUniqueWithoutOrganizationInput | ProfileDataUpsertWithWhereUniqueWithoutOrganizationInput[]
    createMany?: ProfileDataCreateManyOrganizationInputEnvelope
    set?: ProfileDataWhereUniqueInput | ProfileDataWhereUniqueInput[]
    disconnect?: ProfileDataWhereUniqueInput | ProfileDataWhereUniqueInput[]
    delete?: ProfileDataWhereUniqueInput | ProfileDataWhereUniqueInput[]
    connect?: ProfileDataWhereUniqueInput | ProfileDataWhereUniqueInput[]
    update?: ProfileDataUpdateWithWhereUniqueWithoutOrganizationInput | ProfileDataUpdateWithWhereUniqueWithoutOrganizationInput[]
    updateMany?: ProfileDataUpdateManyWithWhereWithoutOrganizationInput | ProfileDataUpdateManyWithWhereWithoutOrganizationInput[]
    deleteMany?: ProfileDataScalarWhereInput | ProfileDataScalarWhereInput[]
  }

  export type OrganizationBrandUncheckedUpdateOneWithoutOrganizationNestedInput = {
    create?: XOR<OrganizationBrandCreateWithoutOrganizationInput, OrganizationBrandUncheckedCreateWithoutOrganizationInput>
    connectOrCreate?: OrganizationBrandCreateOrConnectWithoutOrganizationInput
    upsert?: OrganizationBrandUpsertWithoutOrganizationInput
    disconnect?: OrganizationBrandWhereInput | boolean
    delete?: OrganizationBrandWhereInput | boolean
    connect?: OrganizationBrandWhereUniqueInput
    update?: XOR<XOR<OrganizationBrandUpdateToOneWithWhereWithoutOrganizationInput, OrganizationBrandUpdateWithoutOrganizationInput>, OrganizationBrandUncheckedUpdateWithoutOrganizationInput>
  }

  export type ClientNameUncheckedUpdateManyWithoutOrganizationNestedInput = {
    create?: XOR<ClientNameCreateWithoutOrganizationInput, ClientNameUncheckedCreateWithoutOrganizationInput> | ClientNameCreateWithoutOrganizationInput[] | ClientNameUncheckedCreateWithoutOrganizationInput[]
    connectOrCreate?: ClientNameCreateOrConnectWithoutOrganizationInput | ClientNameCreateOrConnectWithoutOrganizationInput[]
    upsert?: ClientNameUpsertWithWhereUniqueWithoutOrganizationInput | ClientNameUpsertWithWhereUniqueWithoutOrganizationInput[]
    createMany?: ClientNameCreateManyOrganizationInputEnvelope
    set?: ClientNameWhereUniqueInput | ClientNameWhereUniqueInput[]
    disconnect?: ClientNameWhereUniqueInput | ClientNameWhereUniqueInput[]
    delete?: ClientNameWhereUniqueInput | ClientNameWhereUniqueInput[]
    connect?: ClientNameWhereUniqueInput | ClientNameWhereUniqueInput[]
    update?: ClientNameUpdateWithWhereUniqueWithoutOrganizationInput | ClientNameUpdateWithWhereUniqueWithoutOrganizationInput[]
    updateMany?: ClientNameUpdateManyWithWhereWithoutOrganizationInput | ClientNameUpdateManyWithWhereWithoutOrganizationInput[]
    deleteMany?: ClientNameScalarWhereInput | ClientNameScalarWhereInput[]
  }

  export type OrganizationCreateNestedOneWithoutBrandInput = {
    create?: XOR<OrganizationCreateWithoutBrandInput, OrganizationUncheckedCreateWithoutBrandInput>
    connectOrCreate?: OrganizationCreateOrConnectWithoutBrandInput
    connect?: OrganizationWhereUniqueInput
  }

  export type OrganizationUpdateOneRequiredWithoutBrandNestedInput = {
    create?: XOR<OrganizationCreateWithoutBrandInput, OrganizationUncheckedCreateWithoutBrandInput>
    connectOrCreate?: OrganizationCreateOrConnectWithoutBrandInput
    upsert?: OrganizationUpsertWithoutBrandInput
    connect?: OrganizationWhereUniqueInput
    update?: XOR<XOR<OrganizationUpdateToOneWithWhereWithoutBrandInput, OrganizationUpdateWithoutBrandInput>, OrganizationUncheckedUpdateWithoutBrandInput>
  }

  export type OrganizationCreateNestedOneWithoutClientNamesInput = {
    create?: XOR<OrganizationCreateWithoutClientNamesInput, OrganizationUncheckedCreateWithoutClientNamesInput>
    connectOrCreate?: OrganizationCreateOrConnectWithoutClientNamesInput
    connect?: OrganizationWhereUniqueInput
  }

  export type OrganizationUpdateOneRequiredWithoutClientNamesNestedInput = {
    create?: XOR<OrganizationCreateWithoutClientNamesInput, OrganizationUncheckedCreateWithoutClientNamesInput>
    connectOrCreate?: OrganizationCreateOrConnectWithoutClientNamesInput
    upsert?: OrganizationUpsertWithoutClientNamesInput
    connect?: OrganizationWhereUniqueInput
    update?: XOR<XOR<OrganizationUpdateToOneWithWhereWithoutClientNamesInput, OrganizationUpdateWithoutClientNamesInput>, OrganizationUncheckedUpdateWithoutClientNamesInput>
  }

  export type OrganizationCreateNestedOneWithoutEmployeesInput = {
    create?: XOR<OrganizationCreateWithoutEmployeesInput, OrganizationUncheckedCreateWithoutEmployeesInput>
    connectOrCreate?: OrganizationCreateOrConnectWithoutEmployeesInput
    connect?: OrganizationWhereUniqueInput
  }

  export type UserCreateNestedOneWithoutEmployeeInput = {
    create?: XOR<UserCreateWithoutEmployeeInput, UserUncheckedCreateWithoutEmployeeInput>
    connectOrCreate?: UserCreateOrConnectWithoutEmployeeInput
    connect?: UserWhereUniqueInput
  }

  export type ProfileDataCreateNestedManyWithoutEmployeeInput = {
    create?: XOR<ProfileDataCreateWithoutEmployeeInput, ProfileDataUncheckedCreateWithoutEmployeeInput> | ProfileDataCreateWithoutEmployeeInput[] | ProfileDataUncheckedCreateWithoutEmployeeInput[]
    connectOrCreate?: ProfileDataCreateOrConnectWithoutEmployeeInput | ProfileDataCreateOrConnectWithoutEmployeeInput[]
    createMany?: ProfileDataCreateManyEmployeeInputEnvelope
    connect?: ProfileDataWhereUniqueInput | ProfileDataWhereUniqueInput[]
  }

  export type ProfileDataUncheckedCreateNestedManyWithoutEmployeeInput = {
    create?: XOR<ProfileDataCreateWithoutEmployeeInput, ProfileDataUncheckedCreateWithoutEmployeeInput> | ProfileDataCreateWithoutEmployeeInput[] | ProfileDataUncheckedCreateWithoutEmployeeInput[]
    connectOrCreate?: ProfileDataCreateOrConnectWithoutEmployeeInput | ProfileDataCreateOrConnectWithoutEmployeeInput[]
    createMany?: ProfileDataCreateManyEmployeeInputEnvelope
    connect?: ProfileDataWhereUniqueInput | ProfileDataWhereUniqueInput[]
  }

  export type OrganizationUpdateOneRequiredWithoutEmployeesNestedInput = {
    create?: XOR<OrganizationCreateWithoutEmployeesInput, OrganizationUncheckedCreateWithoutEmployeesInput>
    connectOrCreate?: OrganizationCreateOrConnectWithoutEmployeesInput
    upsert?: OrganizationUpsertWithoutEmployeesInput
    connect?: OrganizationWhereUniqueInput
    update?: XOR<XOR<OrganizationUpdateToOneWithWhereWithoutEmployeesInput, OrganizationUpdateWithoutEmployeesInput>, OrganizationUncheckedUpdateWithoutEmployeesInput>
  }

  export type UserUpdateOneWithoutEmployeeNestedInput = {
    create?: XOR<UserCreateWithoutEmployeeInput, UserUncheckedCreateWithoutEmployeeInput>
    connectOrCreate?: UserCreateOrConnectWithoutEmployeeInput
    upsert?: UserUpsertWithoutEmployeeInput
    disconnect?: UserWhereInput | boolean
    delete?: UserWhereInput | boolean
    connect?: UserWhereUniqueInput
    update?: XOR<XOR<UserUpdateToOneWithWhereWithoutEmployeeInput, UserUpdateWithoutEmployeeInput>, UserUncheckedUpdateWithoutEmployeeInput>
  }

  export type ProfileDataUpdateManyWithoutEmployeeNestedInput = {
    create?: XOR<ProfileDataCreateWithoutEmployeeInput, ProfileDataUncheckedCreateWithoutEmployeeInput> | ProfileDataCreateWithoutEmployeeInput[] | ProfileDataUncheckedCreateWithoutEmployeeInput[]
    connectOrCreate?: ProfileDataCreateOrConnectWithoutEmployeeInput | ProfileDataCreateOrConnectWithoutEmployeeInput[]
    upsert?: ProfileDataUpsertWithWhereUniqueWithoutEmployeeInput | ProfileDataUpsertWithWhereUniqueWithoutEmployeeInput[]
    createMany?: ProfileDataCreateManyEmployeeInputEnvelope
    set?: ProfileDataWhereUniqueInput | ProfileDataWhereUniqueInput[]
    disconnect?: ProfileDataWhereUniqueInput | ProfileDataWhereUniqueInput[]
    delete?: ProfileDataWhereUniqueInput | ProfileDataWhereUniqueInput[]
    connect?: ProfileDataWhereUniqueInput | ProfileDataWhereUniqueInput[]
    update?: ProfileDataUpdateWithWhereUniqueWithoutEmployeeInput | ProfileDataUpdateWithWhereUniqueWithoutEmployeeInput[]
    updateMany?: ProfileDataUpdateManyWithWhereWithoutEmployeeInput | ProfileDataUpdateManyWithWhereWithoutEmployeeInput[]
    deleteMany?: ProfileDataScalarWhereInput | ProfileDataScalarWhereInput[]
  }

  export type ProfileDataUncheckedUpdateManyWithoutEmployeeNestedInput = {
    create?: XOR<ProfileDataCreateWithoutEmployeeInput, ProfileDataUncheckedCreateWithoutEmployeeInput> | ProfileDataCreateWithoutEmployeeInput[] | ProfileDataUncheckedCreateWithoutEmployeeInput[]
    connectOrCreate?: ProfileDataCreateOrConnectWithoutEmployeeInput | ProfileDataCreateOrConnectWithoutEmployeeInput[]
    upsert?: ProfileDataUpsertWithWhereUniqueWithoutEmployeeInput | ProfileDataUpsertWithWhereUniqueWithoutEmployeeInput[]
    createMany?: ProfileDataCreateManyEmployeeInputEnvelope
    set?: ProfileDataWhereUniqueInput | ProfileDataWhereUniqueInput[]
    disconnect?: ProfileDataWhereUniqueInput | ProfileDataWhereUniqueInput[]
    delete?: ProfileDataWhereUniqueInput | ProfileDataWhereUniqueInput[]
    connect?: ProfileDataWhereUniqueInput | ProfileDataWhereUniqueInput[]
    update?: ProfileDataUpdateWithWhereUniqueWithoutEmployeeInput | ProfileDataUpdateWithWhereUniqueWithoutEmployeeInput[]
    updateMany?: ProfileDataUpdateManyWithWhereWithoutEmployeeInput | ProfileDataUpdateManyWithWhereWithoutEmployeeInput[]
    deleteMany?: ProfileDataScalarWhereInput | ProfileDataScalarWhereInput[]
  }

  export type UserCreateNestedOneWithoutManagerInput = {
    create?: XOR<UserCreateWithoutManagerInput, UserUncheckedCreateWithoutManagerInput>
    connectOrCreate?: UserCreateOrConnectWithoutManagerInput
    connect?: UserWhereUniqueInput
  }

  export type OrganizationCreateNestedOneWithoutManagersInput = {
    create?: XOR<OrganizationCreateWithoutManagersInput, OrganizationUncheckedCreateWithoutManagersInput>
    connectOrCreate?: OrganizationCreateOrConnectWithoutManagersInput
    connect?: OrganizationWhereUniqueInput
  }

  export type EnumManagerRoleFieldUpdateOperationsInput = {
    set?: $Enums.ManagerRole
  }

  export type UserUpdateOneRequiredWithoutManagerNestedInput = {
    create?: XOR<UserCreateWithoutManagerInput, UserUncheckedCreateWithoutManagerInput>
    connectOrCreate?: UserCreateOrConnectWithoutManagerInput
    upsert?: UserUpsertWithoutManagerInput
    connect?: UserWhereUniqueInput
    update?: XOR<XOR<UserUpdateToOneWithWhereWithoutManagerInput, UserUpdateWithoutManagerInput>, UserUncheckedUpdateWithoutManagerInput>
  }

  export type OrganizationUpdateOneRequiredWithoutManagersNestedInput = {
    create?: XOR<OrganizationCreateWithoutManagersInput, OrganizationUncheckedCreateWithoutManagersInput>
    connectOrCreate?: OrganizationCreateOrConnectWithoutManagersInput
    upsert?: OrganizationUpsertWithoutManagersInput
    connect?: OrganizationWhereUniqueInput
    update?: XOR<XOR<OrganizationUpdateToOneWithWhereWithoutManagersInput, OrganizationUpdateWithoutManagersInput>, OrganizationUncheckedUpdateWithoutManagersInput>
  }

  export type UserCreateNestedOneWithoutPreferencesInput = {
    create?: XOR<UserCreateWithoutPreferencesInput, UserUncheckedCreateWithoutPreferencesInput>
    connectOrCreate?: UserCreateOrConnectWithoutPreferencesInput
    connect?: UserWhereUniqueInput
  }

  export type NullableBoolFieldUpdateOperationsInput = {
    set?: boolean | null
  }

  export type UserUpdateOneRequiredWithoutPreferencesNestedInput = {
    create?: XOR<UserCreateWithoutPreferencesInput, UserUncheckedCreateWithoutPreferencesInput>
    connectOrCreate?: UserCreateOrConnectWithoutPreferencesInput
    upsert?: UserUpsertWithoutPreferencesInput
    connect?: UserWhereUniqueInput
    update?: XOR<XOR<UserUpdateToOneWithWhereWithoutPreferencesInput, UserUpdateWithoutPreferencesInput>, UserUncheckedUpdateWithoutPreferencesInput>
  }

  export type NullableIntFieldUpdateOperationsInput = {
    set?: number | null
    increment?: number
    decrement?: number
    multiply?: number
    divide?: number
  }

  export type IntFieldUpdateOperationsInput = {
    set?: number
    increment?: number
    decrement?: number
    multiply?: number
    divide?: number
  }

  export type UserCreateNestedOneWithoutProfileDataInput = {
    create?: XOR<UserCreateWithoutProfileDataInput, UserUncheckedCreateWithoutProfileDataInput>
    connectOrCreate?: UserCreateOrConnectWithoutProfileDataInput
    connect?: UserWhereUniqueInput
  }

  export type OrganizationCreateNestedOneWithoutProfileDataInput = {
    create?: XOR<OrganizationCreateWithoutProfileDataInput, OrganizationUncheckedCreateWithoutProfileDataInput>
    connectOrCreate?: OrganizationCreateOrConnectWithoutProfileDataInput
    connect?: OrganizationWhereUniqueInput
  }

  export type EmployeeCreateNestedOneWithoutProfileDataInput = {
    create?: XOR<EmployeeCreateWithoutProfileDataInput, EmployeeUncheckedCreateWithoutProfileDataInput>
    connectOrCreate?: EmployeeCreateOrConnectWithoutProfileDataInput
    connect?: EmployeeWhereUniqueInput
  }

  export type ResumeLinkCreateNestedManyWithoutProfileDataInput = {
    create?: XOR<ResumeLinkCreateWithoutProfileDataInput, ResumeLinkUncheckedCreateWithoutProfileDataInput> | ResumeLinkCreateWithoutProfileDataInput[] | ResumeLinkUncheckedCreateWithoutProfileDataInput[]
    connectOrCreate?: ResumeLinkCreateOrConnectWithoutProfileDataInput | ResumeLinkCreateOrConnectWithoutProfileDataInput[]
    createMany?: ResumeLinkCreateManyProfileDataInputEnvelope
    connect?: ResumeLinkWhereUniqueInput | ResumeLinkWhereUniqueInput[]
  }

  export type JobCreateNestedManyWithoutProfileInput = {
    create?: XOR<JobCreateWithoutProfileInput, JobUncheckedCreateWithoutProfileInput> | JobCreateWithoutProfileInput[] | JobUncheckedCreateWithoutProfileInput[]
    connectOrCreate?: JobCreateOrConnectWithoutProfileInput | JobCreateOrConnectWithoutProfileInput[]
    createMany?: JobCreateManyProfileInputEnvelope
    connect?: JobWhereUniqueInput | JobWhereUniqueInput[]
  }

  export type ResumeLinkUncheckedCreateNestedManyWithoutProfileDataInput = {
    create?: XOR<ResumeLinkCreateWithoutProfileDataInput, ResumeLinkUncheckedCreateWithoutProfileDataInput> | ResumeLinkCreateWithoutProfileDataInput[] | ResumeLinkUncheckedCreateWithoutProfileDataInput[]
    connectOrCreate?: ResumeLinkCreateOrConnectWithoutProfileDataInput | ResumeLinkCreateOrConnectWithoutProfileDataInput[]
    createMany?: ResumeLinkCreateManyProfileDataInputEnvelope
    connect?: ResumeLinkWhereUniqueInput | ResumeLinkWhereUniqueInput[]
  }

  export type JobUncheckedCreateNestedManyWithoutProfileInput = {
    create?: XOR<JobCreateWithoutProfileInput, JobUncheckedCreateWithoutProfileInput> | JobCreateWithoutProfileInput[] | JobUncheckedCreateWithoutProfileInput[]
    connectOrCreate?: JobCreateOrConnectWithoutProfileInput | JobCreateOrConnectWithoutProfileInput[]
    createMany?: JobCreateManyProfileInputEnvelope
    connect?: JobWhereUniqueInput | JobWhereUniqueInput[]
  }

  export type EnumProfileVisibilityFieldUpdateOperationsInput = {
    set?: $Enums.ProfileVisibility
  }

  export type UserUpdateOneRequiredWithoutProfileDataNestedInput = {
    create?: XOR<UserCreateWithoutProfileDataInput, UserUncheckedCreateWithoutProfileDataInput>
    connectOrCreate?: UserCreateOrConnectWithoutProfileDataInput
    upsert?: UserUpsertWithoutProfileDataInput
    connect?: UserWhereUniqueInput
    update?: XOR<XOR<UserUpdateToOneWithWhereWithoutProfileDataInput, UserUpdateWithoutProfileDataInput>, UserUncheckedUpdateWithoutProfileDataInput>
  }

  export type OrganizationUpdateOneWithoutProfileDataNestedInput = {
    create?: XOR<OrganizationCreateWithoutProfileDataInput, OrganizationUncheckedCreateWithoutProfileDataInput>
    connectOrCreate?: OrganizationCreateOrConnectWithoutProfileDataInput
    upsert?: OrganizationUpsertWithoutProfileDataInput
    disconnect?: OrganizationWhereInput | boolean
    delete?: OrganizationWhereInput | boolean
    connect?: OrganizationWhereUniqueInput
    update?: XOR<XOR<OrganizationUpdateToOneWithWhereWithoutProfileDataInput, OrganizationUpdateWithoutProfileDataInput>, OrganizationUncheckedUpdateWithoutProfileDataInput>
  }

  export type EmployeeUpdateOneWithoutProfileDataNestedInput = {
    create?: XOR<EmployeeCreateWithoutProfileDataInput, EmployeeUncheckedCreateWithoutProfileDataInput>
    connectOrCreate?: EmployeeCreateOrConnectWithoutProfileDataInput
    upsert?: EmployeeUpsertWithoutProfileDataInput
    disconnect?: EmployeeWhereInput | boolean
    delete?: EmployeeWhereInput | boolean
    connect?: EmployeeWhereUniqueInput
    update?: XOR<XOR<EmployeeUpdateToOneWithWhereWithoutProfileDataInput, EmployeeUpdateWithoutProfileDataInput>, EmployeeUncheckedUpdateWithoutProfileDataInput>
  }

  export type ResumeLinkUpdateManyWithoutProfileDataNestedInput = {
    create?: XOR<ResumeLinkCreateWithoutProfileDataInput, ResumeLinkUncheckedCreateWithoutProfileDataInput> | ResumeLinkCreateWithoutProfileDataInput[] | ResumeLinkUncheckedCreateWithoutProfileDataInput[]
    connectOrCreate?: ResumeLinkCreateOrConnectWithoutProfileDataInput | ResumeLinkCreateOrConnectWithoutProfileDataInput[]
    upsert?: ResumeLinkUpsertWithWhereUniqueWithoutProfileDataInput | ResumeLinkUpsertWithWhereUniqueWithoutProfileDataInput[]
    createMany?: ResumeLinkCreateManyProfileDataInputEnvelope
    set?: ResumeLinkWhereUniqueInput | ResumeLinkWhereUniqueInput[]
    disconnect?: ResumeLinkWhereUniqueInput | ResumeLinkWhereUniqueInput[]
    delete?: ResumeLinkWhereUniqueInput | ResumeLinkWhereUniqueInput[]
    connect?: ResumeLinkWhereUniqueInput | ResumeLinkWhereUniqueInput[]
    update?: ResumeLinkUpdateWithWhereUniqueWithoutProfileDataInput | ResumeLinkUpdateWithWhereUniqueWithoutProfileDataInput[]
    updateMany?: ResumeLinkUpdateManyWithWhereWithoutProfileDataInput | ResumeLinkUpdateManyWithWhereWithoutProfileDataInput[]
    deleteMany?: ResumeLinkScalarWhereInput | ResumeLinkScalarWhereInput[]
  }

  export type JobUpdateManyWithoutProfileNestedInput = {
    create?: XOR<JobCreateWithoutProfileInput, JobUncheckedCreateWithoutProfileInput> | JobCreateWithoutProfileInput[] | JobUncheckedCreateWithoutProfileInput[]
    connectOrCreate?: JobCreateOrConnectWithoutProfileInput | JobCreateOrConnectWithoutProfileInput[]
    upsert?: JobUpsertWithWhereUniqueWithoutProfileInput | JobUpsertWithWhereUniqueWithoutProfileInput[]
    createMany?: JobCreateManyProfileInputEnvelope
    set?: JobWhereUniqueInput | JobWhereUniqueInput[]
    disconnect?: JobWhereUniqueInput | JobWhereUniqueInput[]
    delete?: JobWhereUniqueInput | JobWhereUniqueInput[]
    connect?: JobWhereUniqueInput | JobWhereUniqueInput[]
    update?: JobUpdateWithWhereUniqueWithoutProfileInput | JobUpdateWithWhereUniqueWithoutProfileInput[]
    updateMany?: JobUpdateManyWithWhereWithoutProfileInput | JobUpdateManyWithWhereWithoutProfileInput[]
    deleteMany?: JobScalarWhereInput | JobScalarWhereInput[]
  }

  export type ResumeLinkUncheckedUpdateManyWithoutProfileDataNestedInput = {
    create?: XOR<ResumeLinkCreateWithoutProfileDataInput, ResumeLinkUncheckedCreateWithoutProfileDataInput> | ResumeLinkCreateWithoutProfileDataInput[] | ResumeLinkUncheckedCreateWithoutProfileDataInput[]
    connectOrCreate?: ResumeLinkCreateOrConnectWithoutProfileDataInput | ResumeLinkCreateOrConnectWithoutProfileDataInput[]
    upsert?: ResumeLinkUpsertWithWhereUniqueWithoutProfileDataInput | ResumeLinkUpsertWithWhereUniqueWithoutProfileDataInput[]
    createMany?: ResumeLinkCreateManyProfileDataInputEnvelope
    set?: ResumeLinkWhereUniqueInput | ResumeLinkWhereUniqueInput[]
    disconnect?: ResumeLinkWhereUniqueInput | ResumeLinkWhereUniqueInput[]
    delete?: ResumeLinkWhereUniqueInput | ResumeLinkWhereUniqueInput[]
    connect?: ResumeLinkWhereUniqueInput | ResumeLinkWhereUniqueInput[]
    update?: ResumeLinkUpdateWithWhereUniqueWithoutProfileDataInput | ResumeLinkUpdateWithWhereUniqueWithoutProfileDataInput[]
    updateMany?: ResumeLinkUpdateManyWithWhereWithoutProfileDataInput | ResumeLinkUpdateManyWithWhereWithoutProfileDataInput[]
    deleteMany?: ResumeLinkScalarWhereInput | ResumeLinkScalarWhereInput[]
  }

  export type JobUncheckedUpdateManyWithoutProfileNestedInput = {
    create?: XOR<JobCreateWithoutProfileInput, JobUncheckedCreateWithoutProfileInput> | JobCreateWithoutProfileInput[] | JobUncheckedCreateWithoutProfileInput[]
    connectOrCreate?: JobCreateOrConnectWithoutProfileInput | JobCreateOrConnectWithoutProfileInput[]
    upsert?: JobUpsertWithWhereUniqueWithoutProfileInput | JobUpsertWithWhereUniqueWithoutProfileInput[]
    createMany?: JobCreateManyProfileInputEnvelope
    set?: JobWhereUniqueInput | JobWhereUniqueInput[]
    disconnect?: JobWhereUniqueInput | JobWhereUniqueInput[]
    delete?: JobWhereUniqueInput | JobWhereUniqueInput[]
    connect?: JobWhereUniqueInput | JobWhereUniqueInput[]
    update?: JobUpdateWithWhereUniqueWithoutProfileInput | JobUpdateWithWhereUniqueWithoutProfileInput[]
    updateMany?: JobUpdateManyWithWhereWithoutProfileInput | JobUpdateManyWithWhereWithoutProfileInput[]
    deleteMany?: JobScalarWhereInput | JobScalarWhereInput[]
  }

  export type ResumeLinkCreatehiddenInput = {
    set: string[]
  }

  export type UserCreateNestedOneWithoutResumeLinksInput = {
    create?: XOR<UserCreateWithoutResumeLinksInput, UserUncheckedCreateWithoutResumeLinksInput>
    connectOrCreate?: UserCreateOrConnectWithoutResumeLinksInput
    connect?: UserWhereUniqueInput
  }

  export type ProfileDataCreateNestedOneWithoutLinksInput = {
    create?: XOR<ProfileDataCreateWithoutLinksInput, ProfileDataUncheckedCreateWithoutLinksInput>
    connectOrCreate?: ProfileDataCreateOrConnectWithoutLinksInput
    connect?: ProfileDataWhereUniqueInput
  }

  export type PageTicketCreateNestedManyWithoutLinkInput = {
    create?: XOR<PageTicketCreateWithoutLinkInput, PageTicketUncheckedCreateWithoutLinkInput> | PageTicketCreateWithoutLinkInput[] | PageTicketUncheckedCreateWithoutLinkInput[]
    connectOrCreate?: PageTicketCreateOrConnectWithoutLinkInput | PageTicketCreateOrConnectWithoutLinkInput[]
    createMany?: PageTicketCreateManyLinkInputEnvelope
    connect?: PageTicketWhereUniqueInput | PageTicketWhereUniqueInput[]
  }

  export type JobCreateNestedManyWithoutLinkInput = {
    create?: XOR<JobCreateWithoutLinkInput, JobUncheckedCreateWithoutLinkInput> | JobCreateWithoutLinkInput[] | JobUncheckedCreateWithoutLinkInput[]
    connectOrCreate?: JobCreateOrConnectWithoutLinkInput | JobCreateOrConnectWithoutLinkInput[]
    createMany?: JobCreateManyLinkInputEnvelope
    connect?: JobWhereUniqueInput | JobWhereUniqueInput[]
  }

  export type PageTicketUncheckedCreateNestedManyWithoutLinkInput = {
    create?: XOR<PageTicketCreateWithoutLinkInput, PageTicketUncheckedCreateWithoutLinkInput> | PageTicketCreateWithoutLinkInput[] | PageTicketUncheckedCreateWithoutLinkInput[]
    connectOrCreate?: PageTicketCreateOrConnectWithoutLinkInput | PageTicketCreateOrConnectWithoutLinkInput[]
    createMany?: PageTicketCreateManyLinkInputEnvelope
    connect?: PageTicketWhereUniqueInput | PageTicketWhereUniqueInput[]
  }

  export type JobUncheckedCreateNestedManyWithoutLinkInput = {
    create?: XOR<JobCreateWithoutLinkInput, JobUncheckedCreateWithoutLinkInput> | JobCreateWithoutLinkInput[] | JobUncheckedCreateWithoutLinkInput[]
    connectOrCreate?: JobCreateOrConnectWithoutLinkInput | JobCreateOrConnectWithoutLinkInput[]
    createMany?: JobCreateManyLinkInputEnvelope
    connect?: JobWhereUniqueInput | JobWhereUniqueInput[]
  }

  export type ResumeLinkUpdatehiddenInput = {
    set?: string[]
    push?: string | string[]
  }

  export type BoolFieldUpdateOperationsInput = {
    set?: boolean
  }

  export type EnumLinkAccessFieldUpdateOperationsInput = {
    set?: $Enums.LinkAccess
  }

  export type UserUpdateOneRequiredWithoutResumeLinksNestedInput = {
    create?: XOR<UserCreateWithoutResumeLinksInput, UserUncheckedCreateWithoutResumeLinksInput>
    connectOrCreate?: UserCreateOrConnectWithoutResumeLinksInput
    upsert?: UserUpsertWithoutResumeLinksInput
    connect?: UserWhereUniqueInput
    update?: XOR<XOR<UserUpdateToOneWithWhereWithoutResumeLinksInput, UserUpdateWithoutResumeLinksInput>, UserUncheckedUpdateWithoutResumeLinksInput>
  }

  export type ProfileDataUpdateOneRequiredWithoutLinksNestedInput = {
    create?: XOR<ProfileDataCreateWithoutLinksInput, ProfileDataUncheckedCreateWithoutLinksInput>
    connectOrCreate?: ProfileDataCreateOrConnectWithoutLinksInput
    upsert?: ProfileDataUpsertWithoutLinksInput
    connect?: ProfileDataWhereUniqueInput
    update?: XOR<XOR<ProfileDataUpdateToOneWithWhereWithoutLinksInput, ProfileDataUpdateWithoutLinksInput>, ProfileDataUncheckedUpdateWithoutLinksInput>
  }

  export type PageTicketUpdateManyWithoutLinkNestedInput = {
    create?: XOR<PageTicketCreateWithoutLinkInput, PageTicketUncheckedCreateWithoutLinkInput> | PageTicketCreateWithoutLinkInput[] | PageTicketUncheckedCreateWithoutLinkInput[]
    connectOrCreate?: PageTicketCreateOrConnectWithoutLinkInput | PageTicketCreateOrConnectWithoutLinkInput[]
    upsert?: PageTicketUpsertWithWhereUniqueWithoutLinkInput | PageTicketUpsertWithWhereUniqueWithoutLinkInput[]
    createMany?: PageTicketCreateManyLinkInputEnvelope
    set?: PageTicketWhereUniqueInput | PageTicketWhereUniqueInput[]
    disconnect?: PageTicketWhereUniqueInput | PageTicketWhereUniqueInput[]
    delete?: PageTicketWhereUniqueInput | PageTicketWhereUniqueInput[]
    connect?: PageTicketWhereUniqueInput | PageTicketWhereUniqueInput[]
    update?: PageTicketUpdateWithWhereUniqueWithoutLinkInput | PageTicketUpdateWithWhereUniqueWithoutLinkInput[]
    updateMany?: PageTicketUpdateManyWithWhereWithoutLinkInput | PageTicketUpdateManyWithWhereWithoutLinkInput[]
    deleteMany?: PageTicketScalarWhereInput | PageTicketScalarWhereInput[]
  }

  export type JobUpdateManyWithoutLinkNestedInput = {
    create?: XOR<JobCreateWithoutLinkInput, JobUncheckedCreateWithoutLinkInput> | JobCreateWithoutLinkInput[] | JobUncheckedCreateWithoutLinkInput[]
    connectOrCreate?: JobCreateOrConnectWithoutLinkInput | JobCreateOrConnectWithoutLinkInput[]
    upsert?: JobUpsertWithWhereUniqueWithoutLinkInput | JobUpsertWithWhereUniqueWithoutLinkInput[]
    createMany?: JobCreateManyLinkInputEnvelope
    set?: JobWhereUniqueInput | JobWhereUniqueInput[]
    disconnect?: JobWhereUniqueInput | JobWhereUniqueInput[]
    delete?: JobWhereUniqueInput | JobWhereUniqueInput[]
    connect?: JobWhereUniqueInput | JobWhereUniqueInput[]
    update?: JobUpdateWithWhereUniqueWithoutLinkInput | JobUpdateWithWhereUniqueWithoutLinkInput[]
    updateMany?: JobUpdateManyWithWhereWithoutLinkInput | JobUpdateManyWithWhereWithoutLinkInput[]
    deleteMany?: JobScalarWhereInput | JobScalarWhereInput[]
  }

  export type PageTicketUncheckedUpdateManyWithoutLinkNestedInput = {
    create?: XOR<PageTicketCreateWithoutLinkInput, PageTicketUncheckedCreateWithoutLinkInput> | PageTicketCreateWithoutLinkInput[] | PageTicketUncheckedCreateWithoutLinkInput[]
    connectOrCreate?: PageTicketCreateOrConnectWithoutLinkInput | PageTicketCreateOrConnectWithoutLinkInput[]
    upsert?: PageTicketUpsertWithWhereUniqueWithoutLinkInput | PageTicketUpsertWithWhereUniqueWithoutLinkInput[]
    createMany?: PageTicketCreateManyLinkInputEnvelope
    set?: PageTicketWhereUniqueInput | PageTicketWhereUniqueInput[]
    disconnect?: PageTicketWhereUniqueInput | PageTicketWhereUniqueInput[]
    delete?: PageTicketWhereUniqueInput | PageTicketWhereUniqueInput[]
    connect?: PageTicketWhereUniqueInput | PageTicketWhereUniqueInput[]
    update?: PageTicketUpdateWithWhereUniqueWithoutLinkInput | PageTicketUpdateWithWhereUniqueWithoutLinkInput[]
    updateMany?: PageTicketUpdateManyWithWhereWithoutLinkInput | PageTicketUpdateManyWithWhereWithoutLinkInput[]
    deleteMany?: PageTicketScalarWhereInput | PageTicketScalarWhereInput[]
  }

  export type JobUncheckedUpdateManyWithoutLinkNestedInput = {
    create?: XOR<JobCreateWithoutLinkInput, JobUncheckedCreateWithoutLinkInput> | JobCreateWithoutLinkInput[] | JobUncheckedCreateWithoutLinkInput[]
    connectOrCreate?: JobCreateOrConnectWithoutLinkInput | JobCreateOrConnectWithoutLinkInput[]
    upsert?: JobUpsertWithWhereUniqueWithoutLinkInput | JobUpsertWithWhereUniqueWithoutLinkInput[]
    createMany?: JobCreateManyLinkInputEnvelope
    set?: JobWhereUniqueInput | JobWhereUniqueInput[]
    disconnect?: JobWhereUniqueInput | JobWhereUniqueInput[]
    delete?: JobWhereUniqueInput | JobWhereUniqueInput[]
    connect?: JobWhereUniqueInput | JobWhereUniqueInput[]
    update?: JobUpdateWithWhereUniqueWithoutLinkInput | JobUpdateWithWhereUniqueWithoutLinkInput[]
    updateMany?: JobUpdateManyWithWhereWithoutLinkInput | JobUpdateManyWithWhereWithoutLinkInput[]
    deleteMany?: JobScalarWhereInput | JobScalarWhereInput[]
  }

  export type ResumeLinkCreateNestedOneWithoutTicketsInput = {
    create?: XOR<ResumeLinkCreateWithoutTicketsInput, ResumeLinkUncheckedCreateWithoutTicketsInput>
    connectOrCreate?: ResumeLinkCreateOrConnectWithoutTicketsInput
    connect?: ResumeLinkWhereUniqueInput
  }

  export type ResumeLinkUpdateOneRequiredWithoutTicketsNestedInput = {
    create?: XOR<ResumeLinkCreateWithoutTicketsInput, ResumeLinkUncheckedCreateWithoutTicketsInput>
    connectOrCreate?: ResumeLinkCreateOrConnectWithoutTicketsInput
    upsert?: ResumeLinkUpsertWithoutTicketsInput
    connect?: ResumeLinkWhereUniqueInput
    update?: XOR<XOR<ResumeLinkUpdateToOneWithWhereWithoutTicketsInput, ResumeLinkUpdateWithoutTicketsInput>, ResumeLinkUncheckedUpdateWithoutTicketsInput>
  }

  export type UserCreateNestedOneWithoutJobsInput = {
    create?: XOR<UserCreateWithoutJobsInput, UserUncheckedCreateWithoutJobsInput>
    connectOrCreate?: UserCreateOrConnectWithoutJobsInput
    connect?: UserWhereUniqueInput
  }

  export type ResumeLinkCreateNestedOneWithoutJobsInput = {
    create?: XOR<ResumeLinkCreateWithoutJobsInput, ResumeLinkUncheckedCreateWithoutJobsInput>
    connectOrCreate?: ResumeLinkCreateOrConnectWithoutJobsInput
    connect?: ResumeLinkWhereUniqueInput
  }

  export type ProfileDataCreateNestedOneWithoutJobsInput = {
    create?: XOR<ProfileDataCreateWithoutJobsInput, ProfileDataUncheckedCreateWithoutJobsInput>
    connectOrCreate?: ProfileDataCreateOrConnectWithoutJobsInput
    connect?: ProfileDataWhereUniqueInput
  }

  export type EnumJobTypeFieldUpdateOperationsInput = {
    set?: $Enums.JobType
  }

  export type EnumJobStatusFieldUpdateOperationsInput = {
    set?: $Enums.JobStatus
  }

  export type NullableBytesFieldUpdateOperationsInput = {
    set?: Bytes | null
  }

  export type UserUpdateOneRequiredWithoutJobsNestedInput = {
    create?: XOR<UserCreateWithoutJobsInput, UserUncheckedCreateWithoutJobsInput>
    connectOrCreate?: UserCreateOrConnectWithoutJobsInput
    upsert?: UserUpsertWithoutJobsInput
    connect?: UserWhereUniqueInput
    update?: XOR<XOR<UserUpdateToOneWithWhereWithoutJobsInput, UserUpdateWithoutJobsInput>, UserUncheckedUpdateWithoutJobsInput>
  }

  export type ResumeLinkUpdateOneWithoutJobsNestedInput = {
    create?: XOR<ResumeLinkCreateWithoutJobsInput, ResumeLinkUncheckedCreateWithoutJobsInput>
    connectOrCreate?: ResumeLinkCreateOrConnectWithoutJobsInput
    upsert?: ResumeLinkUpsertWithoutJobsInput
    disconnect?: ResumeLinkWhereInput | boolean
    delete?: ResumeLinkWhereInput | boolean
    connect?: ResumeLinkWhereUniqueInput
    update?: XOR<XOR<ResumeLinkUpdateToOneWithWhereWithoutJobsInput, ResumeLinkUpdateWithoutJobsInput>, ResumeLinkUncheckedUpdateWithoutJobsInput>
  }

  export type ProfileDataUpdateOneWithoutJobsNestedInput = {
    create?: XOR<ProfileDataCreateWithoutJobsInput, ProfileDataUncheckedCreateWithoutJobsInput>
    connectOrCreate?: ProfileDataCreateOrConnectWithoutJobsInput
    upsert?: ProfileDataUpsertWithoutJobsInput
    disconnect?: ProfileDataWhereInput | boolean
    delete?: ProfileDataWhereInput | boolean
    connect?: ProfileDataWhereUniqueInput
    update?: XOR<XOR<ProfileDataUpdateToOneWithWhereWithoutJobsInput, ProfileDataUpdateWithoutJobsInput>, ProfileDataUncheckedUpdateWithoutJobsInput>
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

  export type NestedEnumManagerRoleFilter<$PrismaModel = never> = {
    equals?: $Enums.ManagerRole | EnumManagerRoleFieldRefInput<$PrismaModel>
    in?: $Enums.ManagerRole[] | ListEnumManagerRoleFieldRefInput<$PrismaModel>
    notIn?: $Enums.ManagerRole[] | ListEnumManagerRoleFieldRefInput<$PrismaModel>
    not?: NestedEnumManagerRoleFilter<$PrismaModel> | $Enums.ManagerRole
  }

  export type NestedEnumManagerRoleWithAggregatesFilter<$PrismaModel = never> = {
    equals?: $Enums.ManagerRole | EnumManagerRoleFieldRefInput<$PrismaModel>
    in?: $Enums.ManagerRole[] | ListEnumManagerRoleFieldRefInput<$PrismaModel>
    notIn?: $Enums.ManagerRole[] | ListEnumManagerRoleFieldRefInput<$PrismaModel>
    not?: NestedEnumManagerRoleWithAggregatesFilter<$PrismaModel> | $Enums.ManagerRole
    _count?: NestedIntFilter<$PrismaModel>
    _min?: NestedEnumManagerRoleFilter<$PrismaModel>
    _max?: NestedEnumManagerRoleFilter<$PrismaModel>
  }

  export type NestedBoolNullableFilter<$PrismaModel = never> = {
    equals?: boolean | BooleanFieldRefInput<$PrismaModel> | null
    not?: NestedBoolNullableFilter<$PrismaModel> | boolean | null
  }
  export type NestedJsonNullableFilter<$PrismaModel = never> =
    | PatchUndefined<
        Either<Required<NestedJsonNullableFilterBase<$PrismaModel>>, Exclude<keyof Required<NestedJsonNullableFilterBase<$PrismaModel>>, 'path'>>,
        Required<NestedJsonNullableFilterBase<$PrismaModel>>
      >
    | OptionalFlat<Omit<Required<NestedJsonNullableFilterBase<$PrismaModel>>, 'path'>>

  export type NestedJsonNullableFilterBase<$PrismaModel = never> = {
    equals?: InputJsonValue | JsonFieldRefInput<$PrismaModel> | JsonNullValueFilter
    path?: string[]
    mode?: QueryMode | EnumQueryModeFieldRefInput<$PrismaModel>
    string_contains?: string | StringFieldRefInput<$PrismaModel>
    string_starts_with?: string | StringFieldRefInput<$PrismaModel>
    string_ends_with?: string | StringFieldRefInput<$PrismaModel>
    array_starts_with?: InputJsonValue | JsonFieldRefInput<$PrismaModel> | null
    array_ends_with?: InputJsonValue | JsonFieldRefInput<$PrismaModel> | null
    array_contains?: InputJsonValue | JsonFieldRefInput<$PrismaModel> | null
    lt?: InputJsonValue | JsonFieldRefInput<$PrismaModel>
    lte?: InputJsonValue | JsonFieldRefInput<$PrismaModel>
    gt?: InputJsonValue | JsonFieldRefInput<$PrismaModel>
    gte?: InputJsonValue | JsonFieldRefInput<$PrismaModel>
    not?: InputJsonValue | JsonFieldRefInput<$PrismaModel> | JsonNullValueFilter
  }

  export type NestedBoolNullableWithAggregatesFilter<$PrismaModel = never> = {
    equals?: boolean | BooleanFieldRefInput<$PrismaModel> | null
    not?: NestedBoolNullableWithAggregatesFilter<$PrismaModel> | boolean | null
    _count?: NestedIntNullableFilter<$PrismaModel>
    _min?: NestedBoolNullableFilter<$PrismaModel>
    _max?: NestedBoolNullableFilter<$PrismaModel>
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
  export type NestedJsonFilter<$PrismaModel = never> =
    | PatchUndefined<
        Either<Required<NestedJsonFilterBase<$PrismaModel>>, Exclude<keyof Required<NestedJsonFilterBase<$PrismaModel>>, 'path'>>,
        Required<NestedJsonFilterBase<$PrismaModel>>
      >
    | OptionalFlat<Omit<Required<NestedJsonFilterBase<$PrismaModel>>, 'path'>>

  export type NestedJsonFilterBase<$PrismaModel = never> = {
    equals?: InputJsonValue | JsonFieldRefInput<$PrismaModel> | JsonNullValueFilter
    path?: string[]
    mode?: QueryMode | EnumQueryModeFieldRefInput<$PrismaModel>
    string_contains?: string | StringFieldRefInput<$PrismaModel>
    string_starts_with?: string | StringFieldRefInput<$PrismaModel>
    string_ends_with?: string | StringFieldRefInput<$PrismaModel>
    array_starts_with?: InputJsonValue | JsonFieldRefInput<$PrismaModel> | null
    array_ends_with?: InputJsonValue | JsonFieldRefInput<$PrismaModel> | null
    array_contains?: InputJsonValue | JsonFieldRefInput<$PrismaModel> | null
    lt?: InputJsonValue | JsonFieldRefInput<$PrismaModel>
    lte?: InputJsonValue | JsonFieldRefInput<$PrismaModel>
    gt?: InputJsonValue | JsonFieldRefInput<$PrismaModel>
    gte?: InputJsonValue | JsonFieldRefInput<$PrismaModel>
    not?: InputJsonValue | JsonFieldRefInput<$PrismaModel> | JsonNullValueFilter
  }

  export type NestedEnumProfileVisibilityFilter<$PrismaModel = never> = {
    equals?: $Enums.ProfileVisibility | EnumProfileVisibilityFieldRefInput<$PrismaModel>
    in?: $Enums.ProfileVisibility[] | ListEnumProfileVisibilityFieldRefInput<$PrismaModel>
    notIn?: $Enums.ProfileVisibility[] | ListEnumProfileVisibilityFieldRefInput<$PrismaModel>
    not?: NestedEnumProfileVisibilityFilter<$PrismaModel> | $Enums.ProfileVisibility
  }

  export type NestedEnumProfileVisibilityWithAggregatesFilter<$PrismaModel = never> = {
    equals?: $Enums.ProfileVisibility | EnumProfileVisibilityFieldRefInput<$PrismaModel>
    in?: $Enums.ProfileVisibility[] | ListEnumProfileVisibilityFieldRefInput<$PrismaModel>
    notIn?: $Enums.ProfileVisibility[] | ListEnumProfileVisibilityFieldRefInput<$PrismaModel>
    not?: NestedEnumProfileVisibilityWithAggregatesFilter<$PrismaModel> | $Enums.ProfileVisibility
    _count?: NestedIntFilter<$PrismaModel>
    _min?: NestedEnumProfileVisibilityFilter<$PrismaModel>
    _max?: NestedEnumProfileVisibilityFilter<$PrismaModel>
  }

  export type NestedBoolFilter<$PrismaModel = never> = {
    equals?: boolean | BooleanFieldRefInput<$PrismaModel>
    not?: NestedBoolFilter<$PrismaModel> | boolean
  }

  export type NestedEnumLinkAccessFilter<$PrismaModel = never> = {
    equals?: $Enums.LinkAccess | EnumLinkAccessFieldRefInput<$PrismaModel>
    in?: $Enums.LinkAccess[] | ListEnumLinkAccessFieldRefInput<$PrismaModel>
    notIn?: $Enums.LinkAccess[] | ListEnumLinkAccessFieldRefInput<$PrismaModel>
    not?: NestedEnumLinkAccessFilter<$PrismaModel> | $Enums.LinkAccess
  }

  export type NestedBoolWithAggregatesFilter<$PrismaModel = never> = {
    equals?: boolean | BooleanFieldRefInput<$PrismaModel>
    not?: NestedBoolWithAggregatesFilter<$PrismaModel> | boolean
    _count?: NestedIntFilter<$PrismaModel>
    _min?: NestedBoolFilter<$PrismaModel>
    _max?: NestedBoolFilter<$PrismaModel>
  }

  export type NestedEnumLinkAccessWithAggregatesFilter<$PrismaModel = never> = {
    equals?: $Enums.LinkAccess | EnumLinkAccessFieldRefInput<$PrismaModel>
    in?: $Enums.LinkAccess[] | ListEnumLinkAccessFieldRefInput<$PrismaModel>
    notIn?: $Enums.LinkAccess[] | ListEnumLinkAccessFieldRefInput<$PrismaModel>
    not?: NestedEnumLinkAccessWithAggregatesFilter<$PrismaModel> | $Enums.LinkAccess
    _count?: NestedIntFilter<$PrismaModel>
    _min?: NestedEnumLinkAccessFilter<$PrismaModel>
    _max?: NestedEnumLinkAccessFilter<$PrismaModel>
  }

  export type NestedEnumJobTypeFilter<$PrismaModel = never> = {
    equals?: $Enums.JobType | EnumJobTypeFieldRefInput<$PrismaModel>
    in?: $Enums.JobType[] | ListEnumJobTypeFieldRefInput<$PrismaModel>
    notIn?: $Enums.JobType[] | ListEnumJobTypeFieldRefInput<$PrismaModel>
    not?: NestedEnumJobTypeFilter<$PrismaModel> | $Enums.JobType
  }

  export type NestedEnumJobStatusFilter<$PrismaModel = never> = {
    equals?: $Enums.JobStatus | EnumJobStatusFieldRefInput<$PrismaModel>
    in?: $Enums.JobStatus[] | ListEnumJobStatusFieldRefInput<$PrismaModel>
    notIn?: $Enums.JobStatus[] | ListEnumJobStatusFieldRefInput<$PrismaModel>
    not?: NestedEnumJobStatusFilter<$PrismaModel> | $Enums.JobStatus
  }

  export type NestedBytesNullableFilter<$PrismaModel = never> = {
    equals?: Bytes | BytesFieldRefInput<$PrismaModel> | null
    in?: Bytes[] | ListBytesFieldRefInput<$PrismaModel> | null
    notIn?: Bytes[] | ListBytesFieldRefInput<$PrismaModel> | null
    not?: NestedBytesNullableFilter<$PrismaModel> | Bytes | null
  }

  export type NestedEnumJobTypeWithAggregatesFilter<$PrismaModel = never> = {
    equals?: $Enums.JobType | EnumJobTypeFieldRefInput<$PrismaModel>
    in?: $Enums.JobType[] | ListEnumJobTypeFieldRefInput<$PrismaModel>
    notIn?: $Enums.JobType[] | ListEnumJobTypeFieldRefInput<$PrismaModel>
    not?: NestedEnumJobTypeWithAggregatesFilter<$PrismaModel> | $Enums.JobType
    _count?: NestedIntFilter<$PrismaModel>
    _min?: NestedEnumJobTypeFilter<$PrismaModel>
    _max?: NestedEnumJobTypeFilter<$PrismaModel>
  }

  export type NestedEnumJobStatusWithAggregatesFilter<$PrismaModel = never> = {
    equals?: $Enums.JobStatus | EnumJobStatusFieldRefInput<$PrismaModel>
    in?: $Enums.JobStatus[] | ListEnumJobStatusFieldRefInput<$PrismaModel>
    notIn?: $Enums.JobStatus[] | ListEnumJobStatusFieldRefInput<$PrismaModel>
    not?: NestedEnumJobStatusWithAggregatesFilter<$PrismaModel> | $Enums.JobStatus
    _count?: NestedIntFilter<$PrismaModel>
    _min?: NestedEnumJobStatusFilter<$PrismaModel>
    _max?: NestedEnumJobStatusFilter<$PrismaModel>
  }

  export type NestedBytesNullableWithAggregatesFilter<$PrismaModel = never> = {
    equals?: Bytes | BytesFieldRefInput<$PrismaModel> | null
    in?: Bytes[] | ListBytesFieldRefInput<$PrismaModel> | null
    notIn?: Bytes[] | ListBytesFieldRefInput<$PrismaModel> | null
    not?: NestedBytesNullableWithAggregatesFilter<$PrismaModel> | Bytes | null
    _count?: NestedIntNullableFilter<$PrismaModel>
    _min?: NestedBytesNullableFilter<$PrismaModel>
    _max?: NestedBytesNullableFilter<$PrismaModel>
  }

  export type OrganizationCreateWithoutUsersInput = {
    id?: string
    name: string
    limitsId: string
    createdAt?: Date | string
    managers?: OrganizationManagerCreateNestedManyWithoutOrganizationInput
    employees?: EmployeeCreateNestedManyWithoutOrganizationInput
    profileData?: ProfileDataCreateNestedManyWithoutOrganizationInput
    brand?: OrganizationBrandCreateNestedOneWithoutOrganizationInput
    clientNames?: ClientNameCreateNestedManyWithoutOrganizationInput
  }

  export type OrganizationUncheckedCreateWithoutUsersInput = {
    id?: string
    name: string
    limitsId: string
    createdAt?: Date | string
    managers?: OrganizationManagerUncheckedCreateNestedManyWithoutOrganizationInput
    employees?: EmployeeUncheckedCreateNestedManyWithoutOrganizationInput
    profileData?: ProfileDataUncheckedCreateNestedManyWithoutOrganizationInput
    brand?: OrganizationBrandUncheckedCreateNestedOneWithoutOrganizationInput
    clientNames?: ClientNameUncheckedCreateNestedManyWithoutOrganizationInput
  }

  export type OrganizationCreateOrConnectWithoutUsersInput = {
    where: OrganizationWhereUniqueInput
    create: XOR<OrganizationCreateWithoutUsersInput, OrganizationUncheckedCreateWithoutUsersInput>
  }

  export type EmployeeCreateWithoutUserInput = {
    id?: string
    fullName: string
    email?: string | null
    createdAt?: Date | string
    organization: OrganizationCreateNestedOneWithoutEmployeesInput
    profileData?: ProfileDataCreateNestedManyWithoutEmployeeInput
  }

  export type EmployeeUncheckedCreateWithoutUserInput = {
    id?: string
    organizationId: string
    fullName: string
    email?: string | null
    createdAt?: Date | string
    profileData?: ProfileDataUncheckedCreateNestedManyWithoutEmployeeInput
  }

  export type EmployeeCreateOrConnectWithoutUserInput = {
    where: EmployeeWhereUniqueInput
    create: XOR<EmployeeCreateWithoutUserInput, EmployeeUncheckedCreateWithoutUserInput>
  }

  export type OrganizationManagerCreateWithoutUserInput = {
    role: $Enums.ManagerRole
    organization: OrganizationCreateNestedOneWithoutManagersInput
  }

  export type OrganizationManagerUncheckedCreateWithoutUserInput = {
    organizationId: string
    role: $Enums.ManagerRole
  }

  export type OrganizationManagerCreateOrConnectWithoutUserInput = {
    where: OrganizationManagerWhereUniqueInput
    create: XOR<OrganizationManagerCreateWithoutUserInput, OrganizationManagerUncheckedCreateWithoutUserInput>
  }

  export type ProfileDataCreateWithoutCreatedByInput = {
    id?: string
    title: string
    project?: string
    content: JsonNullValueInput | InputJsonValue
    visibility?: $Enums.ProfileVisibility
    createdAt?: Date | string
    updatedAt?: Date | string
    organization?: OrganizationCreateNestedOneWithoutProfileDataInput
    employee?: EmployeeCreateNestedOneWithoutProfileDataInput
    links?: ResumeLinkCreateNestedManyWithoutProfileDataInput
    jobs?: JobCreateNestedManyWithoutProfileInput
  }

  export type ProfileDataUncheckedCreateWithoutCreatedByInput = {
    id?: string
    title: string
    project?: string
    content: JsonNullValueInput | InputJsonValue
    organizationId?: string | null
    employeeId?: string | null
    visibility?: $Enums.ProfileVisibility
    createdAt?: Date | string
    updatedAt?: Date | string
    links?: ResumeLinkUncheckedCreateNestedManyWithoutProfileDataInput
    jobs?: JobUncheckedCreateNestedManyWithoutProfileInput
  }

  export type ProfileDataCreateOrConnectWithoutCreatedByInput = {
    where: ProfileDataWhereUniqueInput
    create: XOR<ProfileDataCreateWithoutCreatedByInput, ProfileDataUncheckedCreateWithoutCreatedByInput>
  }

  export type ProfileDataCreateManyCreatedByInputEnvelope = {
    data: ProfileDataCreateManyCreatedByInput | ProfileDataCreateManyCreatedByInput[]
    skipDuplicates?: boolean
  }

  export type JobCreateWithoutCreatedByInput = {
    id?: string
    type: $Enums.JobType
    status?: $Enums.JobStatus
    fileName: string
    file?: Bytes | null
    input?: NullableJsonNullValueInput | InputJsonValue
    result?: NullableJsonNullValueInput | InputJsonValue
    pdf?: Bytes | null
    problem?: string | null
    usePeriodStart: Date | string
    limitsId?: string | null
    attempts?: number
    lockedUntil?: Date | string | null
    keptUntil?: Date | string | null
    page?: string | null
    createdAt?: Date | string
    finishedAt?: Date | string | null
    usedAt?: Date | string | null
    link?: ResumeLinkCreateNestedOneWithoutJobsInput
    profile?: ProfileDataCreateNestedOneWithoutJobsInput
  }

  export type JobUncheckedCreateWithoutCreatedByInput = {
    id?: string
    type: $Enums.JobType
    status?: $Enums.JobStatus
    fileName: string
    file?: Bytes | null
    input?: NullableJsonNullValueInput | InputJsonValue
    result?: NullableJsonNullValueInput | InputJsonValue
    pdf?: Bytes | null
    problem?: string | null
    usePeriodStart: Date | string
    limitsId?: string | null
    attempts?: number
    lockedUntil?: Date | string | null
    keptUntil?: Date | string | null
    linkId?: string | null
    page?: string | null
    profileDataId?: string | null
    createdAt?: Date | string
    finishedAt?: Date | string | null
    usedAt?: Date | string | null
  }

  export type JobCreateOrConnectWithoutCreatedByInput = {
    where: JobWhereUniqueInput
    create: XOR<JobCreateWithoutCreatedByInput, JobUncheckedCreateWithoutCreatedByInput>
  }

  export type JobCreateManyCreatedByInputEnvelope = {
    data: JobCreateManyCreatedByInput | JobCreateManyCreatedByInput[]
    skipDuplicates?: boolean
  }

  export type UserPreferencesCreateWithoutUserInput = {
    profileList?: NullableJsonNullValueInput | InputJsonValue
    print?: NullableJsonNullValueInput | InputJsonValue
    language?: string | null
    warnAboutReaders?: boolean | null
    updatedAt?: Date | string
  }

  export type UserPreferencesUncheckedCreateWithoutUserInput = {
    profileList?: NullableJsonNullValueInput | InputJsonValue
    print?: NullableJsonNullValueInput | InputJsonValue
    language?: string | null
    warnAboutReaders?: boolean | null
    updatedAt?: Date | string
  }

  export type UserPreferencesCreateOrConnectWithoutUserInput = {
    where: UserPreferencesWhereUniqueInput
    create: XOR<UserPreferencesCreateWithoutUserInput, UserPreferencesUncheckedCreateWithoutUserInput>
  }

  export type ResumeLinkCreateWithoutCreatedByInput = {
    id?: string
    code: string
    hidden?: ResumeLinkCreatehiddenInput | string[]
    anonymous?: boolean
    alias?: string
    access: $Enums.LinkAccess
    templateId: string
    settings?: JsonNullValueInput | InputJsonValue
    createdAt?: Date | string
    updatedAt?: Date | string
    profileData: ProfileDataCreateNestedOneWithoutLinksInput
    tickets?: PageTicketCreateNestedManyWithoutLinkInput
    jobs?: JobCreateNestedManyWithoutLinkInput
  }

  export type ResumeLinkUncheckedCreateWithoutCreatedByInput = {
    id?: string
    code: string
    profileDataId: string
    hidden?: ResumeLinkCreatehiddenInput | string[]
    anonymous?: boolean
    alias?: string
    access: $Enums.LinkAccess
    templateId: string
    settings?: JsonNullValueInput | InputJsonValue
    createdAt?: Date | string
    updatedAt?: Date | string
    tickets?: PageTicketUncheckedCreateNestedManyWithoutLinkInput
    jobs?: JobUncheckedCreateNestedManyWithoutLinkInput
  }

  export type ResumeLinkCreateOrConnectWithoutCreatedByInput = {
    where: ResumeLinkWhereUniqueInput
    create: XOR<ResumeLinkCreateWithoutCreatedByInput, ResumeLinkUncheckedCreateWithoutCreatedByInput>
  }

  export type ResumeLinkCreateManyCreatedByInputEnvelope = {
    data: ResumeLinkCreateManyCreatedByInput | ResumeLinkCreateManyCreatedByInput[]
    skipDuplicates?: boolean
  }

  export type OrganizationUpsertWithoutUsersInput = {
    update: XOR<OrganizationUpdateWithoutUsersInput, OrganizationUncheckedUpdateWithoutUsersInput>
    create: XOR<OrganizationCreateWithoutUsersInput, OrganizationUncheckedCreateWithoutUsersInput>
    where?: OrganizationWhereInput
  }

  export type OrganizationUpdateToOneWithWhereWithoutUsersInput = {
    where?: OrganizationWhereInput
    data: XOR<OrganizationUpdateWithoutUsersInput, OrganizationUncheckedUpdateWithoutUsersInput>
  }

  export type OrganizationUpdateWithoutUsersInput = {
    id?: StringFieldUpdateOperationsInput | string
    name?: StringFieldUpdateOperationsInput | string
    limitsId?: StringFieldUpdateOperationsInput | string
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    managers?: OrganizationManagerUpdateManyWithoutOrganizationNestedInput
    employees?: EmployeeUpdateManyWithoutOrganizationNestedInput
    profileData?: ProfileDataUpdateManyWithoutOrganizationNestedInput
    brand?: OrganizationBrandUpdateOneWithoutOrganizationNestedInput
    clientNames?: ClientNameUpdateManyWithoutOrganizationNestedInput
  }

  export type OrganizationUncheckedUpdateWithoutUsersInput = {
    id?: StringFieldUpdateOperationsInput | string
    name?: StringFieldUpdateOperationsInput | string
    limitsId?: StringFieldUpdateOperationsInput | string
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    managers?: OrganizationManagerUncheckedUpdateManyWithoutOrganizationNestedInput
    employees?: EmployeeUncheckedUpdateManyWithoutOrganizationNestedInput
    profileData?: ProfileDataUncheckedUpdateManyWithoutOrganizationNestedInput
    brand?: OrganizationBrandUncheckedUpdateOneWithoutOrganizationNestedInput
    clientNames?: ClientNameUncheckedUpdateManyWithoutOrganizationNestedInput
  }

  export type EmployeeUpsertWithoutUserInput = {
    update: XOR<EmployeeUpdateWithoutUserInput, EmployeeUncheckedUpdateWithoutUserInput>
    create: XOR<EmployeeCreateWithoutUserInput, EmployeeUncheckedCreateWithoutUserInput>
    where?: EmployeeWhereInput
  }

  export type EmployeeUpdateToOneWithWhereWithoutUserInput = {
    where?: EmployeeWhereInput
    data: XOR<EmployeeUpdateWithoutUserInput, EmployeeUncheckedUpdateWithoutUserInput>
  }

  export type EmployeeUpdateWithoutUserInput = {
    id?: StringFieldUpdateOperationsInput | string
    fullName?: StringFieldUpdateOperationsInput | string
    email?: NullableStringFieldUpdateOperationsInput | string | null
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    organization?: OrganizationUpdateOneRequiredWithoutEmployeesNestedInput
    profileData?: ProfileDataUpdateManyWithoutEmployeeNestedInput
  }

  export type EmployeeUncheckedUpdateWithoutUserInput = {
    id?: StringFieldUpdateOperationsInput | string
    organizationId?: StringFieldUpdateOperationsInput | string
    fullName?: StringFieldUpdateOperationsInput | string
    email?: NullableStringFieldUpdateOperationsInput | string | null
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    profileData?: ProfileDataUncheckedUpdateManyWithoutEmployeeNestedInput
  }

  export type OrganizationManagerUpsertWithoutUserInput = {
    update: XOR<OrganizationManagerUpdateWithoutUserInput, OrganizationManagerUncheckedUpdateWithoutUserInput>
    create: XOR<OrganizationManagerCreateWithoutUserInput, OrganizationManagerUncheckedCreateWithoutUserInput>
    where?: OrganizationManagerWhereInput
  }

  export type OrganizationManagerUpdateToOneWithWhereWithoutUserInput = {
    where?: OrganizationManagerWhereInput
    data: XOR<OrganizationManagerUpdateWithoutUserInput, OrganizationManagerUncheckedUpdateWithoutUserInput>
  }

  export type OrganizationManagerUpdateWithoutUserInput = {
    role?: EnumManagerRoleFieldUpdateOperationsInput | $Enums.ManagerRole
    organization?: OrganizationUpdateOneRequiredWithoutManagersNestedInput
  }

  export type OrganizationManagerUncheckedUpdateWithoutUserInput = {
    organizationId?: StringFieldUpdateOperationsInput | string
    role?: EnumManagerRoleFieldUpdateOperationsInput | $Enums.ManagerRole
  }

  export type ProfileDataUpsertWithWhereUniqueWithoutCreatedByInput = {
    where: ProfileDataWhereUniqueInput
    update: XOR<ProfileDataUpdateWithoutCreatedByInput, ProfileDataUncheckedUpdateWithoutCreatedByInput>
    create: XOR<ProfileDataCreateWithoutCreatedByInput, ProfileDataUncheckedCreateWithoutCreatedByInput>
  }

  export type ProfileDataUpdateWithWhereUniqueWithoutCreatedByInput = {
    where: ProfileDataWhereUniqueInput
    data: XOR<ProfileDataUpdateWithoutCreatedByInput, ProfileDataUncheckedUpdateWithoutCreatedByInput>
  }

  export type ProfileDataUpdateManyWithWhereWithoutCreatedByInput = {
    where: ProfileDataScalarWhereInput
    data: XOR<ProfileDataUpdateManyMutationInput, ProfileDataUncheckedUpdateManyWithoutCreatedByInput>
  }

  export type ProfileDataScalarWhereInput = {
    AND?: ProfileDataScalarWhereInput | ProfileDataScalarWhereInput[]
    OR?: ProfileDataScalarWhereInput[]
    NOT?: ProfileDataScalarWhereInput | ProfileDataScalarWhereInput[]
    id?: StringFilter<"ProfileData"> | string
    title?: StringFilter<"ProfileData"> | string
    project?: StringFilter<"ProfileData"> | string
    content?: JsonFilter<"ProfileData">
    createdById?: StringFilter<"ProfileData"> | string
    organizationId?: StringNullableFilter<"ProfileData"> | string | null
    employeeId?: StringNullableFilter<"ProfileData"> | string | null
    visibility?: EnumProfileVisibilityFilter<"ProfileData"> | $Enums.ProfileVisibility
    createdAt?: DateTimeFilter<"ProfileData"> | Date | string
    updatedAt?: DateTimeFilter<"ProfileData"> | Date | string
  }

  export type JobUpsertWithWhereUniqueWithoutCreatedByInput = {
    where: JobWhereUniqueInput
    update: XOR<JobUpdateWithoutCreatedByInput, JobUncheckedUpdateWithoutCreatedByInput>
    create: XOR<JobCreateWithoutCreatedByInput, JobUncheckedCreateWithoutCreatedByInput>
  }

  export type JobUpdateWithWhereUniqueWithoutCreatedByInput = {
    where: JobWhereUniqueInput
    data: XOR<JobUpdateWithoutCreatedByInput, JobUncheckedUpdateWithoutCreatedByInput>
  }

  export type JobUpdateManyWithWhereWithoutCreatedByInput = {
    where: JobScalarWhereInput
    data: XOR<JobUpdateManyMutationInput, JobUncheckedUpdateManyWithoutCreatedByInput>
  }

  export type JobScalarWhereInput = {
    AND?: JobScalarWhereInput | JobScalarWhereInput[]
    OR?: JobScalarWhereInput[]
    NOT?: JobScalarWhereInput | JobScalarWhereInput[]
    id?: StringFilter<"Job"> | string
    type?: EnumJobTypeFilter<"Job"> | $Enums.JobType
    status?: EnumJobStatusFilter<"Job"> | $Enums.JobStatus
    fileName?: StringFilter<"Job"> | string
    file?: BytesNullableFilter<"Job"> | Bytes | null
    input?: JsonNullableFilter<"Job">
    result?: JsonNullableFilter<"Job">
    pdf?: BytesNullableFilter<"Job"> | Bytes | null
    problem?: StringNullableFilter<"Job"> | string | null
    usePeriodStart?: DateTimeFilter<"Job"> | Date | string
    limitsId?: StringNullableFilter<"Job"> | string | null
    attempts?: IntFilter<"Job"> | number
    lockedUntil?: DateTimeNullableFilter<"Job"> | Date | string | null
    keptUntil?: DateTimeNullableFilter<"Job"> | Date | string | null
    linkId?: StringNullableFilter<"Job"> | string | null
    page?: StringNullableFilter<"Job"> | string | null
    profileDataId?: StringNullableFilter<"Job"> | string | null
    createdById?: StringFilter<"Job"> | string
    createdAt?: DateTimeFilter<"Job"> | Date | string
    finishedAt?: DateTimeNullableFilter<"Job"> | Date | string | null
    usedAt?: DateTimeNullableFilter<"Job"> | Date | string | null
  }

  export type UserPreferencesUpsertWithoutUserInput = {
    update: XOR<UserPreferencesUpdateWithoutUserInput, UserPreferencesUncheckedUpdateWithoutUserInput>
    create: XOR<UserPreferencesCreateWithoutUserInput, UserPreferencesUncheckedCreateWithoutUserInput>
    where?: UserPreferencesWhereInput
  }

  export type UserPreferencesUpdateToOneWithWhereWithoutUserInput = {
    where?: UserPreferencesWhereInput
    data: XOR<UserPreferencesUpdateWithoutUserInput, UserPreferencesUncheckedUpdateWithoutUserInput>
  }

  export type UserPreferencesUpdateWithoutUserInput = {
    profileList?: NullableJsonNullValueInput | InputJsonValue
    print?: NullableJsonNullValueInput | InputJsonValue
    language?: NullableStringFieldUpdateOperationsInput | string | null
    warnAboutReaders?: NullableBoolFieldUpdateOperationsInput | boolean | null
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type UserPreferencesUncheckedUpdateWithoutUserInput = {
    profileList?: NullableJsonNullValueInput | InputJsonValue
    print?: NullableJsonNullValueInput | InputJsonValue
    language?: NullableStringFieldUpdateOperationsInput | string | null
    warnAboutReaders?: NullableBoolFieldUpdateOperationsInput | boolean | null
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type ResumeLinkUpsertWithWhereUniqueWithoutCreatedByInput = {
    where: ResumeLinkWhereUniqueInput
    update: XOR<ResumeLinkUpdateWithoutCreatedByInput, ResumeLinkUncheckedUpdateWithoutCreatedByInput>
    create: XOR<ResumeLinkCreateWithoutCreatedByInput, ResumeLinkUncheckedCreateWithoutCreatedByInput>
  }

  export type ResumeLinkUpdateWithWhereUniqueWithoutCreatedByInput = {
    where: ResumeLinkWhereUniqueInput
    data: XOR<ResumeLinkUpdateWithoutCreatedByInput, ResumeLinkUncheckedUpdateWithoutCreatedByInput>
  }

  export type ResumeLinkUpdateManyWithWhereWithoutCreatedByInput = {
    where: ResumeLinkScalarWhereInput
    data: XOR<ResumeLinkUpdateManyMutationInput, ResumeLinkUncheckedUpdateManyWithoutCreatedByInput>
  }

  export type ResumeLinkScalarWhereInput = {
    AND?: ResumeLinkScalarWhereInput | ResumeLinkScalarWhereInput[]
    OR?: ResumeLinkScalarWhereInput[]
    NOT?: ResumeLinkScalarWhereInput | ResumeLinkScalarWhereInput[]
    id?: StringFilter<"ResumeLink"> | string
    code?: StringFilter<"ResumeLink"> | string
    profileDataId?: StringFilter<"ResumeLink"> | string
    hidden?: StringNullableListFilter<"ResumeLink">
    anonymous?: BoolFilter<"ResumeLink"> | boolean
    alias?: StringFilter<"ResumeLink"> | string
    access?: EnumLinkAccessFilter<"ResumeLink"> | $Enums.LinkAccess
    templateId?: StringFilter<"ResumeLink"> | string
    settings?: JsonFilter<"ResumeLink">
    createdById?: StringFilter<"ResumeLink"> | string
    createdAt?: DateTimeFilter<"ResumeLink"> | Date | string
    updatedAt?: DateTimeFilter<"ResumeLink"> | Date | string
  }

  export type UserCreateWithoutOrganizationInput = {
    id: string
    createdAt?: Date | string
    deletedAt?: Date | string | null
    sharingBlockedAt?: Date | string | null
    deactivatedAt?: Date | string | null
    employee?: EmployeeCreateNestedOneWithoutUserInput
    manager?: OrganizationManagerCreateNestedOneWithoutUserInput
    profileData?: ProfileDataCreateNestedManyWithoutCreatedByInput
    jobs?: JobCreateNestedManyWithoutCreatedByInput
    preferences?: UserPreferencesCreateNestedOneWithoutUserInput
    resumeLinks?: ResumeLinkCreateNestedManyWithoutCreatedByInput
  }

  export type UserUncheckedCreateWithoutOrganizationInput = {
    id: string
    createdAt?: Date | string
    deletedAt?: Date | string | null
    sharingBlockedAt?: Date | string | null
    deactivatedAt?: Date | string | null
    employee?: EmployeeUncheckedCreateNestedOneWithoutUserInput
    manager?: OrganizationManagerUncheckedCreateNestedOneWithoutUserInput
    profileData?: ProfileDataUncheckedCreateNestedManyWithoutCreatedByInput
    jobs?: JobUncheckedCreateNestedManyWithoutCreatedByInput
    preferences?: UserPreferencesUncheckedCreateNestedOneWithoutUserInput
    resumeLinks?: ResumeLinkUncheckedCreateNestedManyWithoutCreatedByInput
  }

  export type UserCreateOrConnectWithoutOrganizationInput = {
    where: UserWhereUniqueInput
    create: XOR<UserCreateWithoutOrganizationInput, UserUncheckedCreateWithoutOrganizationInput>
  }

  export type UserCreateManyOrganizationInputEnvelope = {
    data: UserCreateManyOrganizationInput | UserCreateManyOrganizationInput[]
    skipDuplicates?: boolean
  }

  export type OrganizationManagerCreateWithoutOrganizationInput = {
    role: $Enums.ManagerRole
    user: UserCreateNestedOneWithoutManagerInput
  }

  export type OrganizationManagerUncheckedCreateWithoutOrganizationInput = {
    userId: string
    role: $Enums.ManagerRole
  }

  export type OrganizationManagerCreateOrConnectWithoutOrganizationInput = {
    where: OrganizationManagerWhereUniqueInput
    create: XOR<OrganizationManagerCreateWithoutOrganizationInput, OrganizationManagerUncheckedCreateWithoutOrganizationInput>
  }

  export type OrganizationManagerCreateManyOrganizationInputEnvelope = {
    data: OrganizationManagerCreateManyOrganizationInput | OrganizationManagerCreateManyOrganizationInput[]
    skipDuplicates?: boolean
  }

  export type EmployeeCreateWithoutOrganizationInput = {
    id?: string
    fullName: string
    email?: string | null
    createdAt?: Date | string
    user?: UserCreateNestedOneWithoutEmployeeInput
    profileData?: ProfileDataCreateNestedManyWithoutEmployeeInput
  }

  export type EmployeeUncheckedCreateWithoutOrganizationInput = {
    id?: string
    fullName: string
    email?: string | null
    userId?: string | null
    createdAt?: Date | string
    profileData?: ProfileDataUncheckedCreateNestedManyWithoutEmployeeInput
  }

  export type EmployeeCreateOrConnectWithoutOrganizationInput = {
    where: EmployeeWhereUniqueInput
    create: XOR<EmployeeCreateWithoutOrganizationInput, EmployeeUncheckedCreateWithoutOrganizationInput>
  }

  export type EmployeeCreateManyOrganizationInputEnvelope = {
    data: EmployeeCreateManyOrganizationInput | EmployeeCreateManyOrganizationInput[]
    skipDuplicates?: boolean
  }

  export type ProfileDataCreateWithoutOrganizationInput = {
    id?: string
    title: string
    project?: string
    content: JsonNullValueInput | InputJsonValue
    visibility?: $Enums.ProfileVisibility
    createdAt?: Date | string
    updatedAt?: Date | string
    createdBy: UserCreateNestedOneWithoutProfileDataInput
    employee?: EmployeeCreateNestedOneWithoutProfileDataInput
    links?: ResumeLinkCreateNestedManyWithoutProfileDataInput
    jobs?: JobCreateNestedManyWithoutProfileInput
  }

  export type ProfileDataUncheckedCreateWithoutOrganizationInput = {
    id?: string
    title: string
    project?: string
    content: JsonNullValueInput | InputJsonValue
    createdById: string
    employeeId?: string | null
    visibility?: $Enums.ProfileVisibility
    createdAt?: Date | string
    updatedAt?: Date | string
    links?: ResumeLinkUncheckedCreateNestedManyWithoutProfileDataInput
    jobs?: JobUncheckedCreateNestedManyWithoutProfileInput
  }

  export type ProfileDataCreateOrConnectWithoutOrganizationInput = {
    where: ProfileDataWhereUniqueInput
    create: XOR<ProfileDataCreateWithoutOrganizationInput, ProfileDataUncheckedCreateWithoutOrganizationInput>
  }

  export type ProfileDataCreateManyOrganizationInputEnvelope = {
    data: ProfileDataCreateManyOrganizationInput | ProfileDataCreateManyOrganizationInput[]
    skipDuplicates?: boolean
  }

  export type OrganizationBrandCreateWithoutOrganizationInput = {
    logo?: string | null
    website?: string
    email?: string
    phone?: string
  }

  export type OrganizationBrandUncheckedCreateWithoutOrganizationInput = {
    logo?: string | null
    website?: string
    email?: string
    phone?: string
  }

  export type OrganizationBrandCreateOrConnectWithoutOrganizationInput = {
    where: OrganizationBrandWhereUniqueInput
    create: XOR<OrganizationBrandCreateWithoutOrganizationInput, OrganizationBrandUncheckedCreateWithoutOrganizationInput>
  }

  export type ClientNameCreateWithoutOrganizationInput = {
    key: string
    name: string
    shownAs: string
  }

  export type ClientNameUncheckedCreateWithoutOrganizationInput = {
    key: string
    name: string
    shownAs: string
  }

  export type ClientNameCreateOrConnectWithoutOrganizationInput = {
    where: ClientNameWhereUniqueInput
    create: XOR<ClientNameCreateWithoutOrganizationInput, ClientNameUncheckedCreateWithoutOrganizationInput>
  }

  export type ClientNameCreateManyOrganizationInputEnvelope = {
    data: ClientNameCreateManyOrganizationInput | ClientNameCreateManyOrganizationInput[]
    skipDuplicates?: boolean
  }

  export type UserUpsertWithWhereUniqueWithoutOrganizationInput = {
    where: UserWhereUniqueInput
    update: XOR<UserUpdateWithoutOrganizationInput, UserUncheckedUpdateWithoutOrganizationInput>
    create: XOR<UserCreateWithoutOrganizationInput, UserUncheckedCreateWithoutOrganizationInput>
  }

  export type UserUpdateWithWhereUniqueWithoutOrganizationInput = {
    where: UserWhereUniqueInput
    data: XOR<UserUpdateWithoutOrganizationInput, UserUncheckedUpdateWithoutOrganizationInput>
  }

  export type UserUpdateManyWithWhereWithoutOrganizationInput = {
    where: UserScalarWhereInput
    data: XOR<UserUpdateManyMutationInput, UserUncheckedUpdateManyWithoutOrganizationInput>
  }

  export type UserScalarWhereInput = {
    AND?: UserScalarWhereInput | UserScalarWhereInput[]
    OR?: UserScalarWhereInput[]
    NOT?: UserScalarWhereInput | UserScalarWhereInput[]
    id?: StringFilter<"User"> | string
    createdAt?: DateTimeFilter<"User"> | Date | string
    deletedAt?: DateTimeNullableFilter<"User"> | Date | string | null
    sharingBlockedAt?: DateTimeNullableFilter<"User"> | Date | string | null
    organizationId?: StringNullableFilter<"User"> | string | null
    deactivatedAt?: DateTimeNullableFilter<"User"> | Date | string | null
  }

  export type OrganizationManagerUpsertWithWhereUniqueWithoutOrganizationInput = {
    where: OrganizationManagerWhereUniqueInput
    update: XOR<OrganizationManagerUpdateWithoutOrganizationInput, OrganizationManagerUncheckedUpdateWithoutOrganizationInput>
    create: XOR<OrganizationManagerCreateWithoutOrganizationInput, OrganizationManagerUncheckedCreateWithoutOrganizationInput>
  }

  export type OrganizationManagerUpdateWithWhereUniqueWithoutOrganizationInput = {
    where: OrganizationManagerWhereUniqueInput
    data: XOR<OrganizationManagerUpdateWithoutOrganizationInput, OrganizationManagerUncheckedUpdateWithoutOrganizationInput>
  }

  export type OrganizationManagerUpdateManyWithWhereWithoutOrganizationInput = {
    where: OrganizationManagerScalarWhereInput
    data: XOR<OrganizationManagerUpdateManyMutationInput, OrganizationManagerUncheckedUpdateManyWithoutOrganizationInput>
  }

  export type OrganizationManagerScalarWhereInput = {
    AND?: OrganizationManagerScalarWhereInput | OrganizationManagerScalarWhereInput[]
    OR?: OrganizationManagerScalarWhereInput[]
    NOT?: OrganizationManagerScalarWhereInput | OrganizationManagerScalarWhereInput[]
    userId?: StringFilter<"OrganizationManager"> | string
    organizationId?: StringFilter<"OrganizationManager"> | string
    role?: EnumManagerRoleFilter<"OrganizationManager"> | $Enums.ManagerRole
  }

  export type EmployeeUpsertWithWhereUniqueWithoutOrganizationInput = {
    where: EmployeeWhereUniqueInput
    update: XOR<EmployeeUpdateWithoutOrganizationInput, EmployeeUncheckedUpdateWithoutOrganizationInput>
    create: XOR<EmployeeCreateWithoutOrganizationInput, EmployeeUncheckedCreateWithoutOrganizationInput>
  }

  export type EmployeeUpdateWithWhereUniqueWithoutOrganizationInput = {
    where: EmployeeWhereUniqueInput
    data: XOR<EmployeeUpdateWithoutOrganizationInput, EmployeeUncheckedUpdateWithoutOrganizationInput>
  }

  export type EmployeeUpdateManyWithWhereWithoutOrganizationInput = {
    where: EmployeeScalarWhereInput
    data: XOR<EmployeeUpdateManyMutationInput, EmployeeUncheckedUpdateManyWithoutOrganizationInput>
  }

  export type EmployeeScalarWhereInput = {
    AND?: EmployeeScalarWhereInput | EmployeeScalarWhereInput[]
    OR?: EmployeeScalarWhereInput[]
    NOT?: EmployeeScalarWhereInput | EmployeeScalarWhereInput[]
    id?: StringFilter<"Employee"> | string
    organizationId?: StringFilter<"Employee"> | string
    fullName?: StringFilter<"Employee"> | string
    email?: StringNullableFilter<"Employee"> | string | null
    userId?: StringNullableFilter<"Employee"> | string | null
    createdAt?: DateTimeFilter<"Employee"> | Date | string
  }

  export type ProfileDataUpsertWithWhereUniqueWithoutOrganizationInput = {
    where: ProfileDataWhereUniqueInput
    update: XOR<ProfileDataUpdateWithoutOrganizationInput, ProfileDataUncheckedUpdateWithoutOrganizationInput>
    create: XOR<ProfileDataCreateWithoutOrganizationInput, ProfileDataUncheckedCreateWithoutOrganizationInput>
  }

  export type ProfileDataUpdateWithWhereUniqueWithoutOrganizationInput = {
    where: ProfileDataWhereUniqueInput
    data: XOR<ProfileDataUpdateWithoutOrganizationInput, ProfileDataUncheckedUpdateWithoutOrganizationInput>
  }

  export type ProfileDataUpdateManyWithWhereWithoutOrganizationInput = {
    where: ProfileDataScalarWhereInput
    data: XOR<ProfileDataUpdateManyMutationInput, ProfileDataUncheckedUpdateManyWithoutOrganizationInput>
  }

  export type OrganizationBrandUpsertWithoutOrganizationInput = {
    update: XOR<OrganizationBrandUpdateWithoutOrganizationInput, OrganizationBrandUncheckedUpdateWithoutOrganizationInput>
    create: XOR<OrganizationBrandCreateWithoutOrganizationInput, OrganizationBrandUncheckedCreateWithoutOrganizationInput>
    where?: OrganizationBrandWhereInput
  }

  export type OrganizationBrandUpdateToOneWithWhereWithoutOrganizationInput = {
    where?: OrganizationBrandWhereInput
    data: XOR<OrganizationBrandUpdateWithoutOrganizationInput, OrganizationBrandUncheckedUpdateWithoutOrganizationInput>
  }

  export type OrganizationBrandUpdateWithoutOrganizationInput = {
    logo?: NullableStringFieldUpdateOperationsInput | string | null
    website?: StringFieldUpdateOperationsInput | string
    email?: StringFieldUpdateOperationsInput | string
    phone?: StringFieldUpdateOperationsInput | string
  }

  export type OrganizationBrandUncheckedUpdateWithoutOrganizationInput = {
    logo?: NullableStringFieldUpdateOperationsInput | string | null
    website?: StringFieldUpdateOperationsInput | string
    email?: StringFieldUpdateOperationsInput | string
    phone?: StringFieldUpdateOperationsInput | string
  }

  export type ClientNameUpsertWithWhereUniqueWithoutOrganizationInput = {
    where: ClientNameWhereUniqueInput
    update: XOR<ClientNameUpdateWithoutOrganizationInput, ClientNameUncheckedUpdateWithoutOrganizationInput>
    create: XOR<ClientNameCreateWithoutOrganizationInput, ClientNameUncheckedCreateWithoutOrganizationInput>
  }

  export type ClientNameUpdateWithWhereUniqueWithoutOrganizationInput = {
    where: ClientNameWhereUniqueInput
    data: XOR<ClientNameUpdateWithoutOrganizationInput, ClientNameUncheckedUpdateWithoutOrganizationInput>
  }

  export type ClientNameUpdateManyWithWhereWithoutOrganizationInput = {
    where: ClientNameScalarWhereInput
    data: XOR<ClientNameUpdateManyMutationInput, ClientNameUncheckedUpdateManyWithoutOrganizationInput>
  }

  export type ClientNameScalarWhereInput = {
    AND?: ClientNameScalarWhereInput | ClientNameScalarWhereInput[]
    OR?: ClientNameScalarWhereInput[]
    NOT?: ClientNameScalarWhereInput | ClientNameScalarWhereInput[]
    organizationId?: StringFilter<"ClientName"> | string
    key?: StringFilter<"ClientName"> | string
    name?: StringFilter<"ClientName"> | string
    shownAs?: StringFilter<"ClientName"> | string
  }

  export type OrganizationCreateWithoutBrandInput = {
    id?: string
    name: string
    limitsId: string
    createdAt?: Date | string
    users?: UserCreateNestedManyWithoutOrganizationInput
    managers?: OrganizationManagerCreateNestedManyWithoutOrganizationInput
    employees?: EmployeeCreateNestedManyWithoutOrganizationInput
    profileData?: ProfileDataCreateNestedManyWithoutOrganizationInput
    clientNames?: ClientNameCreateNestedManyWithoutOrganizationInput
  }

  export type OrganizationUncheckedCreateWithoutBrandInput = {
    id?: string
    name: string
    limitsId: string
    createdAt?: Date | string
    users?: UserUncheckedCreateNestedManyWithoutOrganizationInput
    managers?: OrganizationManagerUncheckedCreateNestedManyWithoutOrganizationInput
    employees?: EmployeeUncheckedCreateNestedManyWithoutOrganizationInput
    profileData?: ProfileDataUncheckedCreateNestedManyWithoutOrganizationInput
    clientNames?: ClientNameUncheckedCreateNestedManyWithoutOrganizationInput
  }

  export type OrganizationCreateOrConnectWithoutBrandInput = {
    where: OrganizationWhereUniqueInput
    create: XOR<OrganizationCreateWithoutBrandInput, OrganizationUncheckedCreateWithoutBrandInput>
  }

  export type OrganizationUpsertWithoutBrandInput = {
    update: XOR<OrganizationUpdateWithoutBrandInput, OrganizationUncheckedUpdateWithoutBrandInput>
    create: XOR<OrganizationCreateWithoutBrandInput, OrganizationUncheckedCreateWithoutBrandInput>
    where?: OrganizationWhereInput
  }

  export type OrganizationUpdateToOneWithWhereWithoutBrandInput = {
    where?: OrganizationWhereInput
    data: XOR<OrganizationUpdateWithoutBrandInput, OrganizationUncheckedUpdateWithoutBrandInput>
  }

  export type OrganizationUpdateWithoutBrandInput = {
    id?: StringFieldUpdateOperationsInput | string
    name?: StringFieldUpdateOperationsInput | string
    limitsId?: StringFieldUpdateOperationsInput | string
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    users?: UserUpdateManyWithoutOrganizationNestedInput
    managers?: OrganizationManagerUpdateManyWithoutOrganizationNestedInput
    employees?: EmployeeUpdateManyWithoutOrganizationNestedInput
    profileData?: ProfileDataUpdateManyWithoutOrganizationNestedInput
    clientNames?: ClientNameUpdateManyWithoutOrganizationNestedInput
  }

  export type OrganizationUncheckedUpdateWithoutBrandInput = {
    id?: StringFieldUpdateOperationsInput | string
    name?: StringFieldUpdateOperationsInput | string
    limitsId?: StringFieldUpdateOperationsInput | string
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    users?: UserUncheckedUpdateManyWithoutOrganizationNestedInput
    managers?: OrganizationManagerUncheckedUpdateManyWithoutOrganizationNestedInput
    employees?: EmployeeUncheckedUpdateManyWithoutOrganizationNestedInput
    profileData?: ProfileDataUncheckedUpdateManyWithoutOrganizationNestedInput
    clientNames?: ClientNameUncheckedUpdateManyWithoutOrganizationNestedInput
  }

  export type OrganizationCreateWithoutClientNamesInput = {
    id?: string
    name: string
    limitsId: string
    createdAt?: Date | string
    users?: UserCreateNestedManyWithoutOrganizationInput
    managers?: OrganizationManagerCreateNestedManyWithoutOrganizationInput
    employees?: EmployeeCreateNestedManyWithoutOrganizationInput
    profileData?: ProfileDataCreateNestedManyWithoutOrganizationInput
    brand?: OrganizationBrandCreateNestedOneWithoutOrganizationInput
  }

  export type OrganizationUncheckedCreateWithoutClientNamesInput = {
    id?: string
    name: string
    limitsId: string
    createdAt?: Date | string
    users?: UserUncheckedCreateNestedManyWithoutOrganizationInput
    managers?: OrganizationManagerUncheckedCreateNestedManyWithoutOrganizationInput
    employees?: EmployeeUncheckedCreateNestedManyWithoutOrganizationInput
    profileData?: ProfileDataUncheckedCreateNestedManyWithoutOrganizationInput
    brand?: OrganizationBrandUncheckedCreateNestedOneWithoutOrganizationInput
  }

  export type OrganizationCreateOrConnectWithoutClientNamesInput = {
    where: OrganizationWhereUniqueInput
    create: XOR<OrganizationCreateWithoutClientNamesInput, OrganizationUncheckedCreateWithoutClientNamesInput>
  }

  export type OrganizationUpsertWithoutClientNamesInput = {
    update: XOR<OrganizationUpdateWithoutClientNamesInput, OrganizationUncheckedUpdateWithoutClientNamesInput>
    create: XOR<OrganizationCreateWithoutClientNamesInput, OrganizationUncheckedCreateWithoutClientNamesInput>
    where?: OrganizationWhereInput
  }

  export type OrganizationUpdateToOneWithWhereWithoutClientNamesInput = {
    where?: OrganizationWhereInput
    data: XOR<OrganizationUpdateWithoutClientNamesInput, OrganizationUncheckedUpdateWithoutClientNamesInput>
  }

  export type OrganizationUpdateWithoutClientNamesInput = {
    id?: StringFieldUpdateOperationsInput | string
    name?: StringFieldUpdateOperationsInput | string
    limitsId?: StringFieldUpdateOperationsInput | string
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    users?: UserUpdateManyWithoutOrganizationNestedInput
    managers?: OrganizationManagerUpdateManyWithoutOrganizationNestedInput
    employees?: EmployeeUpdateManyWithoutOrganizationNestedInput
    profileData?: ProfileDataUpdateManyWithoutOrganizationNestedInput
    brand?: OrganizationBrandUpdateOneWithoutOrganizationNestedInput
  }

  export type OrganizationUncheckedUpdateWithoutClientNamesInput = {
    id?: StringFieldUpdateOperationsInput | string
    name?: StringFieldUpdateOperationsInput | string
    limitsId?: StringFieldUpdateOperationsInput | string
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    users?: UserUncheckedUpdateManyWithoutOrganizationNestedInput
    managers?: OrganizationManagerUncheckedUpdateManyWithoutOrganizationNestedInput
    employees?: EmployeeUncheckedUpdateManyWithoutOrganizationNestedInput
    profileData?: ProfileDataUncheckedUpdateManyWithoutOrganizationNestedInput
    brand?: OrganizationBrandUncheckedUpdateOneWithoutOrganizationNestedInput
  }

  export type OrganizationCreateWithoutEmployeesInput = {
    id?: string
    name: string
    limitsId: string
    createdAt?: Date | string
    users?: UserCreateNestedManyWithoutOrganizationInput
    managers?: OrganizationManagerCreateNestedManyWithoutOrganizationInput
    profileData?: ProfileDataCreateNestedManyWithoutOrganizationInput
    brand?: OrganizationBrandCreateNestedOneWithoutOrganizationInput
    clientNames?: ClientNameCreateNestedManyWithoutOrganizationInput
  }

  export type OrganizationUncheckedCreateWithoutEmployeesInput = {
    id?: string
    name: string
    limitsId: string
    createdAt?: Date | string
    users?: UserUncheckedCreateNestedManyWithoutOrganizationInput
    managers?: OrganizationManagerUncheckedCreateNestedManyWithoutOrganizationInput
    profileData?: ProfileDataUncheckedCreateNestedManyWithoutOrganizationInput
    brand?: OrganizationBrandUncheckedCreateNestedOneWithoutOrganizationInput
    clientNames?: ClientNameUncheckedCreateNestedManyWithoutOrganizationInput
  }

  export type OrganizationCreateOrConnectWithoutEmployeesInput = {
    where: OrganizationWhereUniqueInput
    create: XOR<OrganizationCreateWithoutEmployeesInput, OrganizationUncheckedCreateWithoutEmployeesInput>
  }

  export type UserCreateWithoutEmployeeInput = {
    id: string
    createdAt?: Date | string
    deletedAt?: Date | string | null
    sharingBlockedAt?: Date | string | null
    deactivatedAt?: Date | string | null
    organization?: OrganizationCreateNestedOneWithoutUsersInput
    manager?: OrganizationManagerCreateNestedOneWithoutUserInput
    profileData?: ProfileDataCreateNestedManyWithoutCreatedByInput
    jobs?: JobCreateNestedManyWithoutCreatedByInput
    preferences?: UserPreferencesCreateNestedOneWithoutUserInput
    resumeLinks?: ResumeLinkCreateNestedManyWithoutCreatedByInput
  }

  export type UserUncheckedCreateWithoutEmployeeInput = {
    id: string
    createdAt?: Date | string
    deletedAt?: Date | string | null
    sharingBlockedAt?: Date | string | null
    organizationId?: string | null
    deactivatedAt?: Date | string | null
    manager?: OrganizationManagerUncheckedCreateNestedOneWithoutUserInput
    profileData?: ProfileDataUncheckedCreateNestedManyWithoutCreatedByInput
    jobs?: JobUncheckedCreateNestedManyWithoutCreatedByInput
    preferences?: UserPreferencesUncheckedCreateNestedOneWithoutUserInput
    resumeLinks?: ResumeLinkUncheckedCreateNestedManyWithoutCreatedByInput
  }

  export type UserCreateOrConnectWithoutEmployeeInput = {
    where: UserWhereUniqueInput
    create: XOR<UserCreateWithoutEmployeeInput, UserUncheckedCreateWithoutEmployeeInput>
  }

  export type ProfileDataCreateWithoutEmployeeInput = {
    id?: string
    title: string
    project?: string
    content: JsonNullValueInput | InputJsonValue
    visibility?: $Enums.ProfileVisibility
    createdAt?: Date | string
    updatedAt?: Date | string
    createdBy: UserCreateNestedOneWithoutProfileDataInput
    organization?: OrganizationCreateNestedOneWithoutProfileDataInput
    links?: ResumeLinkCreateNestedManyWithoutProfileDataInput
    jobs?: JobCreateNestedManyWithoutProfileInput
  }

  export type ProfileDataUncheckedCreateWithoutEmployeeInput = {
    id?: string
    title: string
    project?: string
    content: JsonNullValueInput | InputJsonValue
    createdById: string
    organizationId?: string | null
    visibility?: $Enums.ProfileVisibility
    createdAt?: Date | string
    updatedAt?: Date | string
    links?: ResumeLinkUncheckedCreateNestedManyWithoutProfileDataInput
    jobs?: JobUncheckedCreateNestedManyWithoutProfileInput
  }

  export type ProfileDataCreateOrConnectWithoutEmployeeInput = {
    where: ProfileDataWhereUniqueInput
    create: XOR<ProfileDataCreateWithoutEmployeeInput, ProfileDataUncheckedCreateWithoutEmployeeInput>
  }

  export type ProfileDataCreateManyEmployeeInputEnvelope = {
    data: ProfileDataCreateManyEmployeeInput | ProfileDataCreateManyEmployeeInput[]
    skipDuplicates?: boolean
  }

  export type OrganizationUpsertWithoutEmployeesInput = {
    update: XOR<OrganizationUpdateWithoutEmployeesInput, OrganizationUncheckedUpdateWithoutEmployeesInput>
    create: XOR<OrganizationCreateWithoutEmployeesInput, OrganizationUncheckedCreateWithoutEmployeesInput>
    where?: OrganizationWhereInput
  }

  export type OrganizationUpdateToOneWithWhereWithoutEmployeesInput = {
    where?: OrganizationWhereInput
    data: XOR<OrganizationUpdateWithoutEmployeesInput, OrganizationUncheckedUpdateWithoutEmployeesInput>
  }

  export type OrganizationUpdateWithoutEmployeesInput = {
    id?: StringFieldUpdateOperationsInput | string
    name?: StringFieldUpdateOperationsInput | string
    limitsId?: StringFieldUpdateOperationsInput | string
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    users?: UserUpdateManyWithoutOrganizationNestedInput
    managers?: OrganizationManagerUpdateManyWithoutOrganizationNestedInput
    profileData?: ProfileDataUpdateManyWithoutOrganizationNestedInput
    brand?: OrganizationBrandUpdateOneWithoutOrganizationNestedInput
    clientNames?: ClientNameUpdateManyWithoutOrganizationNestedInput
  }

  export type OrganizationUncheckedUpdateWithoutEmployeesInput = {
    id?: StringFieldUpdateOperationsInput | string
    name?: StringFieldUpdateOperationsInput | string
    limitsId?: StringFieldUpdateOperationsInput | string
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    users?: UserUncheckedUpdateManyWithoutOrganizationNestedInput
    managers?: OrganizationManagerUncheckedUpdateManyWithoutOrganizationNestedInput
    profileData?: ProfileDataUncheckedUpdateManyWithoutOrganizationNestedInput
    brand?: OrganizationBrandUncheckedUpdateOneWithoutOrganizationNestedInput
    clientNames?: ClientNameUncheckedUpdateManyWithoutOrganizationNestedInput
  }

  export type UserUpsertWithoutEmployeeInput = {
    update: XOR<UserUpdateWithoutEmployeeInput, UserUncheckedUpdateWithoutEmployeeInput>
    create: XOR<UserCreateWithoutEmployeeInput, UserUncheckedCreateWithoutEmployeeInput>
    where?: UserWhereInput
  }

  export type UserUpdateToOneWithWhereWithoutEmployeeInput = {
    where?: UserWhereInput
    data: XOR<UserUpdateWithoutEmployeeInput, UserUncheckedUpdateWithoutEmployeeInput>
  }

  export type UserUpdateWithoutEmployeeInput = {
    id?: StringFieldUpdateOperationsInput | string
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    deletedAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    sharingBlockedAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    deactivatedAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    organization?: OrganizationUpdateOneWithoutUsersNestedInput
    manager?: OrganizationManagerUpdateOneWithoutUserNestedInput
    profileData?: ProfileDataUpdateManyWithoutCreatedByNestedInput
    jobs?: JobUpdateManyWithoutCreatedByNestedInput
    preferences?: UserPreferencesUpdateOneWithoutUserNestedInput
    resumeLinks?: ResumeLinkUpdateManyWithoutCreatedByNestedInput
  }

  export type UserUncheckedUpdateWithoutEmployeeInput = {
    id?: StringFieldUpdateOperationsInput | string
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    deletedAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    sharingBlockedAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    organizationId?: NullableStringFieldUpdateOperationsInput | string | null
    deactivatedAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    manager?: OrganizationManagerUncheckedUpdateOneWithoutUserNestedInput
    profileData?: ProfileDataUncheckedUpdateManyWithoutCreatedByNestedInput
    jobs?: JobUncheckedUpdateManyWithoutCreatedByNestedInput
    preferences?: UserPreferencesUncheckedUpdateOneWithoutUserNestedInput
    resumeLinks?: ResumeLinkUncheckedUpdateManyWithoutCreatedByNestedInput
  }

  export type ProfileDataUpsertWithWhereUniqueWithoutEmployeeInput = {
    where: ProfileDataWhereUniqueInput
    update: XOR<ProfileDataUpdateWithoutEmployeeInput, ProfileDataUncheckedUpdateWithoutEmployeeInput>
    create: XOR<ProfileDataCreateWithoutEmployeeInput, ProfileDataUncheckedCreateWithoutEmployeeInput>
  }

  export type ProfileDataUpdateWithWhereUniqueWithoutEmployeeInput = {
    where: ProfileDataWhereUniqueInput
    data: XOR<ProfileDataUpdateWithoutEmployeeInput, ProfileDataUncheckedUpdateWithoutEmployeeInput>
  }

  export type ProfileDataUpdateManyWithWhereWithoutEmployeeInput = {
    where: ProfileDataScalarWhereInput
    data: XOR<ProfileDataUpdateManyMutationInput, ProfileDataUncheckedUpdateManyWithoutEmployeeInput>
  }

  export type UserCreateWithoutManagerInput = {
    id: string
    createdAt?: Date | string
    deletedAt?: Date | string | null
    sharingBlockedAt?: Date | string | null
    deactivatedAt?: Date | string | null
    organization?: OrganizationCreateNestedOneWithoutUsersInput
    employee?: EmployeeCreateNestedOneWithoutUserInput
    profileData?: ProfileDataCreateNestedManyWithoutCreatedByInput
    jobs?: JobCreateNestedManyWithoutCreatedByInput
    preferences?: UserPreferencesCreateNestedOneWithoutUserInput
    resumeLinks?: ResumeLinkCreateNestedManyWithoutCreatedByInput
  }

  export type UserUncheckedCreateWithoutManagerInput = {
    id: string
    createdAt?: Date | string
    deletedAt?: Date | string | null
    sharingBlockedAt?: Date | string | null
    organizationId?: string | null
    deactivatedAt?: Date | string | null
    employee?: EmployeeUncheckedCreateNestedOneWithoutUserInput
    profileData?: ProfileDataUncheckedCreateNestedManyWithoutCreatedByInput
    jobs?: JobUncheckedCreateNestedManyWithoutCreatedByInput
    preferences?: UserPreferencesUncheckedCreateNestedOneWithoutUserInput
    resumeLinks?: ResumeLinkUncheckedCreateNestedManyWithoutCreatedByInput
  }

  export type UserCreateOrConnectWithoutManagerInput = {
    where: UserWhereUniqueInput
    create: XOR<UserCreateWithoutManagerInput, UserUncheckedCreateWithoutManagerInput>
  }

  export type OrganizationCreateWithoutManagersInput = {
    id?: string
    name: string
    limitsId: string
    createdAt?: Date | string
    users?: UserCreateNestedManyWithoutOrganizationInput
    employees?: EmployeeCreateNestedManyWithoutOrganizationInput
    profileData?: ProfileDataCreateNestedManyWithoutOrganizationInput
    brand?: OrganizationBrandCreateNestedOneWithoutOrganizationInput
    clientNames?: ClientNameCreateNestedManyWithoutOrganizationInput
  }

  export type OrganizationUncheckedCreateWithoutManagersInput = {
    id?: string
    name: string
    limitsId: string
    createdAt?: Date | string
    users?: UserUncheckedCreateNestedManyWithoutOrganizationInput
    employees?: EmployeeUncheckedCreateNestedManyWithoutOrganizationInput
    profileData?: ProfileDataUncheckedCreateNestedManyWithoutOrganizationInput
    brand?: OrganizationBrandUncheckedCreateNestedOneWithoutOrganizationInput
    clientNames?: ClientNameUncheckedCreateNestedManyWithoutOrganizationInput
  }

  export type OrganizationCreateOrConnectWithoutManagersInput = {
    where: OrganizationWhereUniqueInput
    create: XOR<OrganizationCreateWithoutManagersInput, OrganizationUncheckedCreateWithoutManagersInput>
  }

  export type UserUpsertWithoutManagerInput = {
    update: XOR<UserUpdateWithoutManagerInput, UserUncheckedUpdateWithoutManagerInput>
    create: XOR<UserCreateWithoutManagerInput, UserUncheckedCreateWithoutManagerInput>
    where?: UserWhereInput
  }

  export type UserUpdateToOneWithWhereWithoutManagerInput = {
    where?: UserWhereInput
    data: XOR<UserUpdateWithoutManagerInput, UserUncheckedUpdateWithoutManagerInput>
  }

  export type UserUpdateWithoutManagerInput = {
    id?: StringFieldUpdateOperationsInput | string
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    deletedAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    sharingBlockedAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    deactivatedAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    organization?: OrganizationUpdateOneWithoutUsersNestedInput
    employee?: EmployeeUpdateOneWithoutUserNestedInput
    profileData?: ProfileDataUpdateManyWithoutCreatedByNestedInput
    jobs?: JobUpdateManyWithoutCreatedByNestedInput
    preferences?: UserPreferencesUpdateOneWithoutUserNestedInput
    resumeLinks?: ResumeLinkUpdateManyWithoutCreatedByNestedInput
  }

  export type UserUncheckedUpdateWithoutManagerInput = {
    id?: StringFieldUpdateOperationsInput | string
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    deletedAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    sharingBlockedAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    organizationId?: NullableStringFieldUpdateOperationsInput | string | null
    deactivatedAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    employee?: EmployeeUncheckedUpdateOneWithoutUserNestedInput
    profileData?: ProfileDataUncheckedUpdateManyWithoutCreatedByNestedInput
    jobs?: JobUncheckedUpdateManyWithoutCreatedByNestedInput
    preferences?: UserPreferencesUncheckedUpdateOneWithoutUserNestedInput
    resumeLinks?: ResumeLinkUncheckedUpdateManyWithoutCreatedByNestedInput
  }

  export type OrganizationUpsertWithoutManagersInput = {
    update: XOR<OrganizationUpdateWithoutManagersInput, OrganizationUncheckedUpdateWithoutManagersInput>
    create: XOR<OrganizationCreateWithoutManagersInput, OrganizationUncheckedCreateWithoutManagersInput>
    where?: OrganizationWhereInput
  }

  export type OrganizationUpdateToOneWithWhereWithoutManagersInput = {
    where?: OrganizationWhereInput
    data: XOR<OrganizationUpdateWithoutManagersInput, OrganizationUncheckedUpdateWithoutManagersInput>
  }

  export type OrganizationUpdateWithoutManagersInput = {
    id?: StringFieldUpdateOperationsInput | string
    name?: StringFieldUpdateOperationsInput | string
    limitsId?: StringFieldUpdateOperationsInput | string
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    users?: UserUpdateManyWithoutOrganizationNestedInput
    employees?: EmployeeUpdateManyWithoutOrganizationNestedInput
    profileData?: ProfileDataUpdateManyWithoutOrganizationNestedInput
    brand?: OrganizationBrandUpdateOneWithoutOrganizationNestedInput
    clientNames?: ClientNameUpdateManyWithoutOrganizationNestedInput
  }

  export type OrganizationUncheckedUpdateWithoutManagersInput = {
    id?: StringFieldUpdateOperationsInput | string
    name?: StringFieldUpdateOperationsInput | string
    limitsId?: StringFieldUpdateOperationsInput | string
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    users?: UserUncheckedUpdateManyWithoutOrganizationNestedInput
    employees?: EmployeeUncheckedUpdateManyWithoutOrganizationNestedInput
    profileData?: ProfileDataUncheckedUpdateManyWithoutOrganizationNestedInput
    brand?: OrganizationBrandUncheckedUpdateOneWithoutOrganizationNestedInput
    clientNames?: ClientNameUncheckedUpdateManyWithoutOrganizationNestedInput
  }

  export type UserCreateWithoutPreferencesInput = {
    id: string
    createdAt?: Date | string
    deletedAt?: Date | string | null
    sharingBlockedAt?: Date | string | null
    deactivatedAt?: Date | string | null
    organization?: OrganizationCreateNestedOneWithoutUsersInput
    employee?: EmployeeCreateNestedOneWithoutUserInput
    manager?: OrganizationManagerCreateNestedOneWithoutUserInput
    profileData?: ProfileDataCreateNestedManyWithoutCreatedByInput
    jobs?: JobCreateNestedManyWithoutCreatedByInput
    resumeLinks?: ResumeLinkCreateNestedManyWithoutCreatedByInput
  }

  export type UserUncheckedCreateWithoutPreferencesInput = {
    id: string
    createdAt?: Date | string
    deletedAt?: Date | string | null
    sharingBlockedAt?: Date | string | null
    organizationId?: string | null
    deactivatedAt?: Date | string | null
    employee?: EmployeeUncheckedCreateNestedOneWithoutUserInput
    manager?: OrganizationManagerUncheckedCreateNestedOneWithoutUserInput
    profileData?: ProfileDataUncheckedCreateNestedManyWithoutCreatedByInput
    jobs?: JobUncheckedCreateNestedManyWithoutCreatedByInput
    resumeLinks?: ResumeLinkUncheckedCreateNestedManyWithoutCreatedByInput
  }

  export type UserCreateOrConnectWithoutPreferencesInput = {
    where: UserWhereUniqueInput
    create: XOR<UserCreateWithoutPreferencesInput, UserUncheckedCreateWithoutPreferencesInput>
  }

  export type UserUpsertWithoutPreferencesInput = {
    update: XOR<UserUpdateWithoutPreferencesInput, UserUncheckedUpdateWithoutPreferencesInput>
    create: XOR<UserCreateWithoutPreferencesInput, UserUncheckedCreateWithoutPreferencesInput>
    where?: UserWhereInput
  }

  export type UserUpdateToOneWithWhereWithoutPreferencesInput = {
    where?: UserWhereInput
    data: XOR<UserUpdateWithoutPreferencesInput, UserUncheckedUpdateWithoutPreferencesInput>
  }

  export type UserUpdateWithoutPreferencesInput = {
    id?: StringFieldUpdateOperationsInput | string
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    deletedAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    sharingBlockedAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    deactivatedAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    organization?: OrganizationUpdateOneWithoutUsersNestedInput
    employee?: EmployeeUpdateOneWithoutUserNestedInput
    manager?: OrganizationManagerUpdateOneWithoutUserNestedInput
    profileData?: ProfileDataUpdateManyWithoutCreatedByNestedInput
    jobs?: JobUpdateManyWithoutCreatedByNestedInput
    resumeLinks?: ResumeLinkUpdateManyWithoutCreatedByNestedInput
  }

  export type UserUncheckedUpdateWithoutPreferencesInput = {
    id?: StringFieldUpdateOperationsInput | string
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    deletedAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    sharingBlockedAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    organizationId?: NullableStringFieldUpdateOperationsInput | string | null
    deactivatedAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    employee?: EmployeeUncheckedUpdateOneWithoutUserNestedInput
    manager?: OrganizationManagerUncheckedUpdateOneWithoutUserNestedInput
    profileData?: ProfileDataUncheckedUpdateManyWithoutCreatedByNestedInput
    jobs?: JobUncheckedUpdateManyWithoutCreatedByNestedInput
    resumeLinks?: ResumeLinkUncheckedUpdateManyWithoutCreatedByNestedInput
  }

  export type UserCreateWithoutProfileDataInput = {
    id: string
    createdAt?: Date | string
    deletedAt?: Date | string | null
    sharingBlockedAt?: Date | string | null
    deactivatedAt?: Date | string | null
    organization?: OrganizationCreateNestedOneWithoutUsersInput
    employee?: EmployeeCreateNestedOneWithoutUserInput
    manager?: OrganizationManagerCreateNestedOneWithoutUserInput
    jobs?: JobCreateNestedManyWithoutCreatedByInput
    preferences?: UserPreferencesCreateNestedOneWithoutUserInput
    resumeLinks?: ResumeLinkCreateNestedManyWithoutCreatedByInput
  }

  export type UserUncheckedCreateWithoutProfileDataInput = {
    id: string
    createdAt?: Date | string
    deletedAt?: Date | string | null
    sharingBlockedAt?: Date | string | null
    organizationId?: string | null
    deactivatedAt?: Date | string | null
    employee?: EmployeeUncheckedCreateNestedOneWithoutUserInput
    manager?: OrganizationManagerUncheckedCreateNestedOneWithoutUserInput
    jobs?: JobUncheckedCreateNestedManyWithoutCreatedByInput
    preferences?: UserPreferencesUncheckedCreateNestedOneWithoutUserInput
    resumeLinks?: ResumeLinkUncheckedCreateNestedManyWithoutCreatedByInput
  }

  export type UserCreateOrConnectWithoutProfileDataInput = {
    where: UserWhereUniqueInput
    create: XOR<UserCreateWithoutProfileDataInput, UserUncheckedCreateWithoutProfileDataInput>
  }

  export type OrganizationCreateWithoutProfileDataInput = {
    id?: string
    name: string
    limitsId: string
    createdAt?: Date | string
    users?: UserCreateNestedManyWithoutOrganizationInput
    managers?: OrganizationManagerCreateNestedManyWithoutOrganizationInput
    employees?: EmployeeCreateNestedManyWithoutOrganizationInput
    brand?: OrganizationBrandCreateNestedOneWithoutOrganizationInput
    clientNames?: ClientNameCreateNestedManyWithoutOrganizationInput
  }

  export type OrganizationUncheckedCreateWithoutProfileDataInput = {
    id?: string
    name: string
    limitsId: string
    createdAt?: Date | string
    users?: UserUncheckedCreateNestedManyWithoutOrganizationInput
    managers?: OrganizationManagerUncheckedCreateNestedManyWithoutOrganizationInput
    employees?: EmployeeUncheckedCreateNestedManyWithoutOrganizationInput
    brand?: OrganizationBrandUncheckedCreateNestedOneWithoutOrganizationInput
    clientNames?: ClientNameUncheckedCreateNestedManyWithoutOrganizationInput
  }

  export type OrganizationCreateOrConnectWithoutProfileDataInput = {
    where: OrganizationWhereUniqueInput
    create: XOR<OrganizationCreateWithoutProfileDataInput, OrganizationUncheckedCreateWithoutProfileDataInput>
  }

  export type EmployeeCreateWithoutProfileDataInput = {
    id?: string
    fullName: string
    email?: string | null
    createdAt?: Date | string
    organization: OrganizationCreateNestedOneWithoutEmployeesInput
    user?: UserCreateNestedOneWithoutEmployeeInput
  }

  export type EmployeeUncheckedCreateWithoutProfileDataInput = {
    id?: string
    organizationId: string
    fullName: string
    email?: string | null
    userId?: string | null
    createdAt?: Date | string
  }

  export type EmployeeCreateOrConnectWithoutProfileDataInput = {
    where: EmployeeWhereUniqueInput
    create: XOR<EmployeeCreateWithoutProfileDataInput, EmployeeUncheckedCreateWithoutProfileDataInput>
  }

  export type ResumeLinkCreateWithoutProfileDataInput = {
    id?: string
    code: string
    hidden?: ResumeLinkCreatehiddenInput | string[]
    anonymous?: boolean
    alias?: string
    access: $Enums.LinkAccess
    templateId: string
    settings?: JsonNullValueInput | InputJsonValue
    createdAt?: Date | string
    updatedAt?: Date | string
    createdBy: UserCreateNestedOneWithoutResumeLinksInput
    tickets?: PageTicketCreateNestedManyWithoutLinkInput
    jobs?: JobCreateNestedManyWithoutLinkInput
  }

  export type ResumeLinkUncheckedCreateWithoutProfileDataInput = {
    id?: string
    code: string
    hidden?: ResumeLinkCreatehiddenInput | string[]
    anonymous?: boolean
    alias?: string
    access: $Enums.LinkAccess
    templateId: string
    settings?: JsonNullValueInput | InputJsonValue
    createdById: string
    createdAt?: Date | string
    updatedAt?: Date | string
    tickets?: PageTicketUncheckedCreateNestedManyWithoutLinkInput
    jobs?: JobUncheckedCreateNestedManyWithoutLinkInput
  }

  export type ResumeLinkCreateOrConnectWithoutProfileDataInput = {
    where: ResumeLinkWhereUniqueInput
    create: XOR<ResumeLinkCreateWithoutProfileDataInput, ResumeLinkUncheckedCreateWithoutProfileDataInput>
  }

  export type ResumeLinkCreateManyProfileDataInputEnvelope = {
    data: ResumeLinkCreateManyProfileDataInput | ResumeLinkCreateManyProfileDataInput[]
    skipDuplicates?: boolean
  }

  export type JobCreateWithoutProfileInput = {
    id?: string
    type: $Enums.JobType
    status?: $Enums.JobStatus
    fileName: string
    file?: Bytes | null
    input?: NullableJsonNullValueInput | InputJsonValue
    result?: NullableJsonNullValueInput | InputJsonValue
    pdf?: Bytes | null
    problem?: string | null
    usePeriodStart: Date | string
    limitsId?: string | null
    attempts?: number
    lockedUntil?: Date | string | null
    keptUntil?: Date | string | null
    page?: string | null
    createdAt?: Date | string
    finishedAt?: Date | string | null
    usedAt?: Date | string | null
    createdBy: UserCreateNestedOneWithoutJobsInput
    link?: ResumeLinkCreateNestedOneWithoutJobsInput
  }

  export type JobUncheckedCreateWithoutProfileInput = {
    id?: string
    type: $Enums.JobType
    status?: $Enums.JobStatus
    fileName: string
    file?: Bytes | null
    input?: NullableJsonNullValueInput | InputJsonValue
    result?: NullableJsonNullValueInput | InputJsonValue
    pdf?: Bytes | null
    problem?: string | null
    usePeriodStart: Date | string
    limitsId?: string | null
    attempts?: number
    lockedUntil?: Date | string | null
    keptUntil?: Date | string | null
    linkId?: string | null
    page?: string | null
    createdById: string
    createdAt?: Date | string
    finishedAt?: Date | string | null
    usedAt?: Date | string | null
  }

  export type JobCreateOrConnectWithoutProfileInput = {
    where: JobWhereUniqueInput
    create: XOR<JobCreateWithoutProfileInput, JobUncheckedCreateWithoutProfileInput>
  }

  export type JobCreateManyProfileInputEnvelope = {
    data: JobCreateManyProfileInput | JobCreateManyProfileInput[]
    skipDuplicates?: boolean
  }

  export type UserUpsertWithoutProfileDataInput = {
    update: XOR<UserUpdateWithoutProfileDataInput, UserUncheckedUpdateWithoutProfileDataInput>
    create: XOR<UserCreateWithoutProfileDataInput, UserUncheckedCreateWithoutProfileDataInput>
    where?: UserWhereInput
  }

  export type UserUpdateToOneWithWhereWithoutProfileDataInput = {
    where?: UserWhereInput
    data: XOR<UserUpdateWithoutProfileDataInput, UserUncheckedUpdateWithoutProfileDataInput>
  }

  export type UserUpdateWithoutProfileDataInput = {
    id?: StringFieldUpdateOperationsInput | string
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    deletedAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    sharingBlockedAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    deactivatedAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    organization?: OrganizationUpdateOneWithoutUsersNestedInput
    employee?: EmployeeUpdateOneWithoutUserNestedInput
    manager?: OrganizationManagerUpdateOneWithoutUserNestedInput
    jobs?: JobUpdateManyWithoutCreatedByNestedInput
    preferences?: UserPreferencesUpdateOneWithoutUserNestedInput
    resumeLinks?: ResumeLinkUpdateManyWithoutCreatedByNestedInput
  }

  export type UserUncheckedUpdateWithoutProfileDataInput = {
    id?: StringFieldUpdateOperationsInput | string
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    deletedAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    sharingBlockedAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    organizationId?: NullableStringFieldUpdateOperationsInput | string | null
    deactivatedAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    employee?: EmployeeUncheckedUpdateOneWithoutUserNestedInput
    manager?: OrganizationManagerUncheckedUpdateOneWithoutUserNestedInput
    jobs?: JobUncheckedUpdateManyWithoutCreatedByNestedInput
    preferences?: UserPreferencesUncheckedUpdateOneWithoutUserNestedInput
    resumeLinks?: ResumeLinkUncheckedUpdateManyWithoutCreatedByNestedInput
  }

  export type OrganizationUpsertWithoutProfileDataInput = {
    update: XOR<OrganizationUpdateWithoutProfileDataInput, OrganizationUncheckedUpdateWithoutProfileDataInput>
    create: XOR<OrganizationCreateWithoutProfileDataInput, OrganizationUncheckedCreateWithoutProfileDataInput>
    where?: OrganizationWhereInput
  }

  export type OrganizationUpdateToOneWithWhereWithoutProfileDataInput = {
    where?: OrganizationWhereInput
    data: XOR<OrganizationUpdateWithoutProfileDataInput, OrganizationUncheckedUpdateWithoutProfileDataInput>
  }

  export type OrganizationUpdateWithoutProfileDataInput = {
    id?: StringFieldUpdateOperationsInput | string
    name?: StringFieldUpdateOperationsInput | string
    limitsId?: StringFieldUpdateOperationsInput | string
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    users?: UserUpdateManyWithoutOrganizationNestedInput
    managers?: OrganizationManagerUpdateManyWithoutOrganizationNestedInput
    employees?: EmployeeUpdateManyWithoutOrganizationNestedInput
    brand?: OrganizationBrandUpdateOneWithoutOrganizationNestedInput
    clientNames?: ClientNameUpdateManyWithoutOrganizationNestedInput
  }

  export type OrganizationUncheckedUpdateWithoutProfileDataInput = {
    id?: StringFieldUpdateOperationsInput | string
    name?: StringFieldUpdateOperationsInput | string
    limitsId?: StringFieldUpdateOperationsInput | string
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    users?: UserUncheckedUpdateManyWithoutOrganizationNestedInput
    managers?: OrganizationManagerUncheckedUpdateManyWithoutOrganizationNestedInput
    employees?: EmployeeUncheckedUpdateManyWithoutOrganizationNestedInput
    brand?: OrganizationBrandUncheckedUpdateOneWithoutOrganizationNestedInput
    clientNames?: ClientNameUncheckedUpdateManyWithoutOrganizationNestedInput
  }

  export type EmployeeUpsertWithoutProfileDataInput = {
    update: XOR<EmployeeUpdateWithoutProfileDataInput, EmployeeUncheckedUpdateWithoutProfileDataInput>
    create: XOR<EmployeeCreateWithoutProfileDataInput, EmployeeUncheckedCreateWithoutProfileDataInput>
    where?: EmployeeWhereInput
  }

  export type EmployeeUpdateToOneWithWhereWithoutProfileDataInput = {
    where?: EmployeeWhereInput
    data: XOR<EmployeeUpdateWithoutProfileDataInput, EmployeeUncheckedUpdateWithoutProfileDataInput>
  }

  export type EmployeeUpdateWithoutProfileDataInput = {
    id?: StringFieldUpdateOperationsInput | string
    fullName?: StringFieldUpdateOperationsInput | string
    email?: NullableStringFieldUpdateOperationsInput | string | null
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    organization?: OrganizationUpdateOneRequiredWithoutEmployeesNestedInput
    user?: UserUpdateOneWithoutEmployeeNestedInput
  }

  export type EmployeeUncheckedUpdateWithoutProfileDataInput = {
    id?: StringFieldUpdateOperationsInput | string
    organizationId?: StringFieldUpdateOperationsInput | string
    fullName?: StringFieldUpdateOperationsInput | string
    email?: NullableStringFieldUpdateOperationsInput | string | null
    userId?: NullableStringFieldUpdateOperationsInput | string | null
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type ResumeLinkUpsertWithWhereUniqueWithoutProfileDataInput = {
    where: ResumeLinkWhereUniqueInput
    update: XOR<ResumeLinkUpdateWithoutProfileDataInput, ResumeLinkUncheckedUpdateWithoutProfileDataInput>
    create: XOR<ResumeLinkCreateWithoutProfileDataInput, ResumeLinkUncheckedCreateWithoutProfileDataInput>
  }

  export type ResumeLinkUpdateWithWhereUniqueWithoutProfileDataInput = {
    where: ResumeLinkWhereUniqueInput
    data: XOR<ResumeLinkUpdateWithoutProfileDataInput, ResumeLinkUncheckedUpdateWithoutProfileDataInput>
  }

  export type ResumeLinkUpdateManyWithWhereWithoutProfileDataInput = {
    where: ResumeLinkScalarWhereInput
    data: XOR<ResumeLinkUpdateManyMutationInput, ResumeLinkUncheckedUpdateManyWithoutProfileDataInput>
  }

  export type JobUpsertWithWhereUniqueWithoutProfileInput = {
    where: JobWhereUniqueInput
    update: XOR<JobUpdateWithoutProfileInput, JobUncheckedUpdateWithoutProfileInput>
    create: XOR<JobCreateWithoutProfileInput, JobUncheckedCreateWithoutProfileInput>
  }

  export type JobUpdateWithWhereUniqueWithoutProfileInput = {
    where: JobWhereUniqueInput
    data: XOR<JobUpdateWithoutProfileInput, JobUncheckedUpdateWithoutProfileInput>
  }

  export type JobUpdateManyWithWhereWithoutProfileInput = {
    where: JobScalarWhereInput
    data: XOR<JobUpdateManyMutationInput, JobUncheckedUpdateManyWithoutProfileInput>
  }

  export type UserCreateWithoutResumeLinksInput = {
    id: string
    createdAt?: Date | string
    deletedAt?: Date | string | null
    sharingBlockedAt?: Date | string | null
    deactivatedAt?: Date | string | null
    organization?: OrganizationCreateNestedOneWithoutUsersInput
    employee?: EmployeeCreateNestedOneWithoutUserInput
    manager?: OrganizationManagerCreateNestedOneWithoutUserInput
    profileData?: ProfileDataCreateNestedManyWithoutCreatedByInput
    jobs?: JobCreateNestedManyWithoutCreatedByInput
    preferences?: UserPreferencesCreateNestedOneWithoutUserInput
  }

  export type UserUncheckedCreateWithoutResumeLinksInput = {
    id: string
    createdAt?: Date | string
    deletedAt?: Date | string | null
    sharingBlockedAt?: Date | string | null
    organizationId?: string | null
    deactivatedAt?: Date | string | null
    employee?: EmployeeUncheckedCreateNestedOneWithoutUserInput
    manager?: OrganizationManagerUncheckedCreateNestedOneWithoutUserInput
    profileData?: ProfileDataUncheckedCreateNestedManyWithoutCreatedByInput
    jobs?: JobUncheckedCreateNestedManyWithoutCreatedByInput
    preferences?: UserPreferencesUncheckedCreateNestedOneWithoutUserInput
  }

  export type UserCreateOrConnectWithoutResumeLinksInput = {
    where: UserWhereUniqueInput
    create: XOR<UserCreateWithoutResumeLinksInput, UserUncheckedCreateWithoutResumeLinksInput>
  }

  export type ProfileDataCreateWithoutLinksInput = {
    id?: string
    title: string
    project?: string
    content: JsonNullValueInput | InputJsonValue
    visibility?: $Enums.ProfileVisibility
    createdAt?: Date | string
    updatedAt?: Date | string
    createdBy: UserCreateNestedOneWithoutProfileDataInput
    organization?: OrganizationCreateNestedOneWithoutProfileDataInput
    employee?: EmployeeCreateNestedOneWithoutProfileDataInput
    jobs?: JobCreateNestedManyWithoutProfileInput
  }

  export type ProfileDataUncheckedCreateWithoutLinksInput = {
    id?: string
    title: string
    project?: string
    content: JsonNullValueInput | InputJsonValue
    createdById: string
    organizationId?: string | null
    employeeId?: string | null
    visibility?: $Enums.ProfileVisibility
    createdAt?: Date | string
    updatedAt?: Date | string
    jobs?: JobUncheckedCreateNestedManyWithoutProfileInput
  }

  export type ProfileDataCreateOrConnectWithoutLinksInput = {
    where: ProfileDataWhereUniqueInput
    create: XOR<ProfileDataCreateWithoutLinksInput, ProfileDataUncheckedCreateWithoutLinksInput>
  }

  export type PageTicketCreateWithoutLinkInput = {
    id: string
    page: string
    request: string
    createdAt: Date | string
    keptUntil: Date | string
    lockedUntil?: Date | string | null
  }

  export type PageTicketUncheckedCreateWithoutLinkInput = {
    id: string
    page: string
    request: string
    createdAt: Date | string
    keptUntil: Date | string
    lockedUntil?: Date | string | null
  }

  export type PageTicketCreateOrConnectWithoutLinkInput = {
    where: PageTicketWhereUniqueInput
    create: XOR<PageTicketCreateWithoutLinkInput, PageTicketUncheckedCreateWithoutLinkInput>
  }

  export type PageTicketCreateManyLinkInputEnvelope = {
    data: PageTicketCreateManyLinkInput | PageTicketCreateManyLinkInput[]
    skipDuplicates?: boolean
  }

  export type JobCreateWithoutLinkInput = {
    id?: string
    type: $Enums.JobType
    status?: $Enums.JobStatus
    fileName: string
    file?: Bytes | null
    input?: NullableJsonNullValueInput | InputJsonValue
    result?: NullableJsonNullValueInput | InputJsonValue
    pdf?: Bytes | null
    problem?: string | null
    usePeriodStart: Date | string
    limitsId?: string | null
    attempts?: number
    lockedUntil?: Date | string | null
    keptUntil?: Date | string | null
    page?: string | null
    createdAt?: Date | string
    finishedAt?: Date | string | null
    usedAt?: Date | string | null
    createdBy: UserCreateNestedOneWithoutJobsInput
    profile?: ProfileDataCreateNestedOneWithoutJobsInput
  }

  export type JobUncheckedCreateWithoutLinkInput = {
    id?: string
    type: $Enums.JobType
    status?: $Enums.JobStatus
    fileName: string
    file?: Bytes | null
    input?: NullableJsonNullValueInput | InputJsonValue
    result?: NullableJsonNullValueInput | InputJsonValue
    pdf?: Bytes | null
    problem?: string | null
    usePeriodStart: Date | string
    limitsId?: string | null
    attempts?: number
    lockedUntil?: Date | string | null
    keptUntil?: Date | string | null
    page?: string | null
    profileDataId?: string | null
    createdById: string
    createdAt?: Date | string
    finishedAt?: Date | string | null
    usedAt?: Date | string | null
  }

  export type JobCreateOrConnectWithoutLinkInput = {
    where: JobWhereUniqueInput
    create: XOR<JobCreateWithoutLinkInput, JobUncheckedCreateWithoutLinkInput>
  }

  export type JobCreateManyLinkInputEnvelope = {
    data: JobCreateManyLinkInput | JobCreateManyLinkInput[]
    skipDuplicates?: boolean
  }

  export type UserUpsertWithoutResumeLinksInput = {
    update: XOR<UserUpdateWithoutResumeLinksInput, UserUncheckedUpdateWithoutResumeLinksInput>
    create: XOR<UserCreateWithoutResumeLinksInput, UserUncheckedCreateWithoutResumeLinksInput>
    where?: UserWhereInput
  }

  export type UserUpdateToOneWithWhereWithoutResumeLinksInput = {
    where?: UserWhereInput
    data: XOR<UserUpdateWithoutResumeLinksInput, UserUncheckedUpdateWithoutResumeLinksInput>
  }

  export type UserUpdateWithoutResumeLinksInput = {
    id?: StringFieldUpdateOperationsInput | string
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    deletedAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    sharingBlockedAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    deactivatedAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    organization?: OrganizationUpdateOneWithoutUsersNestedInput
    employee?: EmployeeUpdateOneWithoutUserNestedInput
    manager?: OrganizationManagerUpdateOneWithoutUserNestedInput
    profileData?: ProfileDataUpdateManyWithoutCreatedByNestedInput
    jobs?: JobUpdateManyWithoutCreatedByNestedInput
    preferences?: UserPreferencesUpdateOneWithoutUserNestedInput
  }

  export type UserUncheckedUpdateWithoutResumeLinksInput = {
    id?: StringFieldUpdateOperationsInput | string
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    deletedAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    sharingBlockedAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    organizationId?: NullableStringFieldUpdateOperationsInput | string | null
    deactivatedAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    employee?: EmployeeUncheckedUpdateOneWithoutUserNestedInput
    manager?: OrganizationManagerUncheckedUpdateOneWithoutUserNestedInput
    profileData?: ProfileDataUncheckedUpdateManyWithoutCreatedByNestedInput
    jobs?: JobUncheckedUpdateManyWithoutCreatedByNestedInput
    preferences?: UserPreferencesUncheckedUpdateOneWithoutUserNestedInput
  }

  export type ProfileDataUpsertWithoutLinksInput = {
    update: XOR<ProfileDataUpdateWithoutLinksInput, ProfileDataUncheckedUpdateWithoutLinksInput>
    create: XOR<ProfileDataCreateWithoutLinksInput, ProfileDataUncheckedCreateWithoutLinksInput>
    where?: ProfileDataWhereInput
  }

  export type ProfileDataUpdateToOneWithWhereWithoutLinksInput = {
    where?: ProfileDataWhereInput
    data: XOR<ProfileDataUpdateWithoutLinksInput, ProfileDataUncheckedUpdateWithoutLinksInput>
  }

  export type ProfileDataUpdateWithoutLinksInput = {
    id?: StringFieldUpdateOperationsInput | string
    title?: StringFieldUpdateOperationsInput | string
    project?: StringFieldUpdateOperationsInput | string
    content?: JsonNullValueInput | InputJsonValue
    visibility?: EnumProfileVisibilityFieldUpdateOperationsInput | $Enums.ProfileVisibility
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
    createdBy?: UserUpdateOneRequiredWithoutProfileDataNestedInput
    organization?: OrganizationUpdateOneWithoutProfileDataNestedInput
    employee?: EmployeeUpdateOneWithoutProfileDataNestedInput
    jobs?: JobUpdateManyWithoutProfileNestedInput
  }

  export type ProfileDataUncheckedUpdateWithoutLinksInput = {
    id?: StringFieldUpdateOperationsInput | string
    title?: StringFieldUpdateOperationsInput | string
    project?: StringFieldUpdateOperationsInput | string
    content?: JsonNullValueInput | InputJsonValue
    createdById?: StringFieldUpdateOperationsInput | string
    organizationId?: NullableStringFieldUpdateOperationsInput | string | null
    employeeId?: NullableStringFieldUpdateOperationsInput | string | null
    visibility?: EnumProfileVisibilityFieldUpdateOperationsInput | $Enums.ProfileVisibility
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
    jobs?: JobUncheckedUpdateManyWithoutProfileNestedInput
  }

  export type PageTicketUpsertWithWhereUniqueWithoutLinkInput = {
    where: PageTicketWhereUniqueInput
    update: XOR<PageTicketUpdateWithoutLinkInput, PageTicketUncheckedUpdateWithoutLinkInput>
    create: XOR<PageTicketCreateWithoutLinkInput, PageTicketUncheckedCreateWithoutLinkInput>
  }

  export type PageTicketUpdateWithWhereUniqueWithoutLinkInput = {
    where: PageTicketWhereUniqueInput
    data: XOR<PageTicketUpdateWithoutLinkInput, PageTicketUncheckedUpdateWithoutLinkInput>
  }

  export type PageTicketUpdateManyWithWhereWithoutLinkInput = {
    where: PageTicketScalarWhereInput
    data: XOR<PageTicketUpdateManyMutationInput, PageTicketUncheckedUpdateManyWithoutLinkInput>
  }

  export type PageTicketScalarWhereInput = {
    AND?: PageTicketScalarWhereInput | PageTicketScalarWhereInput[]
    OR?: PageTicketScalarWhereInput[]
    NOT?: PageTicketScalarWhereInput | PageTicketScalarWhereInput[]
    id?: StringFilter<"PageTicket"> | string
    linkId?: StringFilter<"PageTicket"> | string
    page?: StringFilter<"PageTicket"> | string
    request?: StringFilter<"PageTicket"> | string
    createdAt?: DateTimeFilter<"PageTicket"> | Date | string
    keptUntil?: DateTimeFilter<"PageTicket"> | Date | string
    lockedUntil?: DateTimeNullableFilter<"PageTicket"> | Date | string | null
  }

  export type JobUpsertWithWhereUniqueWithoutLinkInput = {
    where: JobWhereUniqueInput
    update: XOR<JobUpdateWithoutLinkInput, JobUncheckedUpdateWithoutLinkInput>
    create: XOR<JobCreateWithoutLinkInput, JobUncheckedCreateWithoutLinkInput>
  }

  export type JobUpdateWithWhereUniqueWithoutLinkInput = {
    where: JobWhereUniqueInput
    data: XOR<JobUpdateWithoutLinkInput, JobUncheckedUpdateWithoutLinkInput>
  }

  export type JobUpdateManyWithWhereWithoutLinkInput = {
    where: JobScalarWhereInput
    data: XOR<JobUpdateManyMutationInput, JobUncheckedUpdateManyWithoutLinkInput>
  }

  export type ResumeLinkCreateWithoutTicketsInput = {
    id?: string
    code: string
    hidden?: ResumeLinkCreatehiddenInput | string[]
    anonymous?: boolean
    alias?: string
    access: $Enums.LinkAccess
    templateId: string
    settings?: JsonNullValueInput | InputJsonValue
    createdAt?: Date | string
    updatedAt?: Date | string
    createdBy: UserCreateNestedOneWithoutResumeLinksInput
    profileData: ProfileDataCreateNestedOneWithoutLinksInput
    jobs?: JobCreateNestedManyWithoutLinkInput
  }

  export type ResumeLinkUncheckedCreateWithoutTicketsInput = {
    id?: string
    code: string
    profileDataId: string
    hidden?: ResumeLinkCreatehiddenInput | string[]
    anonymous?: boolean
    alias?: string
    access: $Enums.LinkAccess
    templateId: string
    settings?: JsonNullValueInput | InputJsonValue
    createdById: string
    createdAt?: Date | string
    updatedAt?: Date | string
    jobs?: JobUncheckedCreateNestedManyWithoutLinkInput
  }

  export type ResumeLinkCreateOrConnectWithoutTicketsInput = {
    where: ResumeLinkWhereUniqueInput
    create: XOR<ResumeLinkCreateWithoutTicketsInput, ResumeLinkUncheckedCreateWithoutTicketsInput>
  }

  export type ResumeLinkUpsertWithoutTicketsInput = {
    update: XOR<ResumeLinkUpdateWithoutTicketsInput, ResumeLinkUncheckedUpdateWithoutTicketsInput>
    create: XOR<ResumeLinkCreateWithoutTicketsInput, ResumeLinkUncheckedCreateWithoutTicketsInput>
    where?: ResumeLinkWhereInput
  }

  export type ResumeLinkUpdateToOneWithWhereWithoutTicketsInput = {
    where?: ResumeLinkWhereInput
    data: XOR<ResumeLinkUpdateWithoutTicketsInput, ResumeLinkUncheckedUpdateWithoutTicketsInput>
  }

  export type ResumeLinkUpdateWithoutTicketsInput = {
    id?: StringFieldUpdateOperationsInput | string
    code?: StringFieldUpdateOperationsInput | string
    hidden?: ResumeLinkUpdatehiddenInput | string[]
    anonymous?: BoolFieldUpdateOperationsInput | boolean
    alias?: StringFieldUpdateOperationsInput | string
    access?: EnumLinkAccessFieldUpdateOperationsInput | $Enums.LinkAccess
    templateId?: StringFieldUpdateOperationsInput | string
    settings?: JsonNullValueInput | InputJsonValue
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
    createdBy?: UserUpdateOneRequiredWithoutResumeLinksNestedInput
    profileData?: ProfileDataUpdateOneRequiredWithoutLinksNestedInput
    jobs?: JobUpdateManyWithoutLinkNestedInput
  }

  export type ResumeLinkUncheckedUpdateWithoutTicketsInput = {
    id?: StringFieldUpdateOperationsInput | string
    code?: StringFieldUpdateOperationsInput | string
    profileDataId?: StringFieldUpdateOperationsInput | string
    hidden?: ResumeLinkUpdatehiddenInput | string[]
    anonymous?: BoolFieldUpdateOperationsInput | boolean
    alias?: StringFieldUpdateOperationsInput | string
    access?: EnumLinkAccessFieldUpdateOperationsInput | $Enums.LinkAccess
    templateId?: StringFieldUpdateOperationsInput | string
    settings?: JsonNullValueInput | InputJsonValue
    createdById?: StringFieldUpdateOperationsInput | string
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
    jobs?: JobUncheckedUpdateManyWithoutLinkNestedInput
  }

  export type UserCreateWithoutJobsInput = {
    id: string
    createdAt?: Date | string
    deletedAt?: Date | string | null
    sharingBlockedAt?: Date | string | null
    deactivatedAt?: Date | string | null
    organization?: OrganizationCreateNestedOneWithoutUsersInput
    employee?: EmployeeCreateNestedOneWithoutUserInput
    manager?: OrganizationManagerCreateNestedOneWithoutUserInput
    profileData?: ProfileDataCreateNestedManyWithoutCreatedByInput
    preferences?: UserPreferencesCreateNestedOneWithoutUserInput
    resumeLinks?: ResumeLinkCreateNestedManyWithoutCreatedByInput
  }

  export type UserUncheckedCreateWithoutJobsInput = {
    id: string
    createdAt?: Date | string
    deletedAt?: Date | string | null
    sharingBlockedAt?: Date | string | null
    organizationId?: string | null
    deactivatedAt?: Date | string | null
    employee?: EmployeeUncheckedCreateNestedOneWithoutUserInput
    manager?: OrganizationManagerUncheckedCreateNestedOneWithoutUserInput
    profileData?: ProfileDataUncheckedCreateNestedManyWithoutCreatedByInput
    preferences?: UserPreferencesUncheckedCreateNestedOneWithoutUserInput
    resumeLinks?: ResumeLinkUncheckedCreateNestedManyWithoutCreatedByInput
  }

  export type UserCreateOrConnectWithoutJobsInput = {
    where: UserWhereUniqueInput
    create: XOR<UserCreateWithoutJobsInput, UserUncheckedCreateWithoutJobsInput>
  }

  export type ResumeLinkCreateWithoutJobsInput = {
    id?: string
    code: string
    hidden?: ResumeLinkCreatehiddenInput | string[]
    anonymous?: boolean
    alias?: string
    access: $Enums.LinkAccess
    templateId: string
    settings?: JsonNullValueInput | InputJsonValue
    createdAt?: Date | string
    updatedAt?: Date | string
    createdBy: UserCreateNestedOneWithoutResumeLinksInput
    profileData: ProfileDataCreateNestedOneWithoutLinksInput
    tickets?: PageTicketCreateNestedManyWithoutLinkInput
  }

  export type ResumeLinkUncheckedCreateWithoutJobsInput = {
    id?: string
    code: string
    profileDataId: string
    hidden?: ResumeLinkCreatehiddenInput | string[]
    anonymous?: boolean
    alias?: string
    access: $Enums.LinkAccess
    templateId: string
    settings?: JsonNullValueInput | InputJsonValue
    createdById: string
    createdAt?: Date | string
    updatedAt?: Date | string
    tickets?: PageTicketUncheckedCreateNestedManyWithoutLinkInput
  }

  export type ResumeLinkCreateOrConnectWithoutJobsInput = {
    where: ResumeLinkWhereUniqueInput
    create: XOR<ResumeLinkCreateWithoutJobsInput, ResumeLinkUncheckedCreateWithoutJobsInput>
  }

  export type ProfileDataCreateWithoutJobsInput = {
    id?: string
    title: string
    project?: string
    content: JsonNullValueInput | InputJsonValue
    visibility?: $Enums.ProfileVisibility
    createdAt?: Date | string
    updatedAt?: Date | string
    createdBy: UserCreateNestedOneWithoutProfileDataInput
    organization?: OrganizationCreateNestedOneWithoutProfileDataInput
    employee?: EmployeeCreateNestedOneWithoutProfileDataInput
    links?: ResumeLinkCreateNestedManyWithoutProfileDataInput
  }

  export type ProfileDataUncheckedCreateWithoutJobsInput = {
    id?: string
    title: string
    project?: string
    content: JsonNullValueInput | InputJsonValue
    createdById: string
    organizationId?: string | null
    employeeId?: string | null
    visibility?: $Enums.ProfileVisibility
    createdAt?: Date | string
    updatedAt?: Date | string
    links?: ResumeLinkUncheckedCreateNestedManyWithoutProfileDataInput
  }

  export type ProfileDataCreateOrConnectWithoutJobsInput = {
    where: ProfileDataWhereUniqueInput
    create: XOR<ProfileDataCreateWithoutJobsInput, ProfileDataUncheckedCreateWithoutJobsInput>
  }

  export type UserUpsertWithoutJobsInput = {
    update: XOR<UserUpdateWithoutJobsInput, UserUncheckedUpdateWithoutJobsInput>
    create: XOR<UserCreateWithoutJobsInput, UserUncheckedCreateWithoutJobsInput>
    where?: UserWhereInput
  }

  export type UserUpdateToOneWithWhereWithoutJobsInput = {
    where?: UserWhereInput
    data: XOR<UserUpdateWithoutJobsInput, UserUncheckedUpdateWithoutJobsInput>
  }

  export type UserUpdateWithoutJobsInput = {
    id?: StringFieldUpdateOperationsInput | string
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    deletedAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    sharingBlockedAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    deactivatedAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    organization?: OrganizationUpdateOneWithoutUsersNestedInput
    employee?: EmployeeUpdateOneWithoutUserNestedInput
    manager?: OrganizationManagerUpdateOneWithoutUserNestedInput
    profileData?: ProfileDataUpdateManyWithoutCreatedByNestedInput
    preferences?: UserPreferencesUpdateOneWithoutUserNestedInput
    resumeLinks?: ResumeLinkUpdateManyWithoutCreatedByNestedInput
  }

  export type UserUncheckedUpdateWithoutJobsInput = {
    id?: StringFieldUpdateOperationsInput | string
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    deletedAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    sharingBlockedAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    organizationId?: NullableStringFieldUpdateOperationsInput | string | null
    deactivatedAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    employee?: EmployeeUncheckedUpdateOneWithoutUserNestedInput
    manager?: OrganizationManagerUncheckedUpdateOneWithoutUserNestedInput
    profileData?: ProfileDataUncheckedUpdateManyWithoutCreatedByNestedInput
    preferences?: UserPreferencesUncheckedUpdateOneWithoutUserNestedInput
    resumeLinks?: ResumeLinkUncheckedUpdateManyWithoutCreatedByNestedInput
  }

  export type ResumeLinkUpsertWithoutJobsInput = {
    update: XOR<ResumeLinkUpdateWithoutJobsInput, ResumeLinkUncheckedUpdateWithoutJobsInput>
    create: XOR<ResumeLinkCreateWithoutJobsInput, ResumeLinkUncheckedCreateWithoutJobsInput>
    where?: ResumeLinkWhereInput
  }

  export type ResumeLinkUpdateToOneWithWhereWithoutJobsInput = {
    where?: ResumeLinkWhereInput
    data: XOR<ResumeLinkUpdateWithoutJobsInput, ResumeLinkUncheckedUpdateWithoutJobsInput>
  }

  export type ResumeLinkUpdateWithoutJobsInput = {
    id?: StringFieldUpdateOperationsInput | string
    code?: StringFieldUpdateOperationsInput | string
    hidden?: ResumeLinkUpdatehiddenInput | string[]
    anonymous?: BoolFieldUpdateOperationsInput | boolean
    alias?: StringFieldUpdateOperationsInput | string
    access?: EnumLinkAccessFieldUpdateOperationsInput | $Enums.LinkAccess
    templateId?: StringFieldUpdateOperationsInput | string
    settings?: JsonNullValueInput | InputJsonValue
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
    createdBy?: UserUpdateOneRequiredWithoutResumeLinksNestedInput
    profileData?: ProfileDataUpdateOneRequiredWithoutLinksNestedInput
    tickets?: PageTicketUpdateManyWithoutLinkNestedInput
  }

  export type ResumeLinkUncheckedUpdateWithoutJobsInput = {
    id?: StringFieldUpdateOperationsInput | string
    code?: StringFieldUpdateOperationsInput | string
    profileDataId?: StringFieldUpdateOperationsInput | string
    hidden?: ResumeLinkUpdatehiddenInput | string[]
    anonymous?: BoolFieldUpdateOperationsInput | boolean
    alias?: StringFieldUpdateOperationsInput | string
    access?: EnumLinkAccessFieldUpdateOperationsInput | $Enums.LinkAccess
    templateId?: StringFieldUpdateOperationsInput | string
    settings?: JsonNullValueInput | InputJsonValue
    createdById?: StringFieldUpdateOperationsInput | string
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
    tickets?: PageTicketUncheckedUpdateManyWithoutLinkNestedInput
  }

  export type ProfileDataUpsertWithoutJobsInput = {
    update: XOR<ProfileDataUpdateWithoutJobsInput, ProfileDataUncheckedUpdateWithoutJobsInput>
    create: XOR<ProfileDataCreateWithoutJobsInput, ProfileDataUncheckedCreateWithoutJobsInput>
    where?: ProfileDataWhereInput
  }

  export type ProfileDataUpdateToOneWithWhereWithoutJobsInput = {
    where?: ProfileDataWhereInput
    data: XOR<ProfileDataUpdateWithoutJobsInput, ProfileDataUncheckedUpdateWithoutJobsInput>
  }

  export type ProfileDataUpdateWithoutJobsInput = {
    id?: StringFieldUpdateOperationsInput | string
    title?: StringFieldUpdateOperationsInput | string
    project?: StringFieldUpdateOperationsInput | string
    content?: JsonNullValueInput | InputJsonValue
    visibility?: EnumProfileVisibilityFieldUpdateOperationsInput | $Enums.ProfileVisibility
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
    createdBy?: UserUpdateOneRequiredWithoutProfileDataNestedInput
    organization?: OrganizationUpdateOneWithoutProfileDataNestedInput
    employee?: EmployeeUpdateOneWithoutProfileDataNestedInput
    links?: ResumeLinkUpdateManyWithoutProfileDataNestedInput
  }

  export type ProfileDataUncheckedUpdateWithoutJobsInput = {
    id?: StringFieldUpdateOperationsInput | string
    title?: StringFieldUpdateOperationsInput | string
    project?: StringFieldUpdateOperationsInput | string
    content?: JsonNullValueInput | InputJsonValue
    createdById?: StringFieldUpdateOperationsInput | string
    organizationId?: NullableStringFieldUpdateOperationsInput | string | null
    employeeId?: NullableStringFieldUpdateOperationsInput | string | null
    visibility?: EnumProfileVisibilityFieldUpdateOperationsInput | $Enums.ProfileVisibility
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
    links?: ResumeLinkUncheckedUpdateManyWithoutProfileDataNestedInput
  }

  export type ProfileDataCreateManyCreatedByInput = {
    id?: string
    title: string
    project?: string
    content: JsonNullValueInput | InputJsonValue
    organizationId?: string | null
    employeeId?: string | null
    visibility?: $Enums.ProfileVisibility
    createdAt?: Date | string
    updatedAt?: Date | string
  }

  export type JobCreateManyCreatedByInput = {
    id?: string
    type: $Enums.JobType
    status?: $Enums.JobStatus
    fileName: string
    file?: Bytes | null
    input?: NullableJsonNullValueInput | InputJsonValue
    result?: NullableJsonNullValueInput | InputJsonValue
    pdf?: Bytes | null
    problem?: string | null
    usePeriodStart: Date | string
    limitsId?: string | null
    attempts?: number
    lockedUntil?: Date | string | null
    keptUntil?: Date | string | null
    linkId?: string | null
    page?: string | null
    profileDataId?: string | null
    createdAt?: Date | string
    finishedAt?: Date | string | null
    usedAt?: Date | string | null
  }

  export type ResumeLinkCreateManyCreatedByInput = {
    id?: string
    code: string
    profileDataId: string
    hidden?: ResumeLinkCreatehiddenInput | string[]
    anonymous?: boolean
    alias?: string
    access: $Enums.LinkAccess
    templateId: string
    settings?: JsonNullValueInput | InputJsonValue
    createdAt?: Date | string
    updatedAt?: Date | string
  }

  export type ProfileDataUpdateWithoutCreatedByInput = {
    id?: StringFieldUpdateOperationsInput | string
    title?: StringFieldUpdateOperationsInput | string
    project?: StringFieldUpdateOperationsInput | string
    content?: JsonNullValueInput | InputJsonValue
    visibility?: EnumProfileVisibilityFieldUpdateOperationsInput | $Enums.ProfileVisibility
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
    organization?: OrganizationUpdateOneWithoutProfileDataNestedInput
    employee?: EmployeeUpdateOneWithoutProfileDataNestedInput
    links?: ResumeLinkUpdateManyWithoutProfileDataNestedInput
    jobs?: JobUpdateManyWithoutProfileNestedInput
  }

  export type ProfileDataUncheckedUpdateWithoutCreatedByInput = {
    id?: StringFieldUpdateOperationsInput | string
    title?: StringFieldUpdateOperationsInput | string
    project?: StringFieldUpdateOperationsInput | string
    content?: JsonNullValueInput | InputJsonValue
    organizationId?: NullableStringFieldUpdateOperationsInput | string | null
    employeeId?: NullableStringFieldUpdateOperationsInput | string | null
    visibility?: EnumProfileVisibilityFieldUpdateOperationsInput | $Enums.ProfileVisibility
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
    links?: ResumeLinkUncheckedUpdateManyWithoutProfileDataNestedInput
    jobs?: JobUncheckedUpdateManyWithoutProfileNestedInput
  }

  export type ProfileDataUncheckedUpdateManyWithoutCreatedByInput = {
    id?: StringFieldUpdateOperationsInput | string
    title?: StringFieldUpdateOperationsInput | string
    project?: StringFieldUpdateOperationsInput | string
    content?: JsonNullValueInput | InputJsonValue
    organizationId?: NullableStringFieldUpdateOperationsInput | string | null
    employeeId?: NullableStringFieldUpdateOperationsInput | string | null
    visibility?: EnumProfileVisibilityFieldUpdateOperationsInput | $Enums.ProfileVisibility
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type JobUpdateWithoutCreatedByInput = {
    id?: StringFieldUpdateOperationsInput | string
    type?: EnumJobTypeFieldUpdateOperationsInput | $Enums.JobType
    status?: EnumJobStatusFieldUpdateOperationsInput | $Enums.JobStatus
    fileName?: StringFieldUpdateOperationsInput | string
    file?: NullableBytesFieldUpdateOperationsInput | Bytes | null
    input?: NullableJsonNullValueInput | InputJsonValue
    result?: NullableJsonNullValueInput | InputJsonValue
    pdf?: NullableBytesFieldUpdateOperationsInput | Bytes | null
    problem?: NullableStringFieldUpdateOperationsInput | string | null
    usePeriodStart?: DateTimeFieldUpdateOperationsInput | Date | string
    limitsId?: NullableStringFieldUpdateOperationsInput | string | null
    attempts?: IntFieldUpdateOperationsInput | number
    lockedUntil?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    keptUntil?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    page?: NullableStringFieldUpdateOperationsInput | string | null
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    finishedAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    usedAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    link?: ResumeLinkUpdateOneWithoutJobsNestedInput
    profile?: ProfileDataUpdateOneWithoutJobsNestedInput
  }

  export type JobUncheckedUpdateWithoutCreatedByInput = {
    id?: StringFieldUpdateOperationsInput | string
    type?: EnumJobTypeFieldUpdateOperationsInput | $Enums.JobType
    status?: EnumJobStatusFieldUpdateOperationsInput | $Enums.JobStatus
    fileName?: StringFieldUpdateOperationsInput | string
    file?: NullableBytesFieldUpdateOperationsInput | Bytes | null
    input?: NullableJsonNullValueInput | InputJsonValue
    result?: NullableJsonNullValueInput | InputJsonValue
    pdf?: NullableBytesFieldUpdateOperationsInput | Bytes | null
    problem?: NullableStringFieldUpdateOperationsInput | string | null
    usePeriodStart?: DateTimeFieldUpdateOperationsInput | Date | string
    limitsId?: NullableStringFieldUpdateOperationsInput | string | null
    attempts?: IntFieldUpdateOperationsInput | number
    lockedUntil?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    keptUntil?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    linkId?: NullableStringFieldUpdateOperationsInput | string | null
    page?: NullableStringFieldUpdateOperationsInput | string | null
    profileDataId?: NullableStringFieldUpdateOperationsInput | string | null
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    finishedAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    usedAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
  }

  export type JobUncheckedUpdateManyWithoutCreatedByInput = {
    id?: StringFieldUpdateOperationsInput | string
    type?: EnumJobTypeFieldUpdateOperationsInput | $Enums.JobType
    status?: EnumJobStatusFieldUpdateOperationsInput | $Enums.JobStatus
    fileName?: StringFieldUpdateOperationsInput | string
    file?: NullableBytesFieldUpdateOperationsInput | Bytes | null
    input?: NullableJsonNullValueInput | InputJsonValue
    result?: NullableJsonNullValueInput | InputJsonValue
    pdf?: NullableBytesFieldUpdateOperationsInput | Bytes | null
    problem?: NullableStringFieldUpdateOperationsInput | string | null
    usePeriodStart?: DateTimeFieldUpdateOperationsInput | Date | string
    limitsId?: NullableStringFieldUpdateOperationsInput | string | null
    attempts?: IntFieldUpdateOperationsInput | number
    lockedUntil?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    keptUntil?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    linkId?: NullableStringFieldUpdateOperationsInput | string | null
    page?: NullableStringFieldUpdateOperationsInput | string | null
    profileDataId?: NullableStringFieldUpdateOperationsInput | string | null
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    finishedAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    usedAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
  }

  export type ResumeLinkUpdateWithoutCreatedByInput = {
    id?: StringFieldUpdateOperationsInput | string
    code?: StringFieldUpdateOperationsInput | string
    hidden?: ResumeLinkUpdatehiddenInput | string[]
    anonymous?: BoolFieldUpdateOperationsInput | boolean
    alias?: StringFieldUpdateOperationsInput | string
    access?: EnumLinkAccessFieldUpdateOperationsInput | $Enums.LinkAccess
    templateId?: StringFieldUpdateOperationsInput | string
    settings?: JsonNullValueInput | InputJsonValue
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
    profileData?: ProfileDataUpdateOneRequiredWithoutLinksNestedInput
    tickets?: PageTicketUpdateManyWithoutLinkNestedInput
    jobs?: JobUpdateManyWithoutLinkNestedInput
  }

  export type ResumeLinkUncheckedUpdateWithoutCreatedByInput = {
    id?: StringFieldUpdateOperationsInput | string
    code?: StringFieldUpdateOperationsInput | string
    profileDataId?: StringFieldUpdateOperationsInput | string
    hidden?: ResumeLinkUpdatehiddenInput | string[]
    anonymous?: BoolFieldUpdateOperationsInput | boolean
    alias?: StringFieldUpdateOperationsInput | string
    access?: EnumLinkAccessFieldUpdateOperationsInput | $Enums.LinkAccess
    templateId?: StringFieldUpdateOperationsInput | string
    settings?: JsonNullValueInput | InputJsonValue
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
    tickets?: PageTicketUncheckedUpdateManyWithoutLinkNestedInput
    jobs?: JobUncheckedUpdateManyWithoutLinkNestedInput
  }

  export type ResumeLinkUncheckedUpdateManyWithoutCreatedByInput = {
    id?: StringFieldUpdateOperationsInput | string
    code?: StringFieldUpdateOperationsInput | string
    profileDataId?: StringFieldUpdateOperationsInput | string
    hidden?: ResumeLinkUpdatehiddenInput | string[]
    anonymous?: BoolFieldUpdateOperationsInput | boolean
    alias?: StringFieldUpdateOperationsInput | string
    access?: EnumLinkAccessFieldUpdateOperationsInput | $Enums.LinkAccess
    templateId?: StringFieldUpdateOperationsInput | string
    settings?: JsonNullValueInput | InputJsonValue
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type UserCreateManyOrganizationInput = {
    id: string
    createdAt?: Date | string
    deletedAt?: Date | string | null
    sharingBlockedAt?: Date | string | null
    deactivatedAt?: Date | string | null
  }

  export type OrganizationManagerCreateManyOrganizationInput = {
    userId: string
    role: $Enums.ManagerRole
  }

  export type EmployeeCreateManyOrganizationInput = {
    id?: string
    fullName: string
    email?: string | null
    userId?: string | null
    createdAt?: Date | string
  }

  export type ProfileDataCreateManyOrganizationInput = {
    id?: string
    title: string
    project?: string
    content: JsonNullValueInput | InputJsonValue
    createdById: string
    employeeId?: string | null
    visibility?: $Enums.ProfileVisibility
    createdAt?: Date | string
    updatedAt?: Date | string
  }

  export type ClientNameCreateManyOrganizationInput = {
    key: string
    name: string
    shownAs: string
  }

  export type UserUpdateWithoutOrganizationInput = {
    id?: StringFieldUpdateOperationsInput | string
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    deletedAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    sharingBlockedAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    deactivatedAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    employee?: EmployeeUpdateOneWithoutUserNestedInput
    manager?: OrganizationManagerUpdateOneWithoutUserNestedInput
    profileData?: ProfileDataUpdateManyWithoutCreatedByNestedInput
    jobs?: JobUpdateManyWithoutCreatedByNestedInput
    preferences?: UserPreferencesUpdateOneWithoutUserNestedInput
    resumeLinks?: ResumeLinkUpdateManyWithoutCreatedByNestedInput
  }

  export type UserUncheckedUpdateWithoutOrganizationInput = {
    id?: StringFieldUpdateOperationsInput | string
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    deletedAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    sharingBlockedAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    deactivatedAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    employee?: EmployeeUncheckedUpdateOneWithoutUserNestedInput
    manager?: OrganizationManagerUncheckedUpdateOneWithoutUserNestedInput
    profileData?: ProfileDataUncheckedUpdateManyWithoutCreatedByNestedInput
    jobs?: JobUncheckedUpdateManyWithoutCreatedByNestedInput
    preferences?: UserPreferencesUncheckedUpdateOneWithoutUserNestedInput
    resumeLinks?: ResumeLinkUncheckedUpdateManyWithoutCreatedByNestedInput
  }

  export type UserUncheckedUpdateManyWithoutOrganizationInput = {
    id?: StringFieldUpdateOperationsInput | string
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    deletedAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    sharingBlockedAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    deactivatedAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
  }

  export type OrganizationManagerUpdateWithoutOrganizationInput = {
    role?: EnumManagerRoleFieldUpdateOperationsInput | $Enums.ManagerRole
    user?: UserUpdateOneRequiredWithoutManagerNestedInput
  }

  export type OrganizationManagerUncheckedUpdateWithoutOrganizationInput = {
    userId?: StringFieldUpdateOperationsInput | string
    role?: EnumManagerRoleFieldUpdateOperationsInput | $Enums.ManagerRole
  }

  export type OrganizationManagerUncheckedUpdateManyWithoutOrganizationInput = {
    userId?: StringFieldUpdateOperationsInput | string
    role?: EnumManagerRoleFieldUpdateOperationsInput | $Enums.ManagerRole
  }

  export type EmployeeUpdateWithoutOrganizationInput = {
    id?: StringFieldUpdateOperationsInput | string
    fullName?: StringFieldUpdateOperationsInput | string
    email?: NullableStringFieldUpdateOperationsInput | string | null
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    user?: UserUpdateOneWithoutEmployeeNestedInput
    profileData?: ProfileDataUpdateManyWithoutEmployeeNestedInput
  }

  export type EmployeeUncheckedUpdateWithoutOrganizationInput = {
    id?: StringFieldUpdateOperationsInput | string
    fullName?: StringFieldUpdateOperationsInput | string
    email?: NullableStringFieldUpdateOperationsInput | string | null
    userId?: NullableStringFieldUpdateOperationsInput | string | null
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    profileData?: ProfileDataUncheckedUpdateManyWithoutEmployeeNestedInput
  }

  export type EmployeeUncheckedUpdateManyWithoutOrganizationInput = {
    id?: StringFieldUpdateOperationsInput | string
    fullName?: StringFieldUpdateOperationsInput | string
    email?: NullableStringFieldUpdateOperationsInput | string | null
    userId?: NullableStringFieldUpdateOperationsInput | string | null
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type ProfileDataUpdateWithoutOrganizationInput = {
    id?: StringFieldUpdateOperationsInput | string
    title?: StringFieldUpdateOperationsInput | string
    project?: StringFieldUpdateOperationsInput | string
    content?: JsonNullValueInput | InputJsonValue
    visibility?: EnumProfileVisibilityFieldUpdateOperationsInput | $Enums.ProfileVisibility
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
    createdBy?: UserUpdateOneRequiredWithoutProfileDataNestedInput
    employee?: EmployeeUpdateOneWithoutProfileDataNestedInput
    links?: ResumeLinkUpdateManyWithoutProfileDataNestedInput
    jobs?: JobUpdateManyWithoutProfileNestedInput
  }

  export type ProfileDataUncheckedUpdateWithoutOrganizationInput = {
    id?: StringFieldUpdateOperationsInput | string
    title?: StringFieldUpdateOperationsInput | string
    project?: StringFieldUpdateOperationsInput | string
    content?: JsonNullValueInput | InputJsonValue
    createdById?: StringFieldUpdateOperationsInput | string
    employeeId?: NullableStringFieldUpdateOperationsInput | string | null
    visibility?: EnumProfileVisibilityFieldUpdateOperationsInput | $Enums.ProfileVisibility
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
    links?: ResumeLinkUncheckedUpdateManyWithoutProfileDataNestedInput
    jobs?: JobUncheckedUpdateManyWithoutProfileNestedInput
  }

  export type ProfileDataUncheckedUpdateManyWithoutOrganizationInput = {
    id?: StringFieldUpdateOperationsInput | string
    title?: StringFieldUpdateOperationsInput | string
    project?: StringFieldUpdateOperationsInput | string
    content?: JsonNullValueInput | InputJsonValue
    createdById?: StringFieldUpdateOperationsInput | string
    employeeId?: NullableStringFieldUpdateOperationsInput | string | null
    visibility?: EnumProfileVisibilityFieldUpdateOperationsInput | $Enums.ProfileVisibility
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type ClientNameUpdateWithoutOrganizationInput = {
    key?: StringFieldUpdateOperationsInput | string
    name?: StringFieldUpdateOperationsInput | string
    shownAs?: StringFieldUpdateOperationsInput | string
  }

  export type ClientNameUncheckedUpdateWithoutOrganizationInput = {
    key?: StringFieldUpdateOperationsInput | string
    name?: StringFieldUpdateOperationsInput | string
    shownAs?: StringFieldUpdateOperationsInput | string
  }

  export type ClientNameUncheckedUpdateManyWithoutOrganizationInput = {
    key?: StringFieldUpdateOperationsInput | string
    name?: StringFieldUpdateOperationsInput | string
    shownAs?: StringFieldUpdateOperationsInput | string
  }

  export type ProfileDataCreateManyEmployeeInput = {
    id?: string
    title: string
    project?: string
    content: JsonNullValueInput | InputJsonValue
    createdById: string
    organizationId?: string | null
    visibility?: $Enums.ProfileVisibility
    createdAt?: Date | string
    updatedAt?: Date | string
  }

  export type ProfileDataUpdateWithoutEmployeeInput = {
    id?: StringFieldUpdateOperationsInput | string
    title?: StringFieldUpdateOperationsInput | string
    project?: StringFieldUpdateOperationsInput | string
    content?: JsonNullValueInput | InputJsonValue
    visibility?: EnumProfileVisibilityFieldUpdateOperationsInput | $Enums.ProfileVisibility
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
    createdBy?: UserUpdateOneRequiredWithoutProfileDataNestedInput
    organization?: OrganizationUpdateOneWithoutProfileDataNestedInput
    links?: ResumeLinkUpdateManyWithoutProfileDataNestedInput
    jobs?: JobUpdateManyWithoutProfileNestedInput
  }

  export type ProfileDataUncheckedUpdateWithoutEmployeeInput = {
    id?: StringFieldUpdateOperationsInput | string
    title?: StringFieldUpdateOperationsInput | string
    project?: StringFieldUpdateOperationsInput | string
    content?: JsonNullValueInput | InputJsonValue
    createdById?: StringFieldUpdateOperationsInput | string
    organizationId?: NullableStringFieldUpdateOperationsInput | string | null
    visibility?: EnumProfileVisibilityFieldUpdateOperationsInput | $Enums.ProfileVisibility
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
    links?: ResumeLinkUncheckedUpdateManyWithoutProfileDataNestedInput
    jobs?: JobUncheckedUpdateManyWithoutProfileNestedInput
  }

  export type ProfileDataUncheckedUpdateManyWithoutEmployeeInput = {
    id?: StringFieldUpdateOperationsInput | string
    title?: StringFieldUpdateOperationsInput | string
    project?: StringFieldUpdateOperationsInput | string
    content?: JsonNullValueInput | InputJsonValue
    createdById?: StringFieldUpdateOperationsInput | string
    organizationId?: NullableStringFieldUpdateOperationsInput | string | null
    visibility?: EnumProfileVisibilityFieldUpdateOperationsInput | $Enums.ProfileVisibility
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type ResumeLinkCreateManyProfileDataInput = {
    id?: string
    code: string
    hidden?: ResumeLinkCreatehiddenInput | string[]
    anonymous?: boolean
    alias?: string
    access: $Enums.LinkAccess
    templateId: string
    settings?: JsonNullValueInput | InputJsonValue
    createdById: string
    createdAt?: Date | string
    updatedAt?: Date | string
  }

  export type JobCreateManyProfileInput = {
    id?: string
    type: $Enums.JobType
    status?: $Enums.JobStatus
    fileName: string
    file?: Bytes | null
    input?: NullableJsonNullValueInput | InputJsonValue
    result?: NullableJsonNullValueInput | InputJsonValue
    pdf?: Bytes | null
    problem?: string | null
    usePeriodStart: Date | string
    limitsId?: string | null
    attempts?: number
    lockedUntil?: Date | string | null
    keptUntil?: Date | string | null
    linkId?: string | null
    page?: string | null
    createdById: string
    createdAt?: Date | string
    finishedAt?: Date | string | null
    usedAt?: Date | string | null
  }

  export type ResumeLinkUpdateWithoutProfileDataInput = {
    id?: StringFieldUpdateOperationsInput | string
    code?: StringFieldUpdateOperationsInput | string
    hidden?: ResumeLinkUpdatehiddenInput | string[]
    anonymous?: BoolFieldUpdateOperationsInput | boolean
    alias?: StringFieldUpdateOperationsInput | string
    access?: EnumLinkAccessFieldUpdateOperationsInput | $Enums.LinkAccess
    templateId?: StringFieldUpdateOperationsInput | string
    settings?: JsonNullValueInput | InputJsonValue
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
    createdBy?: UserUpdateOneRequiredWithoutResumeLinksNestedInput
    tickets?: PageTicketUpdateManyWithoutLinkNestedInput
    jobs?: JobUpdateManyWithoutLinkNestedInput
  }

  export type ResumeLinkUncheckedUpdateWithoutProfileDataInput = {
    id?: StringFieldUpdateOperationsInput | string
    code?: StringFieldUpdateOperationsInput | string
    hidden?: ResumeLinkUpdatehiddenInput | string[]
    anonymous?: BoolFieldUpdateOperationsInput | boolean
    alias?: StringFieldUpdateOperationsInput | string
    access?: EnumLinkAccessFieldUpdateOperationsInput | $Enums.LinkAccess
    templateId?: StringFieldUpdateOperationsInput | string
    settings?: JsonNullValueInput | InputJsonValue
    createdById?: StringFieldUpdateOperationsInput | string
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
    tickets?: PageTicketUncheckedUpdateManyWithoutLinkNestedInput
    jobs?: JobUncheckedUpdateManyWithoutLinkNestedInput
  }

  export type ResumeLinkUncheckedUpdateManyWithoutProfileDataInput = {
    id?: StringFieldUpdateOperationsInput | string
    code?: StringFieldUpdateOperationsInput | string
    hidden?: ResumeLinkUpdatehiddenInput | string[]
    anonymous?: BoolFieldUpdateOperationsInput | boolean
    alias?: StringFieldUpdateOperationsInput | string
    access?: EnumLinkAccessFieldUpdateOperationsInput | $Enums.LinkAccess
    templateId?: StringFieldUpdateOperationsInput | string
    settings?: JsonNullValueInput | InputJsonValue
    createdById?: StringFieldUpdateOperationsInput | string
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type JobUpdateWithoutProfileInput = {
    id?: StringFieldUpdateOperationsInput | string
    type?: EnumJobTypeFieldUpdateOperationsInput | $Enums.JobType
    status?: EnumJobStatusFieldUpdateOperationsInput | $Enums.JobStatus
    fileName?: StringFieldUpdateOperationsInput | string
    file?: NullableBytesFieldUpdateOperationsInput | Bytes | null
    input?: NullableJsonNullValueInput | InputJsonValue
    result?: NullableJsonNullValueInput | InputJsonValue
    pdf?: NullableBytesFieldUpdateOperationsInput | Bytes | null
    problem?: NullableStringFieldUpdateOperationsInput | string | null
    usePeriodStart?: DateTimeFieldUpdateOperationsInput | Date | string
    limitsId?: NullableStringFieldUpdateOperationsInput | string | null
    attempts?: IntFieldUpdateOperationsInput | number
    lockedUntil?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    keptUntil?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    page?: NullableStringFieldUpdateOperationsInput | string | null
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    finishedAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    usedAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    createdBy?: UserUpdateOneRequiredWithoutJobsNestedInput
    link?: ResumeLinkUpdateOneWithoutJobsNestedInput
  }

  export type JobUncheckedUpdateWithoutProfileInput = {
    id?: StringFieldUpdateOperationsInput | string
    type?: EnumJobTypeFieldUpdateOperationsInput | $Enums.JobType
    status?: EnumJobStatusFieldUpdateOperationsInput | $Enums.JobStatus
    fileName?: StringFieldUpdateOperationsInput | string
    file?: NullableBytesFieldUpdateOperationsInput | Bytes | null
    input?: NullableJsonNullValueInput | InputJsonValue
    result?: NullableJsonNullValueInput | InputJsonValue
    pdf?: NullableBytesFieldUpdateOperationsInput | Bytes | null
    problem?: NullableStringFieldUpdateOperationsInput | string | null
    usePeriodStart?: DateTimeFieldUpdateOperationsInput | Date | string
    limitsId?: NullableStringFieldUpdateOperationsInput | string | null
    attempts?: IntFieldUpdateOperationsInput | number
    lockedUntil?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    keptUntil?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    linkId?: NullableStringFieldUpdateOperationsInput | string | null
    page?: NullableStringFieldUpdateOperationsInput | string | null
    createdById?: StringFieldUpdateOperationsInput | string
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    finishedAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    usedAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
  }

  export type JobUncheckedUpdateManyWithoutProfileInput = {
    id?: StringFieldUpdateOperationsInput | string
    type?: EnumJobTypeFieldUpdateOperationsInput | $Enums.JobType
    status?: EnumJobStatusFieldUpdateOperationsInput | $Enums.JobStatus
    fileName?: StringFieldUpdateOperationsInput | string
    file?: NullableBytesFieldUpdateOperationsInput | Bytes | null
    input?: NullableJsonNullValueInput | InputJsonValue
    result?: NullableJsonNullValueInput | InputJsonValue
    pdf?: NullableBytesFieldUpdateOperationsInput | Bytes | null
    problem?: NullableStringFieldUpdateOperationsInput | string | null
    usePeriodStart?: DateTimeFieldUpdateOperationsInput | Date | string
    limitsId?: NullableStringFieldUpdateOperationsInput | string | null
    attempts?: IntFieldUpdateOperationsInput | number
    lockedUntil?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    keptUntil?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    linkId?: NullableStringFieldUpdateOperationsInput | string | null
    page?: NullableStringFieldUpdateOperationsInput | string | null
    createdById?: StringFieldUpdateOperationsInput | string
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    finishedAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    usedAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
  }

  export type PageTicketCreateManyLinkInput = {
    id: string
    page: string
    request: string
    createdAt: Date | string
    keptUntil: Date | string
    lockedUntil?: Date | string | null
  }

  export type JobCreateManyLinkInput = {
    id?: string
    type: $Enums.JobType
    status?: $Enums.JobStatus
    fileName: string
    file?: Bytes | null
    input?: NullableJsonNullValueInput | InputJsonValue
    result?: NullableJsonNullValueInput | InputJsonValue
    pdf?: Bytes | null
    problem?: string | null
    usePeriodStart: Date | string
    limitsId?: string | null
    attempts?: number
    lockedUntil?: Date | string | null
    keptUntil?: Date | string | null
    page?: string | null
    profileDataId?: string | null
    createdById: string
    createdAt?: Date | string
    finishedAt?: Date | string | null
    usedAt?: Date | string | null
  }

  export type PageTicketUpdateWithoutLinkInput = {
    id?: StringFieldUpdateOperationsInput | string
    page?: StringFieldUpdateOperationsInput | string
    request?: StringFieldUpdateOperationsInput | string
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    keptUntil?: DateTimeFieldUpdateOperationsInput | Date | string
    lockedUntil?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
  }

  export type PageTicketUncheckedUpdateWithoutLinkInput = {
    id?: StringFieldUpdateOperationsInput | string
    page?: StringFieldUpdateOperationsInput | string
    request?: StringFieldUpdateOperationsInput | string
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    keptUntil?: DateTimeFieldUpdateOperationsInput | Date | string
    lockedUntil?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
  }

  export type PageTicketUncheckedUpdateManyWithoutLinkInput = {
    id?: StringFieldUpdateOperationsInput | string
    page?: StringFieldUpdateOperationsInput | string
    request?: StringFieldUpdateOperationsInput | string
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    keptUntil?: DateTimeFieldUpdateOperationsInput | Date | string
    lockedUntil?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
  }

  export type JobUpdateWithoutLinkInput = {
    id?: StringFieldUpdateOperationsInput | string
    type?: EnumJobTypeFieldUpdateOperationsInput | $Enums.JobType
    status?: EnumJobStatusFieldUpdateOperationsInput | $Enums.JobStatus
    fileName?: StringFieldUpdateOperationsInput | string
    file?: NullableBytesFieldUpdateOperationsInput | Bytes | null
    input?: NullableJsonNullValueInput | InputJsonValue
    result?: NullableJsonNullValueInput | InputJsonValue
    pdf?: NullableBytesFieldUpdateOperationsInput | Bytes | null
    problem?: NullableStringFieldUpdateOperationsInput | string | null
    usePeriodStart?: DateTimeFieldUpdateOperationsInput | Date | string
    limitsId?: NullableStringFieldUpdateOperationsInput | string | null
    attempts?: IntFieldUpdateOperationsInput | number
    lockedUntil?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    keptUntil?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    page?: NullableStringFieldUpdateOperationsInput | string | null
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    finishedAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    usedAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    createdBy?: UserUpdateOneRequiredWithoutJobsNestedInput
    profile?: ProfileDataUpdateOneWithoutJobsNestedInput
  }

  export type JobUncheckedUpdateWithoutLinkInput = {
    id?: StringFieldUpdateOperationsInput | string
    type?: EnumJobTypeFieldUpdateOperationsInput | $Enums.JobType
    status?: EnumJobStatusFieldUpdateOperationsInput | $Enums.JobStatus
    fileName?: StringFieldUpdateOperationsInput | string
    file?: NullableBytesFieldUpdateOperationsInput | Bytes | null
    input?: NullableJsonNullValueInput | InputJsonValue
    result?: NullableJsonNullValueInput | InputJsonValue
    pdf?: NullableBytesFieldUpdateOperationsInput | Bytes | null
    problem?: NullableStringFieldUpdateOperationsInput | string | null
    usePeriodStart?: DateTimeFieldUpdateOperationsInput | Date | string
    limitsId?: NullableStringFieldUpdateOperationsInput | string | null
    attempts?: IntFieldUpdateOperationsInput | number
    lockedUntil?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    keptUntil?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    page?: NullableStringFieldUpdateOperationsInput | string | null
    profileDataId?: NullableStringFieldUpdateOperationsInput | string | null
    createdById?: StringFieldUpdateOperationsInput | string
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    finishedAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    usedAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
  }

  export type JobUncheckedUpdateManyWithoutLinkInput = {
    id?: StringFieldUpdateOperationsInput | string
    type?: EnumJobTypeFieldUpdateOperationsInput | $Enums.JobType
    status?: EnumJobStatusFieldUpdateOperationsInput | $Enums.JobStatus
    fileName?: StringFieldUpdateOperationsInput | string
    file?: NullableBytesFieldUpdateOperationsInput | Bytes | null
    input?: NullableJsonNullValueInput | InputJsonValue
    result?: NullableJsonNullValueInput | InputJsonValue
    pdf?: NullableBytesFieldUpdateOperationsInput | Bytes | null
    problem?: NullableStringFieldUpdateOperationsInput | string | null
    usePeriodStart?: DateTimeFieldUpdateOperationsInput | Date | string
    limitsId?: NullableStringFieldUpdateOperationsInput | string | null
    attempts?: IntFieldUpdateOperationsInput | number
    lockedUntil?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    keptUntil?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    page?: NullableStringFieldUpdateOperationsInput | string | null
    profileDataId?: NullableStringFieldUpdateOperationsInput | string | null
    createdById?: StringFieldUpdateOperationsInput | string
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    finishedAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    usedAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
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