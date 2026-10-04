import type { Result } from "@/types";
import ExecuteQuery from "../Database/ExecuteQuery";

export default async function (
    roleID: string,
    roleName: string,
    permission: string = ""
): Promise<Result<null>> {
    const result = await ExecuteQuery(
        "update ProjectRoles set roleName = ?,permissions=? where roleID=?;",
        [roleName, permission, roleID]
    );
    if (!result.success) return result;
    if (result.data == 0) {
        return { success: false, data: "Role not found" };
    }
    return { success: true, data: null };
}
