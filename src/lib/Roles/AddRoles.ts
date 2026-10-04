import type { Result } from "@/types";
import ExecuteQuery from "../Database/ExecuteQuery";

export default async function (
    projectID: string,
    roleName: string,
    permission: string = ""
): Promise<Result<null>> {
    const result = await ExecuteQuery(
        "insert into ProjectRoles (roleID, projectID,roleName,permissions) values (?,?,?,?);",
        [crypto.randomUUID(), projectID, roleName, permission]
    );
    if (!result.success) return result;
    return { success: true, data: null };
}
