import type { Member, Result } from "@/types";
import { eq } from "drizzle-orm";
import ExecuteQuery from "../Database/ExecuteQuery";
import { ProjectRoles, ProjectsMember, Users } from "../Database/Schema";

export default function (projectID: string): Promise<Result<Member[]>> {
    return ExecuteQuery((db) =>
        db
            .select({
                email: Users.email,
                userName: Users.name,
                projectID: ProjectsMember.projectID,
                roleID: ProjectRoles.roleID,
                roleName: ProjectRoles.roleName,
                permissions: ProjectRoles.permissions,
            })
            .from(ProjectsMember)
            .innerJoin(Users, eq(ProjectsMember.userEmail, Users.email))
            .innerJoin(
                ProjectRoles,
                eq(ProjectsMember.roleID, ProjectRoles.roleID)
            )
            .where(eq(ProjectsMember.projectID, projectID))
    );
}
