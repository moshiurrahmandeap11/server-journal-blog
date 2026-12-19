import { Role, TeamApplicationStatus } from "@prisma/client";
import { Request, Response } from "express";
import status from "http-status";
import AppError from "../../errorHelpers/AppError";
import { catchAsync } from "../../shared/catchAsync";
import { sendResponse } from "../../shared/sendResponse";
import { teamService } from "./team.service";
import { teamValidation } from "./team.validation";

const getTeamMembers = catchAsync(async (_req: Request, res: Response) => {
    const members = await teamService.getTeamMembers();

    sendResponse(res, {
        httpStatusCode: status.OK,
        success: true,
        message: "Team members fetched successfully",
        data: { members },
    });
});

const createTeamMember = catchAsync(async (req: Request, res: Response) => {
    const parsed = teamValidation.createTeamMember.parse(req.body);
    const member = await teamService.createTeamMember(parsed, req.file);

    sendResponse(res, {
        httpStatusCode: status.CREATED,
        success: true,
        message: "Team member added successfully",
        data: { member },
    });
});

const deleteTeamMember = catchAsync(async (req: Request, res: Response) => {
    const result = await teamService.deleteTeamMember(String(req.params.id));

    sendResponse(res, {
        httpStatusCode: status.OK,
        success: true,
        message: "Team member deleted successfully",
        data: result,
    });
});

const applyForTeam = catchAsync(async (req: Request, res: Response) => {
    const userId = req.user?.userId;
    if (!userId) {
        throw new AppError(status.UNAUTHORIZED, "Sign in required to apply");
    }

    const application = await teamService.applyForTeam(userId, req.file);

    sendResponse(res, {
        httpStatusCode: status.CREATED,
        success: true,
        message: "CV submitted successfully",
        data: { application },
    });
});

const getMyApplications = catchAsync(async (req: Request, res: Response) => {
    const userId = req.user?.userId;
    if (!userId) {
        throw new AppError(status.UNAUTHORIZED, "Unauthorized");
    }

    const applications = await teamService.getMyApplications(userId);

    sendResponse(res, {
        httpStatusCode: status.OK,
        success: true,
        message: "Your applications fetched successfully",
        data: { applications },
    });
});

const getApplications = catchAsync(async (req: Request, res: Response) => {
    const statusFilter =
        typeof req.query.status === "string" && req.query.status in TeamApplicationStatus
            ? (req.query.status as TeamApplicationStatus)
            : undefined;

    const applications = await teamService.getApplications(statusFilter);

    sendResponse(res, {
        httpStatusCode: status.OK,
        success: true,
        message: "Team applications fetched successfully",
        data: { applications },
    });
});

const updateApplicationStatus = catchAsync(async (req: Request, res: Response) => {
    const parsed = teamValidation.updateApplicationStatus.parse(req.body);
    const application = await teamService.updateApplicationStatus(
        String(req.params.id),
        parsed
    );

    sendResponse(res, {
        httpStatusCode: status.OK,
        success: true,
        message: "Application status updated successfully",
        data: { application },
    });
});

const deleteApplication = catchAsync(async (req: Request, res: Response) => {
    const result = await teamService.deleteApplication(String(req.params.id));

    sendResponse(res, {
        httpStatusCode: status.OK,
        success: true,
        message: "Application deleted successfully",
        data: result,
    });
});

const getApplicationCv = catchAsync(async (req: Request, res: Response) => {
    const requesterId = req.user?.userId;
    const requesterRole = req.user?.role;
    if (!requesterId || !requesterRole) {
        throw new AppError(status.UNAUTHORIZED, "Unauthorized");
    }

    const { buffer, fileName } = await teamService.getApplicationCv(
        String(req.params.id),
        requesterId,
        requesterRole as Role,
        req.user?.permissions ?? []
    );

    const safeFileName = fileName.replace(/[^a-zA-Z0-9._-]/g, "_");
    const isDownload = req.query.download === "1" || req.query.download === "true";

    res.setHeader("Content-Type", "application/pdf");
    res.setHeader(
        "Content-Disposition",
        `${isDownload ? "attachment" : "inline"}; filename="${safeFileName}"`
    );
    res.setHeader("Cache-Control", "private, no-store");
    res.status(status.OK).send(buffer);
});

export const teamController = {
    getTeamMembers,
    createTeamMember,
    deleteTeamMember,
    applyForTeam,
    getMyApplications,
    getApplications,
    updateApplicationStatus,
    deleteApplication,
    getApplicationCv,
};
