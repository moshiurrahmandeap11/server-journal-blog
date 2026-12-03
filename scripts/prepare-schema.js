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
            arrayOfFiles.push(fullPath);
        }
    });

    return arrayOfFiles;
}

console.log("Combining Prisma schema files into prisma/combined.prisma...");

const mainSchemaPath = path.join(schemaDir, "schema.prisma");
let combinedContent = "";

if (fs.existsSync(mainSchemaPath)) {
    combinedContent += fs.readFileSync(mainSchemaPath, "utf8").trimEnd() + "\n\n";
}

const prismaFiles = getAllPrismaFiles(schemaDir);
prismaFiles.forEach((filePath) => {
    const relPath = path.relative(schemaDir, filePath);
    combinedContent += "// -----------------------------------------------------\n";
    combinedContent += `// File: ${relPath}\n`;
    combinedContent += "// -----------------------------------------------------\n";
    combinedContent += fs.readFileSync(filePath, "utf8").trimEnd() + "\n\n";
});

fs.writeFileSync(targetFile, combinedContent, "utf8");
console.log(`Successfully combined ${prismaFiles.length} schema files into prisma/combined.prisma!`);
