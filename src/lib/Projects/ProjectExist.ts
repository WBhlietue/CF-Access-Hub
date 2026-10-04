import type { Project, Result } from "@/types";
import ExecuteQuery from "@/lib/Database/ExecuteQuery";

export default function (name: string): Promise<Result<Project[]>> {
    return ExecuteQuery<Project[]>("select * from Project where name=?;", [
        name,
    ]);
}
