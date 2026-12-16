import { HomePage } from "../../../components/pages/home-page";
import { localeOf, siteMetadata, type LocaleParams } from "../../../lib/site";

type Props = { params: LocaleParams };

export const generateMetadata = ({ params }: Props) =>
  siteMetadata(params, "", "home");

export default async function Page({ params }: Props) {
  return <HomePage locale={await localeOf(params)} />;
}
