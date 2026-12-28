import type { Result } from "@/types";
import ExecuteQuery from "../Database/ExecuteQuery";
import { ProjectRoles } from "../Database/Schema";

export default async function (
    projectID: string,
    roleName: string,
    permission: string = ""
): Promise<Result<null>> {
    const result = await ExecuteQuery((db) =>
        db.insert(ProjectRoles).values({
            roleID: crypto.randomUUID(),
            projectID,
            roleName,
            permissions: permission,
        })
    );
    if (!result.success) return result;
    return { success: true, data: null };
}
