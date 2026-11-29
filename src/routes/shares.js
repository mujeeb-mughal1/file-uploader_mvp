import { Router } from "express";
import crypto from "crypto";
import prisma from "../lib/prisma.js";
import { ensureAuthenticated } from "../middleware/auth.js";

const router = Router();

router.post("/", ensureAuthenticated, async (req, res, next) => {
  try {
    const fileId = req.body.fileId !== undefined ? Number(req.body.fileId) : null;
    const folderId = req.body.folderId !== undefined ? Number(req.body.folderId) : null;
    const expiresInHours =
      req.body.expiresInHours !== undefined ? Number(req.body.expiresInHours) : null;

    const hasFile = Number.isInteger(fileId) && fileId > 0;
    const hasFolder = Number.isInteger(folderId) && folderId > 0;

    if ((hasFile && hasFolder) || (!hasFile && !hasFolder)) {
      return res.status(400).json({
        error: "Provide either a valid fileId or folderId (not both)",
      });
    }

    if (expiresInHours !== null && (!Number.isFinite(expiresInHours) || expiresInHours <= 0)) {
      return res.status(400).json({ error: "expiresInHours must be a positive number" });
    }

    if (hasFile) {
      const file = await prisma.file.findFirst({
        where: { id: fileId, ownerId: req.user.id },
      });
      if (!file) {
        return res.status(404).json({ error: "File not found" });
      }
    }

    if (hasFolder) {
      const folder = await prisma.folder.findFirst({
        where: { id: folderId, ownerId: req.user.id },
      });
      if (!folder) {
        return res.status(404).json({ error: "Folder not found" });
      }
    }

    const token = crypto.randomBytes(24).toString("hex");
    const expiresAt =
      expiresInHours !== null
        ? new Date(Date.now() + expiresInHours * 60 * 60 * 1000)
        : null;

    const shareLink = await prisma.shareLink.create({
      data: {
        token,
        expiresAt,
        ownerId: req.user.id,
        fileId: hasFile ? fileId : null,
        folderId: hasFolder ? folderId : null,
      },
    });

    const baseUrl = `${req.protocol}://${req.get("host")}`;
    return res.status(201).json({
      shareLink,
      shareUrl: `${baseUrl}/shares/${shareLink.token}`,
    });
  } catch (error) {
    return next(error);
  }
});

router.get("/", ensureAuthenticated, async (req, res, next) => {
  try {
    const shareLinks = await prisma.shareLink.findMany({
      where: { ownerId: req.user.id },
      orderBy: { createdAt: "desc" },
    });
    return res.json({ shareLinks });
  } catch (error) {
    return next(error);
  }
});

router.get("/:token", async (req, res, next) => {
  try {
    const shareLink = await prisma.shareLink.findUnique({
      where: { token: req.params.token },
      include: {
        file: {
          select: {
            id: true,
            originalName: true,
            mimeType: true,
            size: true,
            url: true,
            createdAt: true,
          },
        },
        folder: {
          select: {
            id: true,
            name: true,
            createdAt: true,
            files: {
              select: {
                id: true,
                originalName: true,
                mimeType: true,
                size: true,
                url: true,
              },
            },
            children: {
              select: {
                id: true,
                name: true,
              },
            },
          },
        },
      },
    });

    if (!shareLink) {
      return res.status(404).json({ error: "Share link not found" });
    }

    if (shareLink.expiresAt && new Date() > new Date(shareLink.expiresAt)) {
      return res.status(410).json({ error: "Share link has expired" });
    }

    return res.json({
      expiresAt: shareLink.expiresAt,
      file: shareLink.file,
      folder: shareLink.folder,
    });
  } catch (error) {
    return next(error);
  }
});

router.delete("/:id", ensureAuthenticated, async (req, res, next) => {
  try {
    const shareId = Number(req.params.id);
    if (!Number.isInteger(shareId) || shareId <= 0) {
      return res.status(400).json({ error: "Invalid share link id" });
    }

    const existing = await prisma.shareLink.findFirst({
      where: { id: shareId, ownerId: req.user.id },
    });

    if (!existing) {
      return res.status(404).json({ error: "Share link not found" });
    }

    await prisma.shareLink.delete({ where: { id: shareId } });
    return res.json({ deleted: true, id: shareId });
  } catch (error) {
    return next(error);
  }
});

export default router;