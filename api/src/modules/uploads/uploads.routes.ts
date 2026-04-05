import { Router } from "express";
import multer from "multer";
import { uploadImageBuffer } from "./cloudinary";

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 6 * 1024 * 1024 }, // 6MB
});

export function createUploadsRouter() {
  const router = Router();

  router.post("/client-photo", upload.single("file"), async (req, res, next) => {
    try {
      const file = (req as unknown as { file?: { buffer?: Buffer } }).file;
      if (!file?.buffer) {
        res.status(400).json({ error: "Missing file" });
        return;
      }

      const out = await uploadImageBuffer({
        buffer: file.buffer,
        folder: "salonx/clients",
      });

      res.json({
        url: out.secureUrl,
        publicId: out.publicId,
      });
    } catch (e) {
      next(e);
    }
  });

  return router;
}

