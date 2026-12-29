import { Router } from "express";
import { verifyToken, requireSuperAdmin } from "../middlewares/authMiddleware.js";
import {
    listSeoTeam,
    createSeoMember,
    updateSeoMember,
    revokeSeoMemberSessions,
    generateResetToken,
} from "../controllers/seoTeamController.js";

const router = Router();

router.use(verifyToken, requireSuperAdmin);

router.get("/", listSeoTeam);
router.post("/", createSeoMember);
router.patch("/:id", updateSeoMember);
router.post("/:id/revoke-sessions", revokeSeoMemberSessions);
router.post("/:id/reset-password-token", generateResetToken);

export default router;
