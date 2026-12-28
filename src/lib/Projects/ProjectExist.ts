import type { Project, Result } from "@/types";
import { eq } from "drizzle-orm";
import ExecuteQuery from "@/lib/Database/ExecuteQuery";
import { Project as ProjectTable } from "@/lib/Database/Schema";

export default function (name: string): Promise<Result<Project[]>> {
    return ExecuteQuery((db) =>
        db.select().from(ProjectTable).where(eq(ProjectTable.name, name))
    );
}
