create table Users(
    email text primary key not null,
    name text not null,
    isSuperAdmin int default 0
);

create table Project(
    projectID text primary key not null,
    name text not null unique,
    appID text not null,
    description text not null,
    aud text not null
);

create table ProjectRoles(
    roleID text primary key not null,
    projectID text not null,
    roleName text not null,
    permissions text not null,
    foreign key (projectID) references Project(projectID),
    unique(roleID, projectID)
);

create table ProjectsMember(
    userEmail text not null,
    roleID text not null,
    projectID text not null,
    foreign key (userEmail) references Users(email),
    foreign key (roleID, projectID) references ProjectRoles(roleID, projectID),
    foreign key ( projectID) references Project( projectID),
    unique(userEmail, projectID)
);