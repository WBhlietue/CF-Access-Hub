import type { Result } from "@/types";
import ExecuteQuery from "../Database/ExecuteQuery";

export default async function (
    projectID: string,
    email: string,
    roleID: string
): Promise<Result<null>> {
    const role = await ExecuteQuery<{ roleID: string }[]>(
        "select roleID from ProjectRoles where roleID=? and projectID=?;",
        [roleID, projectID]
    );
    if (!role.success) return role;
    if (role.data.length == 0) {
        return { success: false, data: "Role not found in this project" };
    }

    const result = await ExecuteQuery(
        "update ProjectsMember set roleID=? where userEmail=? and projectID=?;",
        [roleID, email.toLowerCase(), projectID]
    );
    if (!result.success) return result;
    if (result.data == 0) {
        return { success: false, data: "Member not found" };
    }
    return { success: true, data: null };
}
