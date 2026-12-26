import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Alert, Button, Group, Input, Loader, Stack, Switch, Text, TextInput, Title } from "@mantine/core";
import { notifications } from "@mantine/notifications";
import { ImageUp, Trash2 } from "lucide-react";
import { CompanyResumesService } from "@repo/api-client";
import { PickFile } from "../../components/pick-file";
import { useProfileT } from "../profile-data/i18n";
import { useCompany } from "./use-company";
import { LOGO_ACCEPT, logoToDataUrl } from "./logo";

type Brand = Awaited<ReturnType<typeof CompanyResumesService.anonymousResumesControllerBrand>>;

/** The logo and the contacts above the resumes of the company. */
export function BrandForm({ companyName }: { companyName: string }) {
  const { tr } = useProfileT();
  const [brand, setBrand] = useState<Brand>();
  const [failed, setFailed] = useState(false);
  const load = useCallback(() => {
    setFailed(false);
    CompanyResumesService.anonymousResumesControllerBrand().then(setBrand, () => setFailed(true));
  }, []);
  useEffect(load, [load]);

  return (
    <Stack gap="sm" className="w-full">
      <Title order={3} size="h5">{tr("company.brand.title")}</Title>
      <Text size="sm">{tr("company.brand.text")}</Text>
      {brand ? (
        <Fields initial={brand} companyName={companyName} />
      ) : failed ? (
        <Alert color="red" title={tr("company.brand.loadFailed")}>
          <Button size="xs" variant="light" color="red" onClick={load}>
            {tr("lists.retry")}
          </Button>
        </Alert>
      ) : (
        <Loader size="sm" />
      )}
    </Stack>
  );
}

function Fields({ initial, companyName }: { initial: Brand; companyName: string }) {
  const { tr } = useProfileT();
  const { reloadNamedBrand } = useCompany();
  const [saved, setSaved] = useState(initial);
  const [brand, setBrand] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<"logoFailed" | "saveFailed">();
  const change = (values: Partial<Brand>) => setBrand((current) => ({ ...current, ...values }));
  const dirty = JSON.stringify(brand) !== JSON.stringify(saved);

  const pick = async (file: File) => {
    setProblem(undefined);
    try {
      change({ logo: await logoToDataUrl(file) });
    } catch {
      setProblem("logoFailed");
    }
  };
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setProblem(undefined);
    try {
      await CompanyResumesService.anonymousResumesControllerSetBrand(brand);
      setSaved(brand);
      reloadNamedBrand();
      notifications.show({ color: "green", message: tr("company.brand.saved") });
    } catch {
      setProblem("saveFailed");
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={(event) => void submit(event)}>
      <Stack gap="sm">
        <Input.Wrapper label={tr("company.brand.logo")} labelElement="div">
          <Group gap="sm" mt={4}>
            {brand.logo && (
              // White, as the page it will be on
              <div className="rounded border border-border/60 bg-white p-2">
                <img src={brand.logo} alt={companyName} className="block max-h-14 max-w-60" />
              </div>
            )}
            <PickFile accept={LOGO_ACCEPT} onPick={(file) => void pick(file)}>
              {(props) => (
                <Button {...props} variant="default" leftSection={<ImageUp size={16} />}>
                  {tr(brand.logo ? "company.brand.replace" : "company.brand.upload")}
                </Button>
              )}
            </PickFile>
            {brand.logo && (
              <Button
                variant="subtle"
                color="red"
                leftSection={<Trash2 size={16} />}
                onClick={() => change({ logo: undefined })}
              >
                {tr("company.brand.remove")}
              </Button>
            )}
          </Group>
        </Input.Wrapper>
        <TextInput
          label={tr("company.brand.website")}
          name="company-website"
          inputMode="url"
          maxLength={200}
          value={brand.website}
          onChange={(event) => change({ website: event.currentTarget.value })}
        />
        <TextInput
          label={tr("company.brand.email")}
          name="company-email"
          inputMode="email"
          maxLength={254}
          value={brand.email}
          onChange={(event) => change({ email: event.currentTarget.value })}
        />
        <TextInput
          label={tr("company.brand.phone")}
          name="company-phone"
          inputMode="tel"
          maxLength={50}
          value={brand.phone}
          onChange={(event) => change({ phone: event.currentTarget.value })}
        />
        <Switch
          name="company-on-named"
          label={tr("company.brand.onNamed")}
          description={tr("company.brand.onNamedHint")}
          checked={brand.onNamedResumes ?? false}
          onChange={(event) => change({ onNamedResumes: event.currentTarget.checked })}
        />
        {problem && <Alert color="red">{tr(`company.brand.${problem}`)}</Alert>}
        <Group>
          <Button type="submit" variant="default" loading={busy} disabled={!dirty}>
            {tr("company.brand.save")}
          </Button>
        </Group>
      </Stack>
    </form>
  );
}
