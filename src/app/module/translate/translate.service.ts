import status from "http-status";
import AppError from "../../errorHelpers/AppError";

interface TranslatePayload {
    text: string;
    sourceLang: "en" | "ru";
    targetLang: "en" | "ru";
    format: "text" | "html";
}

function decodeHtmlEntities(input: string): string {
    return input
        .replace(/&amp;/g, "&")
        .replace(/&lt;/g, "<")
        .replace(/&gt;/g, ">")
        .replace(/&quot;/g, "\"")
        .replace(/&#39;/g, "'");
}

function escapeHtml(input: string): string {
    return input
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/\"/g, "&quot;");
}

function splitTextChunks(text: string, maxLength = 3500): string[] {
    if (text.length <= maxLength) return [text];

    const chunks: string[] = [];
    let remaining = text;

    while (remaining.length > maxLength) {
        let splitAt = remaining.lastIndexOf("\n", maxLength);
        if (splitAt < maxLength * 0.4) {
            splitAt = remaining.lastIndexOf(" ", maxLength);
        }
        if (splitAt < maxLength * 0.4) {
            splitAt = maxLength;
        }
        chunks.push(remaining.slice(0, splitAt));
        remaining = remaining.slice(splitAt).trimStart();
    }

    if (remaining.length > 0) {
        chunks.push(remaining);
    }

    return chunks;
}

async function callGoogleGtx(
    text: string,
    sourceLang: "en" | "ru",
    targetLang: "en" | "ru"
): Promise<string> {
    const endpoint = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=${sourceLang}&tl=${targetLang}&dt=t`;
    const body = new URLSearchParams({ q: text });

    const response = await fetch(endpoint, {
        method: "POST",
        headers: {
            "Content-Type": "application/x-www-form-urlencoded;charset=UTF-8",
            "User-Agent": "Mozilla/5.0",
        },
        body: body.toString(),
    });

