// One-time, idempotent migration: enriches chat documents with
// `participants` (distinct messages[].author) and parsed BSON dates
// `firstMessageAt` / `lastMessageAt`, and ensures the filter indexes.
// Usage: npm run backfill   (from api/)
// Safe to rerun: only documents still missing the new fields are touched.
require("dotenv").config();

const { MongoClient } = require("mongodb");
const { parseChatDate } = require("../lib/chat-dates");

const BATCH_SIZE = 200;

function deriveChatMetadata(chat) {
    const messages = Array.isArray(chat.messages) ? chat.messages : [];
    const authors = messages
        .map((m) => (m && typeof m.author === "string" ? m.author : null))
        .filter((author) => author !== null);
    return {
        participants: [...new Set(authors)],
        firstMessageAt: parseChatDate(chat.dateFirstMessage),
        lastMessageAt: parseChatDate(chat.dateLastMessage),
    };
}

async function main() {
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

        await collection.createIndex({ firstMessageAt: 1 });
        await collection.createIndex({ lastMessageAt: 1 });
        await collection.createIndex({ participants: 1 });
        console.log("Indexes ensured on firstMessageAt, lastMessageAt, participants.");

        const filter = {
            $or: [
                { participants: { $exists: false } },
                { firstMessageAt: { $exists: false } },
                { lastMessageAt: { $exists: false } },
            ],
        };
        const stale = await collection.find(filter).toArray();
        console.log(`Chats to backfill: ${stale.length}`);

        let updated = 0;
        for (let i = 0; i < stale.length; i += BATCH_SIZE) {
            const batch = stale.slice(i, i + BATCH_SIZE);
            const operations = batch.map((chat) => {
                const { participants, firstMessageAt, lastMessageAt } =
                    deriveChatMetadata(chat);
                return {
                    updateOne: {
                        filter: { _id: chat._id },
                        update: {
                            $set: { participants, firstMessageAt, lastMessageAt },
                        },
                    },
                };
            });
            const result = await collection.bulkWrite(operations, { ordered: false });
            updated += result.modifiedCount;
        }

        console.log(`Backfilled chats: ${updated}`);
        console.log("Done.");
    } catch (error) {
        console.error("Backfill failed:", error);
        process.exit(1);
    } finally {
        await client.close();
    }
}

main();
