// lib/auth.js
import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { prisma } from "@repo/primary_db";
import { TSSCli } from "solana-mpc-tss-lib";
import axios from "axios";
import {MPC_SERVERS,MPC_THRESHOLD} from "../index.js";



const tss = new TSSCli("devnet");

export const auth = betterAuth({
    baseURL: process.env.BetterAuth_URL || "http://localhost:3000",
    secret: process.env.BetterAuth_SECRET || "secret",
    advanced: {
        disableOriginCheck: true 
    },
    database: prismaAdapter(prisma, {
        provider: "postgresql",
    }),
    emailAndPassword: { enabled: true },
    user: {
        additionalFields: {
            publicKey: { type: "string", required: false, input: false }
        }
    },
    databaseHooks: {
        user: {
            create: {
                after: async (user) => {
                    try {
                        const requests = MPC_SERVERS.map(url => 
                            axios.post(`${url}/generate-share`, { userId: user.id })
                        );
                        
                        const responses = await Promise.all(requests);
                        const publicKeys = responses.map(r => r.data.publicKey);
                        const aggregated = tss.aggregateKeys(publicKeys, MPC_THRESHOLD);
                        await prisma.user.update({
                            where: { id: user.id },
                            data: { publicKey: aggregated.aggregatedPublicKey }
                        });
                        user.publicKey = aggregated.aggregatedPublicKey;
                        
                        // console.log(`MPC Wallet created for ${user.email}: ${aggregated.aggregatedPublicKey}`);
                    } catch (err) {
                        console.error("Critical Error during MPC aggregation:", err);
                    }
                }
            }
        }
        
    }
    
});



