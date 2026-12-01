import { Router } from "express";
import {
    getHomepage,
    saveHomepageDraft,
    publishHomepage,
    getFestivalPopup,
    updateFestivalPopup,
    getShorts,
    updateShorts,
    getTestimonials,
    updateTestimonials,
    getAdvertisements,
    updateAdvertisements,
    getPublicContent,
    publishSection,
    retrieveSection,
    revertHomepage
} from "../controllers/contentController.js";
import { verifyToken, requireAdmin } from "../middlewares/authMiddleware.js";

const router = Router();

router.get("/public", getPublicContent);
router.get("/homepage", getHomepage);
<<<<<<< HEAD
router.put("/homepage/draft", verifyToken, requireAdmin, saveHomepageDraft);
router.post("/homepage/publish", verifyToken, requireAdmin, publishHomepage);
router.post("/homepage/revert", verifyToken, requireAdmin, revertHomepage);
=======
router.get("/public", getHomepage);
router.put("/homepage/draft", saveHomepageDraft);
router.post("/homepage/publish", publishHomepage);
router.post("/homepage/revert", revertHomepage);
>>>>>>> 25f88a42d6d9eb5674d093aa52760b3e9452a2a7

router.post("/sections/:sectionKey/publish", verifyToken, requireAdmin, publishSection);
router.post("/sections/:sectionKey/retrieve", verifyToken, requireAdmin, retrieveSection);

router.get("/festival-popup", getFestivalPopup);
router.put("/festival-popup", verifyToken, requireAdmin, updateFestivalPopup);

router.get("/shorts", getShorts);
router.put("/shorts", verifyToken, requireAdmin, updateShorts);
router.put("/shorts/bulk", verifyToken, requireAdmin, updateShorts);

router.get("/testimonials", getTestimonials);
router.put("/testimonials", verifyToken, requireAdmin, updateTestimonials);
router.put("/testimonials/bulk", verifyToken, requireAdmin, updateTestimonials);

router.get("/advertisements", getAdvertisements);
router.put("/advertisements", verifyToken, requireAdmin, updateAdvertisements);
router.put("/advertisements/bulk", verifyToken, requireAdmin, updateAdvertisements);

export default router;
