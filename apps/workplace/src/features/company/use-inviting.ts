import { useState } from "react";
import { AuthService } from "@repo/api-client";
import { inviteAll, type Invitee, type InviteReport } from "./invitations";

/** Sends invitations to several employees and tells how far it is. */
export function useInviting() {
  const [progress, setProgress] = useState<{ done: number; total: number }>();
  const [report, setReport] = useState<InviteReport>();

  const invite = async (people: Invitee[]) => {
    const total = people.length;
    setReport(undefined);
    setProgress({ done: 0, total });
    setReport(
      await inviteAll(
        people,
        ({ employee, email }) => AuthService.companyInvitationsControllerSend({ employeeId: employee.id, email }),
        (done) => setProgress({ done, total }),
      ),
    );
    setProgress(undefined);
  };

  return { progress, report, invite };
}
