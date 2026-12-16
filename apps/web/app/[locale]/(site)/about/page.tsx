import { AboutPage } from "../../../../components/pages/about-page";
import {
  localeOf,
  siteMetadata,
  type LocaleParams,
} from "../../../../lib/site";

type Props = { params: LocaleParams };

export const generateMetadata = ({ params }: Props) =>
  siteMetadata(params, "/about", "about");

export default async function Page({ params }: Props) {
  return <AboutPage locale={await localeOf(params)} />;
}
