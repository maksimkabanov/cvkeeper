import { BusinessPage } from "../../../../components/pages/business-page";
import {
  localeOf,
  siteMetadata,
  type LocaleParams,
} from "../../../../lib/site";

type Props = { params: LocaleParams };

export const generateMetadata = ({ params }: Props) =>
  siteMetadata(params, "/business", "business");

export default async function Page({ params }: Props) {
  return <BusinessPage locale={await localeOf(params)} />;
}
