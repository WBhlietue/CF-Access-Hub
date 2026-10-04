import type { Result } from "@/types";
import { env } from "cloudflare:workers";
import DeleteApp from "../Cloudflare/access/DeleteApp";
import ExecuteQuery from "../Database/ExecuteQuery";

export default async function (
    id: string,
    appID: string
): Promise<Result<null>> {
    if (id === env.PROJECT_ID) {
        return {
            success: false,
            data: "The panel's own project cannot be removed",
        };
    }

    const used = await ExecuteQuery<{ roles: number; members: number }[]>(
        `select (select count(*) from ProjectRoles where projectID=?) as roles,
                (select count(*) from ProjectsMember where projectID=?) as members;`,
        [id, id]
    );
    if (!used.success) return used;
    if (used.data[0].roles > 0 || used.data[0].members > 0) {
        return {
            success: false,
            data: `Project still has ${used.data[0].roles} role(s) and ${used.data[0].members} member(s). Remove them first.`,
        };
    }

    const deleted = await DeleteApp(appID);
    if (!deleted.success) return deleted;

    const result = await ExecuteQuery(
        "delete from Project where projectID = ?;",
        [id]
    );
    if (!result.success) return result;
    if (result.data == 0) {
        return { success: false, data: "Project not found" };
    }
    return { success: true, data: null };
}
