import { TemplatesPage } from "../../../../components/pages/templates-page";
import {
  localeOf,
  siteMetadata,
  type LocaleParams,
} from "../../../../lib/site";

type Props = { params: LocaleParams };

export const generateMetadata = ({ params }: Props) =>
  siteMetadata(params, "/templates", "templates");

export default async function Page({ params }: Props) {
  return <TemplatesPage locale={await localeOf(params)} />;
}
