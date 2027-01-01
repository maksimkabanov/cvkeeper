import { Button } from "@mantine/core";
import { Sparkles } from "lucide-react";
import { Link } from "react-router";
import { useProfileT } from "../profile-data/i18n";
import { useHasSkills } from "../skills/use-has-skills";
import { useTailoringEnabled } from "../tailoring/use-tailoring-enabled";
import { PICK_ROUTE } from "../waiting-results/model/results";

/** The way to a resume picked for a vacancy, for who has a history; nothing for the others. */
export function OpenPick() {
  const { tr } = useProfileT();
  const hasHistory = useHasSkills();
  const enabled = useTailoringEnabled(hasHistory);
  if (!enabled) return null;
  return (
    <div>
      <Button variant="default" leftSection={<Sparkles size={16} />} component={Link} to={PICK_ROUTE}>
        {tr("pick.openHere")}
      </Button>
    </div>
  );
}
