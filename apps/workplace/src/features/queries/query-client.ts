import { QueryClient } from "@tanstack/react-query";
import { statusOf } from "../profile-data/api";

/** An answer of 4xx stays the same however often it is asked for; an outage may be over in a second. */
const mayPass = (error: unknown) => {
  const status = statusOf(error);
  return status === undefined || status >= 500;
};

export const createQueryClient = () =>
  new QueryClient({
    defaultOptions: {
      queries: {
        retry: (failures, error) => failures < 1 && mayPass(error),
        // What must be fresh after a look at another tab asks for it itself
        refetchOnWindowFocus: false,
        // Without a network a request fails at once and the page says so, instead of waiting without a word
        networkMode: "always",
      },
      mutations: { networkMode: "always" },
    },
  });
