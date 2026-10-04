import type { ProjectStat, Result } from "@/types";
import ExecuteQuery from "../Database/ExecuteQuery";

export default function (): Promise<Result<ProjectStat[]>> {
    return ExecuteQuery<ProjectStat[]>(
        `select Project.name, Project.projectID,
            (select count(*) from ProjectRoles where projectID=Project.projectID) as roles,
            (select count(*) from ProjectsMember where projectID=Project.projectID) as members
         from Project order by Project.name;`
    );
}
