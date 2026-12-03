const fs = require("fs");
const path = require("path");

const schemaDir = path.join(__dirname, "../prisma/schema");
const targetFile = path.join(__dirname, "../prisma/combined.prisma");

function getAllPrismaFiles(dirPath, arrayOfFiles = []) {
    const entries = fs.readdirSync(dirPath).sort();

    entries.forEach((entry) => {
        const fullPath = path.join(dirPath, entry);
        if (fs.statSync(fullPath).isDirectory()) {
            arrayOfFiles = getAllPrismaFiles(fullPath, arrayOfFiles);
        } else if (entry.endsWith(".prisma") && entry !== "schema.prisma") {
