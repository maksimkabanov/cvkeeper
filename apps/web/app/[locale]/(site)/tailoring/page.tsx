import { TailoringPage } from "../../../../components/pages/tailoring-page";
import {
  localeOf,
  siteMetadata,
  type LocaleParams,
} from "../../../../lib/site";

type Props = { params: LocaleParams };

export const generateMetadata = ({ params }: Props) =>
  siteMetadata(params, "/tailoring", "tailoring");

export default async function Page({ params }: Props) {
  return <TailoringPage locale={await localeOf(params)} />;
}
