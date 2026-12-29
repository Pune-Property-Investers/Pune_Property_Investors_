import { PropertyService } from "../services/propertyService.js";
import { TrashService } from "../services/trashService.js";
import { validatePropertyDTO, validatePropertyFilterDTO } from "../dtos/PropertyDTO.js";
import { renderSuccess } from "../views/responseView.js";

/**
 * Property Controller
 * Lean HTTP Controller: delegating to DTOs for validation and Services for business logic.
 */

export const getAllProperties = async (req, res, next) => {
    try {
        const filterDTO = validatePropertyFilterDTO(req.query);
        const properties = await PropertyService.getProperties(filterDTO);
        const allProperties = req.query.view === "links"
            ? properties.map(({ id, slug, title, projectName }) => ({ id, slug, title, projectName }))
            : properties;

        const page = req.query.page ? Math.max(1, parseInt(req.query.page, 10) || 1) : null;
        const limit = req.query.limit ? Math.max(1, Math.min(100, parseInt(req.query.limit, 10) || 20)) : null;

        if (page !== null || limit !== null) {
            const effectivePage = page || 1;
            const effectiveLimit = limit || 20;
            const start = (effectivePage - 1) * effectiveLimit;
            const paginated = allProperties.slice(start, start + effectiveLimit);
            return renderSuccess(res, paginated, "Properties retrieved successfully", 200, {
                count: paginated.length,
                total: allProperties.length,
                page: effectivePage,
                limit: effectiveLimit,
                totalPages: Math.ceil(allProperties.length / effectiveLimit),
                filters: filterDTO
            });
        }

        return renderSuccess(res, allProperties, "Properties retrieved successfully", 200, {
            count: allProperties.length,
            filters: filterDTO
        });
    } catch (error) {
        next(error);
    }
};

export const getPropertyBySlug = async (req, res, next) => {
    try {
        const { slug } = req.params;
        const property = await PropertyService.getPropertyBySlugOrId(slug);
        return renderSuccess(res, property, "Property details retrieved successfully");
    } catch (error) {
        next(error);
    }
};

export const createProperty = async (req, res, next) => {
    try {
        const propertyDTO = validatePropertyDTO(req.body, false);
        const newProperty = await PropertyService.createProperty(propertyDTO);
        return renderSuccess(res, newProperty, "Property created successfully", 201);
    } catch (error) {
        next(error);
    }
};

export const updateProperty = async (req, res, next) => {
    try {
        const { id } = req.params;
        const updateDTO = validatePropertyDTO(req.body, true);
        const updated = await PropertyService.updateProperty(id, updateDTO);
        return renderSuccess(res, updated, "Property updated successfully");
    } catch (error) {
        next(error);
    }
};

export const deleteProperty = async (req, res, next) => {
    try {
        const { id } = req.params;
        const result = await TrashService.softDelete({
            moduleKey: "properties",
            id,
            actor: req.user,
            reason: req.body?.reason || req.query?.reason,
        });
        return renderSuccess(res, result, "Property moved to Trash Bin");
    } catch (error) {
        next(error);
    }
};
