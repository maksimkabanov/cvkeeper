import { Text } from "@mantine/core";
import { ProfileDataService } from "@repo/api-client";
import { useCompany } from "../../company/use-company";
import { PagedSelect } from "../../lists/paged-select";
import { ProfileHeading, type NamedProfile } from "../../profile-data/components/profile-heading";
import { useProfileT } from "../../profile-data/i18n";
import { profileHeading } from "../../profile-data/model/names";

/**
 * Picks profile data from the user's list of summaries, which it reads itself:
 * page by page as the dropdown scrolls, searched by title, project and
 * employee on the server. Options are named like the cards of `/profiles`.
 */
export function ProfilePicker({
  value,
  onChange,
}: {
  /** The chosen profile; shown even when its page is not loaded. */
  value: NamedProfile | undefined;
  onChange: (profile: NamedProfile) => void;
}) {
  const { tr } = useProfileT();
  const { manages } = useCompany();
  const headingOf = (profile: NamedProfile) => profileHeading(profile, manages ? "COMPANY" : "PERSONAL");
  // The field holds only what leads; the rest of the chosen name is below it.
  const notes = value && [value.project, ...headingOf(value).details].filter(Boolean);

  return (
    <div>
      <PagedSelect<NamedProfile>
        label={tr("resumeEditor.profileLabel")}
        description={tr("resumeEditor.profileHint")}
        // On narrow screens the field stands over the resume and leaves the room to it
        classNames={{ description: "max-lg:hidden" }}
        value={value}
        onChange={(profile) => profile && onChange(profile)}
        labelOf={(profile) => headingOf(profile).main}
        renderItem={(profile) => <ProfileHeading profile={profile} size="sm" />}
        keyOf={(search) => ["profiles", { search }]}
        fetchPage={(search, cursor, signal) =>
          ProfileDataService.profileDataControllerFindPage(undefined, cursor, search, undefined, undefined, undefined, undefined, undefined, signal)
        }
        notFound={tr("resumeEditor.noProfileMatch")}
      />
      {notes && notes.length > 0 && (
        <Text size="xs" c="dimmed" mt={4} className="wrap-anywhere max-lg:hidden">
          {notes.join(" · ")}
        </Text>
      )}
    </div>
  );
}
