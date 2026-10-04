import type { Result } from "@/types";
import DeleteUser from "../Cloudflare/access/user/DeleteUser";
import ExecuteQuery from "../Database/ExecuteQuery";

export default async function (
    projectID: string,
    email: string,
    appID: string
): Promise<Result<null>> {
    email = email.toLowerCase();
    const access = await DeleteUser(appID, email);
    if (!access.success) return access;

    const result = await ExecuteQuery(
        "delete from ProjectsMember where userEmail=? and projectID=?;",
        [email, projectID]
    );
    if (!result.success) return result;
    if (result.data == 0) {
        return { success: false, data: "Member not found" };
    }
    return { success: true, data: null };
}
