import type { Project, Result } from "@/types";
import ExecuteQuery from "@/lib/Database/ExecuteQuery";
import { Project as ProjectTable } from "@/lib/Database/Schema";

export default function (): Promise<Result<Project[]>> {
    return ExecuteQuery((db) => db.select().from(ProjectTable));
}
