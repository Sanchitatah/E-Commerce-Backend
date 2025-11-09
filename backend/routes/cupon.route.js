import express from "express";
import { protectRoute } from "../middleware/auth.middleware.js";
import { getCupon,
        validateCupon,
       } from "../controllers/cupon.controller.js";

const router = express.Router();

router.get("/",protectRoute,getCupon);
router.get("/validate",protectRoute,validateCupon);

export default router;