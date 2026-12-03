import { Server } from "http";
import app from "./app";
import { env } from "./app/config/env";
import { prisma } from "./app/lib/prisma";

let server: Server;

const bootstrap = async () => {
    try {
        await prisma.$connect();
        console.log("Connected to MongoDB via Prisma.");

        server = app.listen(Number(env.PORT), () => {
            console.log(`Server is running on http://localhost:${env.PORT}`);
        });
    } catch (error) {
        console.error("Failed to start server:", error);
        process.exit(1);
    }
};

const handleExit = async () => {
    await prisma.$disconnect();
    if (server) {
        server.close(() => {
            console.log("Server closed gracefully.");
            process.exit(0);
        });
    } else {
        process.exit(0);
    }
};

process.on("SIGTERM", handleExit);
process.on("SIGINT", handleExit);

bootstrap();
