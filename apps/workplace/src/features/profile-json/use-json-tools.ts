import { useEffect, useState } from "react";
import { useAuth } from "../../components/auth-guard";

type JsonTools = typeof import("./json-tools");

let loaded: JsonTools | undefined;
let loading: Promise<void> | undefined;

/** Asked for once by everything on the page; after a failure the next part that opens asks again. */
function load(): Promise<void> {
  loading ??= import("./json-tools").then(
    (tools) => {
      loaded = tools;
    },
    () => {
      loading = undefined;
    },
  );
  return loading;
}

/**
 * The tools for JSON of a profile, for an account an admin gave them to. Undefined for the others, who download nothing
 * of them, and until they are loaded: show nothing of JSON then. Import `json-tools` nowhere else, types aside.
 */
export function useJsonTools(): JsonTools | undefined {
  const given = useAuth().features.includes("PROFILE_JSON");
  const [tools, setTools] = useState(loaded);

  useEffect(() => {
    if (!given || tools) return;
    let left = false;
    void load().then(() => {
      if (!left && loaded) setTools(loaded);
    });
    return () => {
      left = true;
    };
  }, [given, tools]);

  return given ? tools : undefined;
}
