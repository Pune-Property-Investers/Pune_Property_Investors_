import { Router } from "express";
import multer from "multer";
import {
    listMedia,
    listFolders,
    createFolder,
    deleteFolder,
    moveFolders,
    getStorageStats,
    handleUpload,
    handleChunkUpload,
    updateMedia,
    deleteMedia,
    restoreMedia,
    emptyTrash,
} from "../controllers/uploadController.js";
import { verifyToken, requireAdmin } from "../middlewares/authMiddleware.js";
import { MAX_VIDEO_BYTES } from "../config/mediaStorage.js";

const router = Router();

const upload = multer({
    storage: multer.memoryStorage(),
    limits: {
        fileSize: MAX_VIDEO_BYTES,
        files: 20,
    },
});

const acceptSingleOrMulti = (req, res, next) => {
    const contentType = String(req.headers["content-type"] || "");
    if (!contentType.includes("multipart/form-data")) {
        return next();
    }
    upload.fields([
        { name: "file", maxCount: 1 },
        { name: "files", maxCount: 20 },
    ])(req, res, (err) => {
        if (err) return next(err);
        if (req.files?.file?.[0]) req.file = req.files.file[0];
        if (Array.isArray(req.files?.files)) req.files = req.files.files;
        else if (!req.file) req.files = [];
        return next();
    });
};

router.get("/", listMedia);
router.get("/folders", listFolders);
router.post("/folders", verifyToken, requireAdmin, createFolder);
router.post("/folders/move", verifyToken, requireAdmin, moveFolders);
router.delete("/folders", verifyToken, requireAdmin, deleteFolder);
router.get("/stats", verifyToken, requireAdmin, getStorageStats);
router.post("/", verifyToken, requireAdmin, acceptSingleOrMulti, handleUpload);
router.post("/chunk", verifyToken, requireAdmin, upload.single("chunk"), handleChunkUpload);
router.post("/external", verifyToken, requireAdmin, handleUpload);
router.patch("/:id", verifyToken, requireAdmin, acceptSingleOrMulti, updateMedia);
router.delete("/trash/empty", verifyToken, requireAdmin, emptyTrash);
router.post("/:id/restore", verifyToken, requireAdmin, restoreMedia);
router.delete("/:id", verifyToken, requireAdmin, deleteMedia);

export default router;
