import "dotenv/config";
import express from "express";
import session from "express-session";
import {PrismaSessionStore} from "@quixo3/prisma-session-store";
import prisma from "./lib/prisma.js";
import passport from "./config/passport.js";
import authRouter from "./routes/auth.js";
import foldersRouter from "./routes/folders.js";
import filesRouter from "./routes/files.js";
import sharesRouter from "./routes/shares.js";

const app = express();
const PORT = process.env.PORT;

app.use(express.json());
app.use(express.urlencoded({extended:true}));


app.use(
    session({
        cookie:{
            maxAge:7*24*60*60*1000,
            httpOnly:true,
            sameSite:'lax',
        },
        secret:process.env.SESSION_SECRET,
        resave:false,
        saveUninitialized:false,
        store: new PrismaSessionStore(prisma,{
            checkPeriod:2*60*1000,
            dbRecordIdIsOption:true,
            dbRecordIdFunction:undefined,
        })
    })
)

app.use(passport.initialize());
app.use(passport.session());

app.get("/",(req,res)=>{
    res.json({
        status:"ok",
        authenticated: req.isAuthenticated(),
        user:req.user||null
    });
})

app.use("/auth", authRouter);
app.use("/folders", foldersRouter);
app.use("/files", filesRouter);
app.use("/shares", sharesRouter);
app.use((err, req, res, next) => {
  const status = err.status || err.statusCode || 500;
  res.status(status).json({
    error: err.message || "Internal server error",
  });
});
app.listen(PORT, ()=>{
    console.log(`Server is running on ${PORT}`);
})

