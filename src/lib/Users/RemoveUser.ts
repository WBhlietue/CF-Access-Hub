import type { Result } from "@/types";
import { env } from "cloudflare:workers";
import ExecuteQuery from "../Database/ExecuteQuery";
import GetUsers from "./GetUsers";

export default async function (email: string): Promise<Result<null>> {
    email = email.toLowerCase();
    if (email === env.SUPER_ADMIN_EMAIL?.toLowerCase()) {
        return { success: false, data: "Super admin cannot be removed" };
    }

    const user = await GetUsers(email);
    if (!user.success) return user;
    if (user.data.length === 0) {
        return { success: false, data: "User not found" };
    }
    if (user.data[0].isSuperAdmin) {
        return { success: false, data: "Super admin cannot be removed" };
    }

    const used = await ExecuteQuery<{ total: number }[]>(
        "select count(*) as total from ProjectsMember where userEmail = ?;",
        [email]
    );
    if (!used.success) return used;
    if (used.data[0].total > 0) {
        return {
            success: false,
            data: `User is a member of ${used.data[0].total} project(s). Remove them first.`,
        };
    }

    const result = await ExecuteQuery("delete from Users where email = ?;", [
        email,
    ]);
    if (!result.success) return result;
    if (result.data == 0) {
        return { success: false, data: "User not found" };
    }
    return { success: true, data: null };
}
