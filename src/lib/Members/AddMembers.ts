import type { Result } from "@/types";
import { and, eq } from "drizzle-orm";
import AddUser from "../Cloudflare/access/user/AddUser";
import ExecuteQuery from "../Database/ExecuteQuery";
import { ProjectsMember } from "../Database/Schema";

export default async function (
    projectID: string,
    email: string,
    roleID: string,
    appID: string
): Promise<Result<null>> {
    email = email.toLowerCase();
    const result = await ExecuteQuery((db) =>
        db.insert(ProjectsMember).values({
            userEmail: email,
            roleID,
            projectID,
        })
    );
    if (!result.success) {
        if (result.data == "UNIQUE constraint failed") {
            return {
                success: false,
                data: "User is already a member of this project",
            };
        }
        return result;
    }

    const access = await AddUser(appID, email);
    if (access.success) return { success: true, data: null };

    await ExecuteQuery((db) =>
        db
            .delete(ProjectsMember)
            .where(
                and(
                    eq(ProjectsMember.userEmail, email),
                    eq(ProjectsMember.projectID, projectID)
                )
            )
    );
    return access;
}
