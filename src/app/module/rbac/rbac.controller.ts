import { Role } from "@prisma/client";
import { Request, Response } from "express";
import status from "http-status";
import AppError from "../../errorHelpers/AppError";
import { catchAsync } from "../../shared/catchAsync";
import { sendResponse } from "../../shared/sendResponse";
import { rbacService } from "./rbac.service";
import { rbacValidation } from "./rbac.validation";

const getPermissions = catchAsync(async (_req: Request, res: Response) => {
    const permissions = rbacService.getPermissions();

    sendResponse(res, {
        httpStatusCode: status.OK,
        success: true,
        message: "Permissions fetched successfully",
        data: { permissions },
    });
});

const getRoles = catchAsync(async (_req: Request, res: Response) => {
    const roles = await rbacService.getRoles();

    sendResponse(res, {
        httpStatusCode: status.OK,
        success: true,
        message: "Roles fetched successfully",
        data: { roles },
    });
});

const createRole = catchAsync(async (req: Request, res: Response) => {
    const parsed = rbacValidation.createRole.parse(req.body);
    const role = await rbacService.createRole(parsed);

    sendResponse(res, {
        httpStatusCode: status.CREATED,
        success: true,
        message: "Role created successfully",
        data: { role },
    });
});

const updateRole = catchAsync(async (req: Request, res: Response) => {
    const parsed = rbacValidation.updateRole.parse(req.body);
    const role = await rbacService.updateRole(String(req.params.id), parsed);

    sendResponse(res, {
        httpStatusCode: status.OK,
        success: true,
        message: "Role updated successfully",
        data: { role },
    });
});

const deleteRole = catchAsync(async (req: Request, res: Response) => {
    const result = await rbacService.deleteRole(String(req.params.id));

    sendResponse(res, {
        httpStatusCode: status.OK,
        success: true,
        message: "Role deleted successfully",
        data: result,
    });
});

const getUsers = catchAsync(async (req: Request, res: Response) => {
    const search = typeof req.query.search === "string" ? req.query.search : undefined;
    const users = await rbacService.getUsers(search);

    sendResponse(res, {
        httpStatusCode: status.OK,
        success: true,
        message: "Users fetched successfully",
        data: { users },
    });
});

const assignUserRole = catchAsync(async (req: Request, res: Response) => {
    const requesterRole = req.user?.role;
    if (!requesterRole) {
        throw new AppError(status.UNAUTHORIZED, "Unauthorized");
    }

    const parsed = rbacValidation.assignUserRole.parse(req.body);
    const user = await rbacService.assignUserRole(
        String(req.params.id),
        parsed.customRoleId,
        requesterRole as Role
    );

    sendResponse(res, {
        httpStatusCode: status.OK,
        success: true,
        message: "User role updated successfully",
        data: { user },
    });
});

export const rbacController = {
    getPermissions,
    getRoles,
    createRole,
    updateRole,
    deleteRole,
    getUsers,
    assignUserRole,
};
