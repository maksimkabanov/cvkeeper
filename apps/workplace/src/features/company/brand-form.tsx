import { useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useForm, useWatch } from "react-hook-form";
import { Alert, Button, Group, Input, Loader, Stack, Switch, Text, TextInput, Title } from "@mantine/core";
import { notifications } from "@mantine/notifications";
import { ImageUp, Trash2 } from "lucide-react";
import { CompanyResumesService } from "@repo/api-client";
import { LoadFailed } from "../../components/load-failed";
import { PickFile } from "../../components/pick-file";
import { useProfileT } from "../profile-data/i18n";
import { useCompany } from "./use-company";
import { LOGO_ACCEPT, logoToDataUrl } from "./logo";

type Brand = Awaited<ReturnType<typeof CompanyResumesService.anonymousResumesControllerBrand>>;

/** Named as the inputs in the page: a browser would offer the user's own email for a plain `email`. */
type BrandFields = {
  logo: string | null;
  "company-website": string;
  "company-email": string;
  "company-phone": string;
  "company-on-named": boolean;
};

/** The logo and the contacts above the resumes of the company. */
export function BrandForm({ companyName }: { companyName: string }) {
  const { tr } = useProfileT();
  const { data: brand, isError: failed, refetch } = useQuery({
    queryKey: ["company", "brand-form"],
    queryFn: (): Promise<Brand> => CompanyResumesService.anonymousResumesControllerBrand(),
    // The form starts with what is there: never with that of an earlier visit
    gcTime: 0,
  });

  return (
    <Stack gap="sm" className="w-full">
      <Title order={3} size="h5">{tr("company.brand.title")}</Title>
      <Text size="sm">{tr("company.brand.text")}</Text>
      {brand ? (
        <Fields initial={brand} companyName={companyName} />
      ) : failed ? (
        <LoadFailed title={tr("company.brand.loadFailed")} onRetry={() => void refetch()} />
      ) : (
        <Loader size="sm" />
      )}
    </Stack>
  );
}

function Fields({ initial, companyName }: { initial: Brand; companyName: string }) {
  const { tr } = useProfileT();
  const { reloadNamedBrand } = useCompany();
  const { register, handleSubmit, reset, setValue, control, formState } = useForm<BrandFields>({
    defaultValues: {
      logo: initial.logo ?? null,
      "company-website": initial.website,
      "company-email": initial.email,
      "company-phone": initial.phone,
      "company-on-named": initial.onNamedResumes ?? false,
    },
  });
  const logo = useWatch({ control, name: "logo" });
  const changeLogo = (next: string | null) => setValue("logo", next, { shouldDirty: true });

  const [problem, setProblem] = useState<"logoFailed" | "saveFailed">();
  const { mutate: pick, isPending: picking } = useMutation({
    mutationFn: logoToDataUrl,
    onMutate: () => setProblem(undefined),
    onSuccess: changeLogo,
    onError: () => setProblem("logoFailed"),
  });
  const { mutate: save, isPending: busy } = useMutation({
    mutationFn: (sent: BrandFields) =>
      CompanyResumesService.anonymousResumesControllerSetBrand({
        logo: sent.logo ?? undefined,
        website: sent["company-website"],
        email: sent["company-email"],
        phone: sent["company-phone"],
        onNamedResumes: sent["company-on-named"],
      }),
    onMutate: () => setProblem(undefined),
    onSuccess: (_, sent) => {
      reset(sent);
      reloadNamedBrand();
      notifications.show({ color: "green", message: tr("company.brand.saved") });
    },
    onError: () => setProblem("saveFailed"),
  });

  return (
    <form onSubmit={(event) => void handleSubmit((fields) => save(fields))(event)}>
      <Stack gap="sm">
        <Input.Wrapper label={tr("company.brand.logo")} labelElement="div">
          <Group gap="sm" mt={4}>
            {logo && (
              // White, as the page it will be on
              <div className="rounded border border-border/60 bg-white p-2">
                <img src={logo} alt={companyName} className="block max-h-14 max-w-60" />
              </div>
            )}
            <PickFile accept={LOGO_ACCEPT} onPick={(file) => pick(file)}>
              {(props) => (
                <Button {...props} variant="default" disabled={busy} leftSection={<ImageUp size={16} />}>
                  {tr(logo ? "company.brand.replace" : "company.brand.upload")}
                </Button>
              )}
            </PickFile>
            {logo && (
              <Button
                variant="subtle"
                color="red"
                leftSection={<Trash2 size={16} />}
                disabled={busy}
                onClick={() => changeLogo(null)}
              >
                {tr("company.brand.remove")}
              </Button>
            )}
          </Group>
        </Input.Wrapper>
        <TextInput
          label={tr("company.brand.website")}
          inputMode="url"
          maxLength={200}
          readOnly={busy}
          {...register("company-website")}
        />
        <TextInput
          label={tr("company.brand.email")}
          inputMode="email"
          maxLength={254}
          readOnly={busy}
          {...register("company-email")}
        />
        <TextInput
          label={tr("company.brand.phone")}
          inputMode="tel"
          maxLength={50}
          readOnly={busy}
          {...register("company-phone")}
        />
        <Switch
          label={tr("company.brand.onNamed")}
          description={tr("company.brand.onNamedHint")}
          {...register("company-on-named")}
        />
        {problem && <Alert color="red">{tr(`company.brand.${problem}`)}</Alert>}
        <Group>
          <Button type="submit" variant="default" loading={busy} disabled={!formState.isDirty || picking}>
            {tr("company.brand.save")}
          </Button>
        </Group>
      </Stack>
    </form>
  );
}
