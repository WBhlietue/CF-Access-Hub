import type { Result, User } from "@/types";
import ExecuteQuery from "../Database/ExecuteQuery";

export default function (email: string): Promise<Result<User[]>> {
    return ExecuteQuery<User[]>("select * from Users where email = ?;", [
        email.toLowerCase(),
    ]);
}
