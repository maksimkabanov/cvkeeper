import { BusinessFeaturesPage } from "../../../../../components/pages/business-features-page";
import {
  localeOf,
  siteMetadata,
  type LocaleParams,
} from "../../../../../lib/site";

type Props = { params: LocaleParams };

export const generateMetadata = ({ params }: Props) =>
  siteMetadata(params, "/business/features", "businessFeatures");

export default async function Page({ params }: Props) {
  return <BusinessFeaturesPage locale={await localeOf(params)} />;
}
