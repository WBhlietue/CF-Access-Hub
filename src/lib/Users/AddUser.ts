import type { Result } from "@/types";
import ExecuteQuery from "../Database/ExecuteQuery";
import { Users } from "../Database/Schema";

export default async function (
    userName: string,
    email: string
): Promise<Result<null>> {
    const result = await ExecuteQuery((db) =>
        db.insert(Users).values({
            name: userName,
            email: email.toLowerCase(),
        })
    );
    if (result.success) return { success: true, data: null };
    if (result.data == "UNIQUE constraint failed") {
        return { success: false, data: "Email already exists" };
    }
    return result;
}
