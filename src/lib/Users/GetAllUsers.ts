import type { Result, User } from "@/types";
import ExecuteQuery from "../Database/ExecuteQuery";

export default function (): Promise<Result<User[]>> {
    return ExecuteQuery<User[]>("select name, email, isSuperAdmin from Users;");
}
