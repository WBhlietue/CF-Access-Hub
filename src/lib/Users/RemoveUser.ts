import type { Result } from "@/types";
import { count, eq } from "drizzle-orm";
import { env } from "cloudflare:workers";
import ExecuteQuery from "../Database/ExecuteQuery";
import { Users, ProjectsMember } from "../Database/Schema";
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

    const used = await ExecuteQuery(async (db) => {
        const [row] = await db
            .select({ total: count() })
            .from(ProjectsMember)
            .where(eq(ProjectsMember.userEmail, email));
        return row.total;
    });
    if (!used.success) return used;
    if (used.data > 0) {
        return {
            success: false,
            data: `User is a member of ${used.data} project(s). Remove them first.`,
        };
    }

    const result = await ExecuteQuery((db) =>
        db
            .delete(Users)
            .where(eq(Users.email, email))
            .returning({ email: Users.email })
    );
    if (!result.success) return result;
    if (result.data.length == 0) {
        return { success: false, data: "User not found" };
    }
    return { success: true, data: null };
}
