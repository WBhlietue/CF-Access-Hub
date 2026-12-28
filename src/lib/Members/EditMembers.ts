import type { Result } from "@/types";
import { and, eq } from "drizzle-orm";
import ExecuteQuery from "../Database/ExecuteQuery";
import { ProjectRoles, ProjectsMember } from "../Database/Schema";

export default async function (
    projectID: string,
    email: string,
    roleID: string
): Promise<Result<null>> {
    const role = await ExecuteQuery((db) =>
        db
            .select({ roleID: ProjectRoles.roleID })
            .from(ProjectRoles)
            .where(
                and(
                    eq(ProjectRoles.roleID, roleID),
                    eq(ProjectRoles.projectID, projectID)
                )
            )
    );
    if (!role.success) return role;
    if (role.data.length == 0) {
        return { success: false, data: "Role not found in this project" };
    }

    const result = await ExecuteQuery((db) =>
        db
            .update(ProjectsMember)
            .set({ roleID })
            .where(
                and(
                    eq(ProjectsMember.userEmail, email.toLowerCase()),
                    eq(ProjectsMember.projectID, projectID)
                )
            )
            .returning({ userEmail: ProjectsMember.userEmail })
    );
    if (!result.success) return result;
    if (result.data.length == 0) {
        return { success: false, data: "Member not found" };
    }
    return { success: true, data: null };
}
