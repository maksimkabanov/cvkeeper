import { FaqPage } from "../../../../components/pages/faq-page";
import {
  localeOf,
  siteMetadata,
  type LocaleParams,
} from "../../../../lib/site";

type Props = { params: LocaleParams };

export const generateMetadata = ({ params }: Props) =>
  siteMetadata(params, "/faq", "faq");

export default async function Page({ params }: Props) {
  return <FaqPage locale={await localeOf(params)} />;
}
