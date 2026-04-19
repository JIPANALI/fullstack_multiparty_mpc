
import "dotenv/config";
import express from "express";
import { toNodeHandler } from "better-auth/node";
import { auth } from "./lib/auth.js";
import cors from "cors";
import { prisma } from "@repo/primary_db";
import { TSSCli } from "solana-mpc-tss-lib";
import axios from "axios";

const tss = new TSSCli("devnet");


export const MPC_SERVERS = [
    "http://localhost:3001",
    "http://localhost:3002",
    "http://localhost:3003",
];

export const MPC_THRESHOLD = Math.max(1, MPC_SERVERS.length - 1);
const app = express();


const port = process.env.PORT || 3004;
app.use(cors());

app.all("/api/auth/*splat", toNodeHandler(auth));

app.use(express.json());




app.post("/send-sol", async (req, res) => {
    const { userId, to, amount } = req.body;
    if (!amount || isNaN(Number(amount))) {
        return res.status(400).json({ error: "Invalid or missing 'amount'" });
    }

    try {
        const blockhash = await tss.recentBlockHash();
        const user = await prisma.user.findUnique({ where: { id: userId } });
        if (!user) throw new Error("User not found");

        const step1Responses = await Promise.all(MPC_SERVERS.map(async (server) => {
            try {
                const response = await axios.post(`${server}/send/step-1`, {
                    to: to,
                    amount: Number(amount),
                    userId: userId,
                    recentBlockhash: blockhash
                })
                return response.data.response;
            } catch (e) {
                console.error(e);
                return null;
            }
        }))

        console.log(step1Responses);

        const step2Responses = await Promise.all(MPC_SERVERS.map(async (server, index) => {
            console.log({
                to: to,
                amount: amount,
                userId: userId,
                recentBlockhash: blockhash,
                step1Response: step1Responses[index],
                allPublicNonces: JSON.stringify(step1Responses.map((r) => r.publicNonce))
            })
            const response = await axios.post(`${server}/send/step-2`, {
                to: to,
                amount: amount,
                userId: userId,
                recentBlockhash: blockhash,
                step1Response: JSON.stringify(step1Responses[index]),
                allPublicNonces: step1Responses.map((r) => r.publicNonce)
            })
            return response.data;
        }))

        console.log(step2Responses);

        const partialSignatures = step2Responses.map((r) => r.response);

        const transactionDetails = {
            amount: amount,
            to: to,
            from: user.publicKey,
            network: "devnet",
            memo: undefined,
            recentBlockhash: blockhash
        };

        const signature = await tss.aggregateSignaturesAndBroadcast(
            JSON.stringify(partialSignatures),
            JSON.stringify(transactionDetails),
            JSON.stringify({
                aggregatedPublicKey: user.publicKey,
                participantKeys: step2Responses.map((r) => r.publicKey),
                threshold: MPC_THRESHOLD
            })
        );

        res.json({
            signature
        })

    } catch (error) {
        console.error(" Transfer Failed:", error);
        res.status(500).json({ error: "MPC Transfer failed", details: error });
    }
});



app.get("/api/health", (req, res) => {
    res.send("Primary Backend Online");
});
app.listen(port, () => {
    console.log(`Primary Backend listening on port ${port}`);
});

