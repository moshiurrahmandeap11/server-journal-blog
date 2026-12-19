import { Role } from "@prisma/client";

export interface IPermissionDefinition {
    key: PermissionKey;
    label: string;
    group: string;
    description: string;
}

export const PERMISSIONS = [
    {
        key: "hero.manage",
        label: "Manage Hero Media",
        group: "Content",
        description: "Upload, reorder, and delete homepage hero images and videos.",
    },
    {
        key: "articles.manage",
        label: "Manage Articles",
        group: "Content",
        description: "Create, edit, and delete news articles.",
    },
    {
        key: "photos.manage",
        label: "Manage Photos",
        group: "Content",
        description: "Upload and delete gallery photographs.",
    },
    {
        key: "videos.manage",
        label: "Manage Videos",
        group: "Content",
        description: "Upload, fetch YouTube metadata, and delete videos.",
    },
    {
        key: "categories.manage",
        label: "Manage Categories",
        group: "Content",
        description: "Create, update, and delete sport and article categories.",
    },
    {
        key: "bio.manage",
        label: "Manage Bio & Intro Video",
        group: "Content",
        description: "Update journalist biography details and intro video.",
    },
    {
        key: "team.manage",
        label: "Manage Team Members",
        group: "Team",
        description: "Add and remove public team member profiles.",
    },
    {
        key: "applications.manage",
        label: "Manage Team Applications",
        group: "Team",
        description: "Review, view CVs, update status, and delete team applications.",
    },
    {
        key: "newsletter.manage",
        label: "Manage Newsletter",
        group: "Audience",
        description: "View and remove newsletter subscribers.",
    },
    {
        key: "translate.use",
        label: "Use Translation Tool",
        group: "Tools",
        description: "Use the admin text translation utility.",
    },
    {
        key: "settings.manage",
        label: "Manage Site Settings",
        group: "System",
        description: "Update site branding, logo, favicon, and global settings.",
    },
    {
        key: "rbac.manage",
        label: "Manage Roles & Permissions",
        group: "System",
        description: "Create, edit, and delete custom roles and assign them to users.",
    },
] as const;

export type PermissionKey = (typeof PERMISSIONS)[number]["key"];

export const ALL_PERMISSION_KEYS: PermissionKey[] = PERMISSIONS.map((p) => p.key);

export const PERMISSION_KEY_SET = new Set<string>(ALL_PERMISSION_KEYS);

export const DEFAULT_ROLES: Array<{
    slug: string;
    name: string;
    description: string;
    permissions: PermissionKey[];
    isSystem: boolean;
}> = [
    {
        slug: "moderator",
        name: "Moderator",
        description: "Can manage articles, photos, videos, and use translation tools.",
        permissions: [
            "articles.manage",
            "photos.manage",
            "videos.manage",
            "translate.use",
        ],
        isSystem: false,
    },
    {
        slug: "editor",
        name: "Editor",
        description: "Full content management including hero media, categories, and bio.",
        permissions: [
            "hero.manage",
            "articles.manage",
            "photos.manage",
            "videos.manage",
            "categories.manage",
            "bio.manage",
            "translate.use",
        ],
        isSystem: false,
    },
    {
        slug: "manager",
        name: "Manager",
        description: "Manages content, team members, applications, and newsletter subscribers.",
        permissions: [
            "hero.manage",
            "articles.manage",
            "photos.manage",
            "videos.manage",
            "categories.manage",
            "team.manage",
            "applications.manage",
            "bio.manage",
            "newsletter.manage",
            "translate.use",
        ],
        isSystem: false,
    },
];

export const computeUserPermissions = (
    role: Role,
    customRole?: { permissions?: string[] | null } | null
): string[] => {
    if (role === Role.admin) {
        return [...ALL_PERMISSION_KEYS];
    }

    if (!customRole?.permissions?.length) {
        return [];
    }

    return Array.from(new Set(customRole.permissions));
};
