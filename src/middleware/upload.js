import multer from "multer";
import path from 'path';
import fs, { fdatasync } from 'fs';

const uploadDir = "uploads";
if(!fs.existsSync(uploadDir)){
    fs.mkdirSync(uploadDir,{recursive:true})
}

const storage = multer.diskStorage({
    destination:(req,res,cb)=>{
        cb(null,uploadDir);
    },
    filename:(req,file,cb)=>{
        const uniqueSuffix = `${Date.now()}-${Math.round(Math.random()*1e9)}`;
        const ext= path.extname(file.originalname);
        cb(null,`${uniqueSuffix}${ext}`);
    }
});


export const upload = multer({ storage });