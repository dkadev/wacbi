// Seeds synthetic chats for manually verifying lazy loading at scale.
// Usage: node scripts/seed-large-chat.js [messageCount] [--small]
//   default: one chat with 5000 messages ("Lazy Load Test - Large")
//   --small: one chat with 50 messages ("Lazy Load Test - Small")
// Inserted chats are named distinctly so they can be deleted by hand after
// verification (search for "Lazy Load Test" in the chats table).
require("dotenv").config();

const { MongoClient } = require("mongodb");

const AUTHORS = ["Alex Rivera", "Sam Dolan", "Robin Vance"];

function pad(value) {
    return String(value).padStart(2, "0");
}

function messageDate(index) {
    // One minute per message starting 1/1/26 00:00:00; wraps the clock but
    // stays strictly ordered as a string sort within the same day shape.
    const totalMinutes = index;
    const day = Math.floor(totalMinutes / 1440) + 1;
    const minuteOfDay = totalMinutes % 1440;
    const year = 26 + Math.floor((day - 1) / 360);
    const dayOfYear = ((day - 1) % 360) + 1;
    const month = Math.min(12, Math.floor((dayOfYear - 1) / 30) + 1);
    const dayOfMonth = ((dayOfYear - 1) % 30) + 1;
    return `${pad(dayOfMonth)}/${pad(month)}/${pad(year)} ${pad(
        Math.floor(minuteOfDay / 60)
    )}:${pad(minuteOfDay % 60)}:00`;
}

function buildMessages(count) {
    const messages = [];
    for (let i = 0; i < count; i++) {
        const author = AUTHORS[i % AUTHORS.length];
        const isAttachment = i % 17 === 0;
        messages.push({
            date: messageDate(i),
            author,
            content: isAttachment
                ? "http://localhost:8080/api/media/seed-photo.jpg"
                : `Seed message #${i} — ${author} wrote line ${i} of the lazy loading test chat.`,
        });
    }
    return messages;
}

async function main() {
    const small = process.argv.includes("--small");
    const count = small
        ? 50
        : Math.max(1, Number.parseInt(process.argv[2], 10) || 5000);
    const chatName = small
        ? "Lazy Load Test - Small"
        : `Lazy Load Test - Large (${count})`;

    const uri = process.env.MONGODB_URI;
    if (!uri) {
        console.error("MONGODB_URI is not set.");
        process.exit(1);
    }

    const client = new MongoClient(uri);
    try {
        await client.connect();
        const database = client.db("wacbidb");
        const collection = database.collection("chats");

        const messages = buildMessages(count);
        const doc = {
            chatName,
            dateFirstMessage: messages[0].date,
            dateLastMessage: messages[messages.length - 1].date,
            firstMessageAt: new Date(2026, 0, 1),
            lastMessageAt: new Date(2026, 0, 1 + Math.floor(count / 1440)),
            participants: [...new Set(messages.map((m) => m.author))],
            totalMessages: messages.length,
            totalAttachments: messages.filter((m) =>
                m.content.startsWith("http")
            ).length,
            messages,
        };

        const result = await collection.insertOne(doc);
        console.log(
            `Seeded "${chatName}" with ${messages.length} messages: ${result.insertedId}`
        );
    } catch (error) {
        console.error("Seeding failed:", error);
        process.exit(1);
    } finally {
        await client.close();
    }
}

main();
