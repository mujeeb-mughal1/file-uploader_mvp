import "dotenv/config";
import express from "express";

const app = express();
const PORT = process.env.PORT;

app.use(express.json());
app.use(express.urlencoded({extended:true}));

app.get("/",(req,res)=>{
    res.json({status:"ok",message:"File Uploader is running"});
})

app.listen(PORT, ()=>{
    console.log(`Server is running on ${PORT}`);
})