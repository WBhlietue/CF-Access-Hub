import type { Result, Role } from "@/types";
import ExecuteQuery from "../Database/ExecuteQuery";

export default function (projectID: string): Promise<Result<Role[]>> {
    return ExecuteQuery<Role[]>(
        "select * from ProjectRoles where projectID=?;",
        [projectID]
    );
}
