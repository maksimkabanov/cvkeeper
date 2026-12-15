import { useProfileT } from "../../i18n";
import { ArrayEditor } from "../array-editor";
import type { Item, ListSection } from "./definitions";
import { ItemFields } from "./item-fields";

/** A section that is a plain list of items, laid out by its definition. */
export function ListSectionForm({ section }: { section: ListSection }) {
  const { tr } = useProfileT();
  return (
    <ArrayEditor<Item>
      path={[section.id]}
      createItem={() => ({})}
      addLabel={tr(`profileEditor.sections.${section.id}.add`)}
      emptyText={tr(`profileEditor.sections.${section.id}.empty`)}
      itemTitle={(item) => section.heading(item, tr("profileEditor.present"))}
      renderItem={(index) => (
        <ItemFields section={section.id} base={[section.id, index]} fields={section.fields} />
      )}
    />
  );
}
