import multer from "multer";
import path from 'path';
import fs, { fdatasync } from 'fs';

const ALLOWED_MIME_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/gif",
  "image/webp",
  "application/pdf",
  "text/plain",
  "text/csv",
]);

const uploadDir = "uploads";
if(!fs.existsSync(uploadDir)){
    fs.mkdirSync(uploadDir,{recursive:true})
}

const storage = multer.diskStorage({
    destination:(req,file,cb)=>{
        cb(null,uploadDir);
    },
    filename:(req,file,cb)=>{
        const uniqueSuffix = `${Date.now()}-${Math.round(Math.random()*1e9)}`;
        const ext= path.extname(file.originalname);
        cb(null,`${uniqueSuffix}${ext}`);
    }
});

function fileFilter(req,file,cb){
    if(!ALLOWED_MIME_TYPES.has(file.mimetype)){
        return cb(new Error("Unsupported file type"), false)
    }
    return cb(null, true);
}

export const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 10 * 1024 * 1024, // 10 MB
  },
});