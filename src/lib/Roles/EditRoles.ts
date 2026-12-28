import type { Result } from "@/types";
import { eq } from "drizzle-orm";
import ExecuteQuery from "../Database/ExecuteQuery";
import { ProjectRoles } from "../Database/Schema";

export default async function (
    roleID: string,
    roleName: string,
    permission: string = ""
): Promise<Result<null>> {
    const result = await ExecuteQuery((db) =>
        db
            .update(ProjectRoles)
            .set({ roleName, permissions: permission })
            .where(eq(ProjectRoles.roleID, roleID))
            .returning({ roleID: ProjectRoles.roleID })
    );
    if (!result.success) return result;
    if (result.data.length == 0) {
        return { success: false, data: "Role not found" };
    }
    return { success: true, data: null };
}
