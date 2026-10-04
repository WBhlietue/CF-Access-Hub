export type Result<T = any> =
    | { success: true; data: T }
    | { success: false; data: string };

export type Project = {
    projectID: string;
    name: string;
    description: string;
    appID: string;
};

export type Role = {
    roleID: string;
    projectID: string;
    roleName: string;
    permissions: string;
};

export type User = {
    name: string;
    email: string;
    isSystemAdmin?: number;
    systemPermissions?: string;
    isSuperAdmin?: number;
};

export type Member = {
    email: string;
    projectID: string;
    roleID: string;
    userName: string;
    roleName: string;
    permissions: string;
};

export type Worker = {
    id: string;
};

export type Stats = {
    projects: number;
    roles: number;
    users: number;
    members: number;
};

export type ProjectStat = {
    name: string;
    projectID: string;
    roles: number;
    members: number;
};
