import { NotFoundView } from "../../../components/not-found-view";
import { resources } from "../../../lib/i18n";

export default function NotFound() {
  // This file gets no params, so the view picks the language from the address.
  return (
    <NotFoundView
      texts={{
        en: resources.en.notFound,
        es: resources.es.notFound,
        fr: resources.fr.notFound,
        pt: resources.pt.notFound,
        ru: resources.ru.notFound,
      }}
    />
  );
}
