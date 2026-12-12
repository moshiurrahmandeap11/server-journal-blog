import { CategoryType } from "@prisma/client";
import { Request, Response } from "express";
import status from "http-status";
import { catchAsync } from "../../shared/catchAsync";
import { sendResponse } from "../../shared/sendResponse";
import { categoryService } from "./category.service";
import { categoryValidation } from "./category.validation";

const getCategories = catchAsync(async (req: Request, res: Response) => {
    const type =
        typeof req.query.type === "string" && req.query.type in CategoryType
            ? (req.query.type as CategoryType)
            : undefined;

    const categories = await categoryService.getCategories(type);

    sendResponse(res, {
        httpStatusCode: status.OK,
        success: true,
        message: "Categories fetched successfully",
        data: { categories },
    });
});

const createCategory = catchAsync(async (req: Request, res: Response) => {
    const parsed = categoryValidation.createCategory.parse(req.body);
    const category = await categoryService.createCategory(parsed);

    sendResponse(res, {
        httpStatusCode: status.CREATED,
        success: true,
        message: "Category created successfully",
        data: { category },
    });
});

const updateCategory = catchAsync(async (req: Request, res: Response) => {
    const parsed = categoryValidation.updateCategory.parse(req.body);
    const category = await categoryService.updateCategory(String(req.params.id), parsed);

    sendResponse(res, {
        httpStatusCode: status.OK,
        success: true,
        message: "Category updated successfully",
        data: { category },
    });
});

const deleteCategory = catchAsync(async (req: Request, res: Response) => {
    const result = await categoryService.deleteCategory(String(req.params.id));

    sendResponse(res, {
        httpStatusCode: status.OK,
        success: true,
        message: "Category deleted successfully",
        data: result,
    });
});

export const categoryController = {
    getCategories,
    createCategory,
    updateCategory,
    deleteCategory,
};
