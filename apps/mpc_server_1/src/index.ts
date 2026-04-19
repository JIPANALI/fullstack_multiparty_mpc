import "dotenv/config";
import express from "express";
import { TSSCli } from 'solana-mpc-tss-lib';
import { prisma } from "@repo/mpc1_db"; 
import cors from "cors";

const app = express();
app.use(cors());
app.use(express.json());

const tss = new TSSCli("devnet");


app.post("/generate-share", async (req, res) => {
    const { userId } = req.body;
    try {
        const keypairInfo = await tss.generate();
        const share = await prisma.keyshare.create({
            data: {
                userId: userId,
                publicKey: keypairInfo.publicKey,
                secretKey: keypairInfo.secretKey,
                createdAt: new Date(),
                updatedAt: new Date(),
            }
        });
        res.json({ publicKey: share.publicKey });
    } catch (error) {
        console.error("MPC1 Generate Error:", error);
        res.status(500).json({ error: "Internal Error" });
    }
});
app.post("/send/step-1", async (req, res) => {
    const {to, amount, userId, recentBlockhash} = req.body;
    console.log(req.body);
    console.log(userId);
    const user = await prisma.keyshare.findFirst({
        where: {userId}
    })
    if (!user) {
        res.status(403).json({
            message: "User not found"
        })
        return
    }

    const response = await tss.aggregateSignStepOne(
        user.secretKey,
        to,
        Number(amount),
        undefined, // Optional memo
        recentBlockhash
    );

    res.json({
        response
    })
})

app.post("/send/step-2", async (req, res) => {
    const {to, amount, userId, recentBlockhash, step1Response, allPublicNonces} = req.body;
    console.log(req.body);
    console.log(req.body)
    console.log(userId);
    const user = await prisma.keyshare.findFirst({
        where: {userId}
    })

    if (!user) {
        res.status(403).json({
            message: "User not found"
        })
        return
    }
    
    console.log(step1Response);

    const response = await tss.aggregateSignStepTwo(
        step1Response,
        user.secretKey,
        to,
        Number(amount),
        allPublicNonces,
        undefined,
        recentBlockhash
    );

    res.json({
        response,
        publicKey: user.publicKey
    })
})
app.listen(3001, () => console.log(" MPC Server 1 running on port 3001"));