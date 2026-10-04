import type { Result, Stats } from "@/types";
import ExecuteQuery from "../Database/ExecuteQuery";

export default function (): Promise<Result<Stats[]>> {
    return ExecuteQuery<Stats[]>(
        `select
            (select count(*) from Project) as projects,
            (select count(*) from ProjectRoles) as roles,
            (select count(*) from Users) as users,
            (select count(*) from ProjectsMember) as members;`
    );
}
