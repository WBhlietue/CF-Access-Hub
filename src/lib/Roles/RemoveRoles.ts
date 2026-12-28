import type { Result } from "@/types";
import { count, eq } from "drizzle-orm";
import ExecuteQuery from "../Database/ExecuteQuery";
import { ProjectRoles, ProjectsMember } from "../Database/Schema";

export default async function (roleID: string): Promise<Result<null>> {
    const used = await ExecuteQuery(async (db) => {
        const [row] = await db
            .select({ total: count() })
            .from(ProjectsMember)
            .where(eq(ProjectsMember.roleID, roleID));
        return row.total;
    });
    if (!used.success) return used;
    if (used.data > 0) {
        return {
            success: false,
            data: `Role is used by ${used.data} member(s). Remove them first.`,
        };
    }

    const result = await ExecuteQuery((db) =>
        db
            .delete(ProjectRoles)
            .where(eq(ProjectRoles.roleID, roleID))
            .returning({ roleID: ProjectRoles.roleID })
    );
    if (!result.success) return result;
    if (result.data.length == 0) {
        return { success: false, data: "Role not found" };
    }
    return { success: true, data: null };
}
