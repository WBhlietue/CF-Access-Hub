import type { Result } from "@/types";
import ExecuteQuery from "../Database/ExecuteQuery";

export default async function (
    userName: string,
    email: string
): Promise<Result<null>> {
    const result = await ExecuteQuery(
        "insert into Users (name, email) values (?,?);",
        [userName, email.toLowerCase()]
    );
    if (result.success) return { success: true, data: null };
    if (result.data == "UNIQUE constraint failed") {
        return { success: false, data: "Email already exists" };
    }
    return result;
}
