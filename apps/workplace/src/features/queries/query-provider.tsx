import { type ReactNode, useState } from "react";
import { QueryClientProvider } from "@tanstack/react-query";
import { createQueryClient } from "./query-client";

/**
 * Keeps what was read from the api. It stands inside `AuthGuard`, which takes its children away when the user signs out
 * or someone else signs in, so nobody is shown the data of another account.
 */
export function QueryProvider({ children }: { children: ReactNode }) {
  const [client] = useState(createQueryClient);
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}
