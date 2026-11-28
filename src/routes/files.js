import {Router} from "express";
import prisma from "../lib/prisma.js";
import {ensureAuthenticated} from "../middleware/auth.js";
import {upload} from "../middleware/upload.js";
import path from "path";
import fs from "fs";

const router = Router();
router.use(ensureAuthenticated);

router.post("/upload",upload.single("file"),async (req,res,next) => {
    try {
        if(!req.file){
            return res.status(400).json({error:"No file uploaded"});
        }
        
        const folderId = Number(req.body.folderId);
        
        if(!Number.isInteger(folderId) || folderId<=0){
            return res.status(400).json({error:"Valid folderId is required"});
        }

        const folder = await prisma.folder.findFirst({
            where:{id:folderId, ownerId:req.user.id},
        });

        if(!folder){
            return res.status(404).json({error:"Folder not found"});
        }

        const fileRecord = await prisma.file.create({
            data:{
                originalName:req.file.originalname,
                storedName:req.file.filename,
                mimeType:req.file.mimetype,
                size:req.file.size,
                localPath:req.file.path,
                ownerId:req.user.id,
                folderId:folder.id,
            },
        });

        return res.status(201).json({ file: fileRecord });
    } catch (error) {
        return next(error)
    }
});

router.get("/:id",async (req,res,next) => {
    try {
        const fileId = Number(req.params.id);

        if(!Number.isInteger(fileId) || fileId<=0){
            return res.status(400).json({error:"Invalid file Id"});
        }
        const file = await prisma.file.findFirst({
            where:{id:fileId, ownerId:req.user.id},
            select:{
                id:true,
                originalName:true,
                storedName:true,
                mimeType:true,
                size:true,
                url:true,
                folderId:true,
                createdAt:true,
            },
        });
        if(!file){
            return res.status(404).json({error:"File not found"});
        }

        return res.json({file})
    } catch (error) {
        return next(error);
    }
})

router.get("/:id/download",async (req,res,next) => {
    try {
        const fileId=Number(req.params.id);
        if(!Number.isInteger(fileId)||fileId<=0){
            return res.status(400).json({error:"Invalid file Id"});
        }
        const file = await prisma.file.findFirst({
            where:{id:fileId,ownerId:req.user.id},
        });

        if(!file){
            return res.status(404).json({error:"File not found"});
        }

        if (file.localPath && fs.existsSync(file.localPath)) {
            return res.download(path.resolve(file.localPath), file.originalName);
        }

        if(file.url){
            return res.redirect(file.url);
        }
        return res.status(404).json({error:"File content not found"});
    } catch (error) {
        return next(error)
    }
})

export default router;