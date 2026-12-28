import type { ProjectStat, Result } from "@/types";
import { sql } from "drizzle-orm";
import ExecuteQuery from "../Database/ExecuteQuery";
import { Project, ProjectRoles, ProjectsMember } from "../Database/Schema";

export default function (): Promise<Result<ProjectStat[]>> {
    return ExecuteQuery((db) =>
        db
            .select({
                name: Project.name,
                projectID: Project.projectID,
                roles: sql`(select count(*) from ${ProjectRoles} where ${ProjectRoles.projectID} = ${Project.projectID})`,
                members: sql`(select count(*) from ${ProjectsMember} where ${ProjectsMember.projectID} = ${Project.projectID})`,
            })
            .from(Project)
            .orderBy(Project.name)
    );
}
