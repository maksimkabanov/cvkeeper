import type { ReactNode } from "react";
import { Navigate, Outlet, useParams } from "react-router-dom";
import { Alert, Button, Center, Loader } from "@mantine/core";
import { useProfileT } from "../profile-data/i18n";
import { useCompany } from "./use-company";

type Props = {
  allowed: boolean;
  /** Where the others go, once the role in the company is known. */
  otherwise: string;
  children: ReactNode;
};

/** Shows a page to those the company lets in. */
export function CompanyGate({ allowed, otherwise, children }: Props) {
  const { tr } = useProfileT();
  const { checking, reload } = useCompany();
  if (allowed) return children;
  if (checking === "done") return <Navigate to={otherwise} replace />;
  return checking === "loading" ? (
    <Center py="xl">
      <Loader />
    </Center>
  ) : (
    <Alert color="red" title={tr("profiles.errorGeneric")} maw={600}>
      <Button size="xs" variant="light" color="red" onClick={reload}>
        {tr("profiles.retry")}
      </Button>
    </Alert>
  );
}

/** Waits until it is known whether an account of a company may change profiles; everybody else gets in at once. */
export function KnownRole({ children }: { children: ReactNode }) {
  const { mayEdit, onlyReads } = useCompany();
  return (
    <CompanyGate allowed={mayEdit || onlyReads} otherwise="/account">
      {children}
    </CompanyGate>
  );
}

/** The routes that change profiles. An employee who only reads gets the pages of the profile instead. */
export function EditorRoutes() {
  const { id } = useParams();
  const { mayEdit } = useCompany();
  return (
    <CompanyGate allowed={mayEdit} otherwise={id ? `/profiles?print=${encodeURIComponent(id)}` : "/profiles"}>
      <Outlet />
    </CompanyGate>
  );
}
