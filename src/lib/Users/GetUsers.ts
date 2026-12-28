import type { Result, User } from "@/types";
import { eq } from "drizzle-orm";
import ExecuteQuery from "../Database/ExecuteQuery";
import { Users } from "../Database/Schema";

export default function (email: string): Promise<Result<User[]>> {
    return ExecuteQuery((db) =>
        db
            .select()
            .from(Users)
            .where(eq(Users.email, email.toLowerCase()))
    );
}
