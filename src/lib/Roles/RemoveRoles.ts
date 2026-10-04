import type { Result } from "@/types";
import ExecuteQuery from "../Database/ExecuteQuery";

export default async function (roleID: string): Promise<Result<null>> {
    const used = await ExecuteQuery<{ total: number }[]>(
        "select count(*) as total from ProjectsMember where roleID = ?;",
        [roleID]
    );
    if (!used.success) return used;
    if (used.data[0].total > 0) {
        return {
            success: false,
            data: `Role is used by ${used.data[0].total} member(s). Remove them first.`,
        };
    }

    const result = await ExecuteQuery(
        "delete from ProjectRoles where roleID = ?;",
        [roleID]
    );
    if (!result.success) return result;
    if (result.data == 0) {
        return { success: false, data: "Role not found" };
    }
    return { success: true, data: null };
}
