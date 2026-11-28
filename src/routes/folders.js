import {ensureAuthenticated} from "../middleware/auth";
import {Router} from "express";
import prisma from "../lib/prisma";
import { type } from "node:os";

const router = Router();
router.use(ensureAuthenticated);

router.get("/",async (req,res,next) => {
    try {
        const folders = await prisma.folder.findMany({
            where:{ownerId:req.user.id},
            orderBy:{createdAt:"desc"},
        });
        return res.json({folders});
    } catch (error) {
        return next(error);
    }
});


router.post("/",async (req,res,next) => {
   try {
    const rawName = typeof req.body.name === "string" ? req.body.name.trim() : "";
    if (!rawName) {
      return res.status(400).json({ error: "Folder name is required" });
    }

    let parentId = null;
    const hasParent =
      req.body.parentId !== undefined &&
      req.body.parentId !== null &&
      req.body.parentId !== "";

    if (hasParent) {
      parentId = Number(req.body.parentId);
      if (!Number.isInteger(parentId) || parentId <= 0) {
        return res.status(400).json({ error: "Invalid parentId" });
      }

      const parentFolder = await prisma.folder.findFirst({
        where: { id: parentId, ownerId: req.user.id },
      });

      if (!parentFolder) {
        return res.status(404).json({ error: "Parent folder not found" });
      }
    }

    const folder = await prisma.folder.create({
      data: {
        name: rawName,
        ownerId: req.user.id,
        parentId,
      },
    });

    return res.status(201).json({ folder });
    } catch (error) {
        return next(error)
    }
});

router.get("/:id", async (req, res, next) => {
  try {
    const folderId = Number(req.params.id);
    if (!Number.isInteger(folderId) || folderId <= 0) {
      return res.status(400).json({ error: "Invalid folder Id" });
    }

    const folder = await prisma.folder.findFirst({
      where: { id: folderId, ownerId: req.user.id },
      include: {
        children: true,
        files: true,
      },
    });

    if (!folder) {
      return res.status(404).json({ error: "Folder not found" });
    }

    return res.json({ folder });
  } catch (error) {
    return next(error);
  }
});

router.patch("/:id", async (req,res,next) => {
    try {
        const folderId = Number(req.params.id);

        if(Number.isNaN(folderId)){
            return res.status(400).json({error:"Invalid folder Id"});
        }

        const existing = await prisma.folder.findFirst({
            where:{id:folderId, ownerId:req.user.id},
        });
        if(!existing){
            return res.status(404).json({error:"Folder not found"});
        }

        const data = {};

        if(typeof req.body.name === "string"){
            const trimmed =req.body.name.trim();
            if(!trimmed){
                return res.status(400).json({error:"Folder name cannot be empty"});
            }
            data.name=trimmed;
        }
        if(req.body.parentId !== undefined){
            const newParentId = req.body.parentId === null ?null:Number(req.body.parentId);
            if(newParentId !== null){
                if(Number.isNaN(newParentId) || newParentId === folderId){
                    return res.status(400).json({ error: "Invalid parentId" });
                }
                const parent = await prisma.folder.findFirst({
                    where:{id:newParentId, ownerId:req.user.id},
                });

                if(!parent){
                    return res.status(400).json({error:"Parent folder not found"});
                }
            }
            data.parentId = newParentId;
        }
        
        const updated = await prisma.folder.update({
            where:{id:folderId},
            data,
        });
        return res.json({ folder: updated });
       
    } catch (error) {
        return next(error)
    }
});

router.delete("/:id",async (req,res,next) => {
    try {
        const folderId = Number(req.params.id);

        if(Number.isNaN(folderId)){
            return res.status(400).json({error:"Invalid folder Id"})
        }
        const existing = await prisma.folder.findFirst({
            where:{id:folderId,ownerId:req.user.id},
        });
        if(!existing){
            return res.status(404).json({error:"Folder not found"});
        }
        await prisma.folder.delete({where:{id:folderId}});
        return res.json({deleted:true,id:folderId});

    } catch (error) {
        return next(error);
    }
});

export default router;