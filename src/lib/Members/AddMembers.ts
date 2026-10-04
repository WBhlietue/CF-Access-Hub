import type { Result } from "@/types";
import AddUser from "../Cloudflare/access/user/AddUser";
import ExecuteQuery from "../Database/ExecuteQuery";

export default async function (
    projectID: string,
    email: string,
    roleID: string,
    appID: string
): Promise<Result<null>> {
    email = email.toLowerCase();
    const result = await ExecuteQuery(
        "insert into ProjectsMember (userEmail, roleID, projectID) values (?,?,?);",
        [email, roleID, projectID]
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

    await ExecuteQuery(
        "delete from ProjectsMember where userEmail=? and projectID=?;",
        [email, projectID]
    );
    return access;
}
