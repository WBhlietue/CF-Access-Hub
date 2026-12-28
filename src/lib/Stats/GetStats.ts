import type { Result, Stats } from "@/types";
import { count } from "drizzle-orm";
import ExecuteQuery from "../Database/ExecuteQuery";
import { Project, ProjectRoles, ProjectsMember, Users } from "../Database/Schema";

export default function (): Promise<Result<Stats[]>> {
    return ExecuteQuery(async (db) => {
        const [[projects], [roles], [users], [members]] = await Promise.all([
            db.select({ total: count() }).from(Project),
            db.select({ total: count() }).from(ProjectRoles),
            db.select({ total: count() }).from(Users),
            db.select({ total: count() }).from(ProjectsMember),
        ]);
        return [
            {
                projects: projects.total,
                roles: roles.total,
                users: users.total,
                members: members.total,
            },
        ];
    });
}
