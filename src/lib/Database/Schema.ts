import { foreignKey, integer, sqliteTable, text, unique } from "drizzle-orm/sqlite-core";

export const Users = sqliteTable("Users", {
    email: text("email").primaryKey().notNull(),
    name: text("name").notNull(),
    isSuperAdmin: integer("isSuperAdmin").default(0),
});

export const Project = sqliteTable("Project", {
    projectID: text("projectID").primaryKey().notNull(),
    name: text("name").notNull().unique(),
    appID: text("appID").notNull(),
    description: text("description").notNull(),
    aud: text("aud").notNull(),
});

export const ProjectRoles = sqliteTable(
    "ProjectRoles",
    {
        roleID: text("roleID").primaryKey().notNull(),
        projectID: text("projectID").notNull(),
        roleName: text("roleName").notNull(),
        permissions: text("permissions").notNull(),
    },
    (table) => [
        unique("ProjectRoles_roleID_projectID_unique").on(
            table.roleID,
            table.projectID
        ),
        foreignKey({
            columns: [table.projectID],
            foreignColumns: [Project.projectID],
            name: "ProjectRoles_projectID_fk",
        }),
    ]
);

export const ProjectsMember = sqliteTable(
    "ProjectsMember",
    {
        userEmail: text("userEmail").notNull(),
        roleID: text("roleID").notNull(),
        projectID: text("projectID").notNull(),
    },
    (table) => [
        unique("ProjectsMember_userEmail_projectID_unique").on(
            table.userEmail,
            table.projectID
        ),
        foreignKey({
            columns: [table.userEmail],
            foreignColumns: [Users.email],
            name: "ProjectsMember_userEmail_fk",
        }),
        foreignKey({
            columns: [table.roleID, table.projectID],
            foreignColumns: [ProjectRoles.roleID, ProjectRoles.projectID],
            name: "ProjectsMember_roleID_projectID_fk",
        }),
        foreignKey({
            columns: [table.projectID],
            foreignColumns: [Project.projectID],
            name: "ProjectsMember_projectID_fk",
        }),
    ]
);
