/** The last merged pull request in this build (set by CI), or "dev" for a build made elsewhere. */
export const APP_VERSION = import.meta.env.VITE_APP_VERSION
  ? `v${import.meta.env.VITE_APP_VERSION}`
  : "dev";
