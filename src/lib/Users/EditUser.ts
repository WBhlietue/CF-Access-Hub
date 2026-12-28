import type { Result } from "@/types";
import { eq } from "drizzle-orm";
import ExecuteQuery from "../Database/ExecuteQuery";
import { Users } from "../Database/Schema";

export default async function (
    email: string,
    userName: string
): Promise<Result<null>> {
    const result = await ExecuteQuery((db) =>
        db
            .update(Users)
            .set({ name: userName })
            .where(eq(Users.email, email.toLowerCase()))
            .returning({ email: Users.email })
    );
    if (!result.success) return result;
    if (result.data.length == 0) {
        return { success: false, data: "User not found" };
    }
    return { success: true, data: null };
}
