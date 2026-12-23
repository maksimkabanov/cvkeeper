import { ExtractJwt } from "passport-jwt";
import { getJwtPublicKey, JWT_ALGORITHM } from "./keys";

/**
 * How a service checks an order of the auth service: a short-lived token made
 * for one purpose, its `audience`. Access tokens have no audience, so neither
 * kind is accepted in place of the other.
 */
export const serviceOrderOptions = (audience: string) => ({
  // Never from a cookie: browsers do not call these routes
  jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
  ignoreExpiration: false,
  secretOrKey: getJwtPublicKey(),
  algorithms: [JWT_ALGORITHM],
  audience,
});
