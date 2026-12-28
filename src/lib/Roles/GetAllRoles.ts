import type { Result, Role } from "@/types";
import { eq } from "drizzle-orm";
import ExecuteQuery from "../Database/ExecuteQuery";
import { ProjectRoles } from "../Database/Schema";

export default function (projectID: string): Promise<Result<Role[]>> {
    return ExecuteQuery((db) =>
        db
            .select()
            .from(ProjectRoles)
            .where(eq(ProjectRoles.projectID, projectID))
    );
}
