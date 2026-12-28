import type { Result } from "@/types";
import { and, eq } from "drizzle-orm";
import DeleteUser from "../Cloudflare/access/user/DeleteUser";
import ExecuteQuery from "../Database/ExecuteQuery";
import { ProjectsMember } from "../Database/Schema";

export default async function (
    projectID: string,
    email: string,
    appID: string
): Promise<Result<null>> {
    email = email.toLowerCase();
    const access = await DeleteUser(appID, email);
    if (!access.success) return access;

    const result = await ExecuteQuery((db) =>
        db
            .delete(ProjectsMember)
            .where(
                and(
                    eq(ProjectsMember.userEmail, email),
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
