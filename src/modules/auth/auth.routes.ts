import { Router } from "express";
import { authController } from "./auth.controller";
import { authenticate } from "../../middleware/authenticate.middleware";
import { validate } from "../../middleware/validate.middleware";
import { loginSchema, pinLoginSchema, refreshSchema, changePasswordSchema } from "./auth.validation";

const router = Router();

router.post("/login", validate(loginSchema), authController.login);
router.post("/pin-login", validate(pinLoginSchema), authController.pinLogin);
router.post("/refresh", validate(refreshSchema), authController.refresh);
router.post("/logout", authController.logout);
router.get("/me", authenticate, authController.me);
router.post(
  "/change-password",
  authenticate,
  validate(changePasswordSchema),
  authController.changePassword
);

export default router;
