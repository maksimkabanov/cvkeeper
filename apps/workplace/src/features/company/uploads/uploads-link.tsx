import { useEffect, useState } from "react";
import { Badge, Button } from "@mantine/core";
import { Files } from "lucide-react";
import { Link } from "react-router-dom";
import { ResumeUploadsService } from "@repo/api-client";
import { useProfileT } from "../../profile-data/i18n";
import { UPLOADS_ROUTE } from "./route";

/** Leads to the upload of many resumes, with the number of files that wait for a decision. */
export function UploadsLink() {
  const { tr } = useProfileT();
  const [waiting, setWaiting] = useState(0);
  useEffect(() => {
    let left = false;
    ResumeUploadsService.uploadsControllerList().then(
      ({ items }) => !left && setWaiting(items.filter(({ status }) => status === "DONE").length),
      // The page itself tells what is wrong
      () => undefined,
    );
    return () => {
      left = true;
    };
  }, []);
  return (
    <Button
      component={Link}
      to={UPLOADS_ROUTE}
      variant="default"
      leftSection={<Files size={16} />}
      rightSection={
        waiting > 0 && (
          <Badge component="span" size="sm" tt="none" aria-label={tr("company.uploads.waiting", { count: waiting })}>
            {waiting}
          </Badge>
        )
      }
      className="max-md:w-full"
    >
      {tr("company.uploads.title")}
    </Button>
  );
}
