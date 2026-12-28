import type { Result, User } from "@/types";
import ExecuteQuery from "../Database/ExecuteQuery";
import { Users } from "../Database/Schema";

export default function (): Promise<Result<User[]>> {
    return ExecuteQuery((db) =>
        db
            .select({
                name: Users.name,
                email: Users.email,
                isSuperAdmin: Users.isSuperAdmin,
            })
            .from(Users)
    );
}
