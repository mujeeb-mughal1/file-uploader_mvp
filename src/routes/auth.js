import {Router} from "express";
import bcrypt from "bcryptjs";
import passport from "../config/passport.js";
import prisma from "../lib/prisma.js";
import {ensureAuthenticated} from "../middleware/auth.js";


const router = Router();

router.post("/register",async (req,res)=>{
    try {
        const {email,password,name} =req.body;
        if(!email||!password||password.length < 8){
            return res.status(400).json({
                error:"Valid email and password (at least 8 characters) are required",
            });
        }
        const normalizedEmail = email.trim().toLowerCase();
        const existingUser = await prisma.user.findUnique({
            where:{email:normalizedEmail}
        })
        if(existingUser){
            return res.status(409).json({error:"Email is already registered"});
        }

        const passwordHash = await bcrypt.hash(password,10);
        const user = await prisma.user.create({
            data:{
                email:normalizedEmail,
                name:name?.trim() || null,
                passwordHash,
            },
            select:{id:true,email:true,name:true,createdAt:true}
        });
        req.login(user,(err)=>{
            if(err){
                return res.status(500).json({error:"Login after registration failed"});
            }
            return res.status(201).json({user});
        })
    } catch (error) {
        return res.status(500).json({error:"Registration failed"});
    }
})


router.post("/login",async (req,res,next) => {
    passport.authenticate("local",(err,user,info)=>{
        if(err){
            return next(err);
        }
        if(!user){
            return res.status(401).json({error:info?.message || "Login failed"})
        }
        req.login(user,(loginErr)=>{
            if(loginErr){
                return next(loginErr);
            }
            return res.json({
                user:{
                    id:user.id,
                    email:user.email,
                    name:user.name,
                    createdAt:user.createdAt,
                },
            });
        });
    })(req,res,next)
})

export default router