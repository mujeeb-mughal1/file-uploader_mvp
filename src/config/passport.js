import passport from 'passport';
import {Strategy as LocalStrategy} from "passport-local";
import bcrypt from "bcryptjs";
import prisma from "../lib/prisma";

passport.use(
    new LocalStrategy(
        {usernameField:'email'},
        async (email,password,done)=>{
            try {
                const normalizedEmail = email.trim().toLowerCase();
                const user = await prisma.user.findUnique({
                    where:{email:normalizedEmail},
                });

                if(!user){
                    return done(null, false, {message:"Invalid email or password"}); 
                }

                const isMatch = await bcrypt.compare(password,user.passwordHash);
                if(!isMatch){
                    return done(null,false,{message:"Invalid email or password"});
                }
                return done(null,user);

            } catch (error) {
                return done(error);
            }
        }
    )
);

passport.serializeUser(async(id,done)=>{
    try {
        const user = await prisma.user.findUnique({
            where:{id},
            select:{email:true,name:true,createdAt:true},    
        });
        done(null,user||false);
    } catch (error) {
        done(error);
    }
});

passport.deserializeUser(async (id, done) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id },
      select: { id: true, email: true, name: true, createdAt: true },
    });
    done(null, user || false);
  } catch (error) {
    done(error);
  }
});

export default passport;