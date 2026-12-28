import type { Result } from "@/types";
import { count, eq } from "drizzle-orm";
import { env } from "cloudflare:workers";
import DeleteApp from "../Cloudflare/access/DeleteApp";
import ExecuteQuery from "../Database/ExecuteQuery";
import { Project, ProjectRoles, ProjectsMember } from "../Database/Schema";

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

    const used = await ExecuteQuery(async (db) => {
        const [roles] = await db
            .select({ total: count() })
            .from(ProjectRoles)
            .where(eq(ProjectRoles.projectID, id));
        const [members] = await db
            .select({ total: count() })
            .from(ProjectsMember)
            .where(eq(ProjectsMember.projectID, id));
        return { roles: roles.total, members: members.total };
    });
    if (!used.success) return used;
    if (used.data.roles > 0 || used.data.members > 0) {
        return {
            success: false,
            data: `Project still has ${used.data.roles} role(s) and ${used.data.members} member(s). Remove them first.`,
        };
    }

    const deleted = await DeleteApp(appID);
    if (!deleted.success) return deleted;

    const result = await ExecuteQuery((db) =>
        db
            .delete(Project)
            .where(eq(Project.projectID, id))
            .returning({ projectID: Project.projectID })
    );
    if (!result.success) return result;
    if (result.data.length == 0) {
        return { success: false, data: "Project not found" };
    }
    return { success: true, data: null };
}
