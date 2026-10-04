import type { Member, Result } from "@/types";
import ExecuteQuery from "../Database/ExecuteQuery";

export default function (projectID: string): Promise<Result<Member[]>> {
    return ExecuteQuery<Member[]>(
        `select Users.email, Users.name as userName, ProjectsMember.projectID,
                ProjectRoles.roleID, ProjectRoles.roleName, ProjectRoles.permissions
         from ProjectsMember
         inner join Users on ProjectsMember.userEmail=Users.email
         inner join ProjectRoles on ProjectsMember.roleID=ProjectRoles.roleID
         where ProjectsMember.projectID=?;`,
        [projectID]
    );
}
