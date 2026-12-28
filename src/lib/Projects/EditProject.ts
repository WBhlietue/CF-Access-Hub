import type { Result } from "@/types";
import { eq } from "drizzle-orm";
import ExecuteQuery from "@/lib/Database/ExecuteQuery";
import { Project } from "@/lib/Database/Schema";

export default async function (
    id: string,
    name: string,
    description: string
): Promise<Result<null>> {
    const result = await ExecuteQuery((db) =>
        db
            .update(Project)
            .set({ name, description })
            .where(eq(Project.projectID, id))
            .returning({ projectID: Project.projectID })
    );
    if (!result.success) {
        if (result.data == "UNIQUE constraint failed") {
            return { success: false, data: "Project name must be unique" };
        }
        return result;
    }
    if (result.data.length == 0) {
        return { success: false, data: "Project not found" };
    }
    return { success: true, data: null };
}
