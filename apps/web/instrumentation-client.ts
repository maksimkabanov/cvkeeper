import { installErrorReports } from "./lib/browser-errors";

// Before React starts, so that its first errors are heard too
installErrorReports();
