import type { Result } from "@/types";
import ExecuteQuery from "../Database/ExecuteQuery";

export default async function (
    email: string,
    userName: string
): Promise<Result<null>> {
    const result = await ExecuteQuery(
        "update Users set name=? where email=?;",
        [userName, email.toLowerCase()]
    );
    if (!result.success) return result;
    if (result.data == 0) {
        return { success: false, data: "User not found" };
    }
    return { success: true, data: null };
}
