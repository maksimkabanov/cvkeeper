import en from "./messages/en.json";
import ru from "./messages/ru.json";
import es from "./messages/es.json";

type Messages = typeof en | typeof ru | typeof es;

declare global {
  interface IntlMessages extends Messages {}
}
