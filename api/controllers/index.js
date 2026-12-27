const path = require("path");
const AdmZip = require("adm-zip");
const { ObjectId } = require('mongodb');
const { PutObjectCommand, GetObjectCommand } = require("@aws-sdk/client-s3");
const { parseChatDate } = require("../lib/chat-dates");
const { messageWindowStages } = require("../lib/message-window");

const emojiPattern = /[\u{1F000}-\u{1FAFF}\u{1F1E6}-\u{1F1FF}\u{2600}-\u{27BF}\u{2B00}-\u{2BFF}\u{FE0F}]/gu;

const MAX_SEARCH_RESULTS = 50;
const MAX_QUERY_LENGTH = 200;
const SNIPPET_CONTEXT = 60;
const attachmentContentPattern = /^https?:\/\//i;
const regexMetaPattern = /[.*+?^${}()|[\]\\]/g;

function escapeRegexLiteral(query) {
    return query.replace(regexMetaPattern, "\\$&");
}

function buildSnippet(content, query) {
    const at = content.toLowerCase().indexOf(query.toLowerCase());
    if (at < 0) {
        return content.slice(0, SNIPPET_CONTEXT * 2);
    }
    const start = Math.max(0, at - SNIPPET_CONTEXT);
    const end = Math.min(content.length, at + query.length + SNIPPET_CONTEXT);
    const prefix = start > 0 ? "…" : "";
    const suffix = end < content.length ? "…" : "";
    return `${prefix}${content.slice(start, end)}${suffix}`;
}

function repairEncoding(text) {
    const score = (value) => (value.match(emojiPattern) || []).length;
    const repaired = Buffer.from(text, "latin1").toString("utf8");
    return score(repaired) > score(text) ? repaired : text;
}

const getRoot = (req, res) => {
    res.send("Hello, this is the root of the API!");
};

const DAY_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;

function dayStart(value) {
    const match = typeof value === "string" ? value.trim().match(DAY_PATTERN) : null;
    if (!match) {
        return null;
    }
    return new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]), 0, 0, 0, 0);
}

function dayEnd(value) {
    const start = dayStart(value);
    return start ? new Date(start.getTime() + 24 * 60 * 60 * 1000 - 1) : null;
}

function dateRangeFilter(field, fromValue, toValue) {
    const range = {};
    const from = dayStart(fromValue);
    const to = dayEnd(toValue);
    if (from) {
        range.$gte = from;
    }
    if (to) {
        range.$lte = to;
    }
    if (Object.keys(range).length === 0) {
        return null;
    }
    range.$ne = null;
    return { [field]: range };
}

function participantNames(value) {
    const raw = Array.isArray(value) ? value.join(",") : value;
    if (typeof raw !== "string") {
        return [];
    }
    return [...new Set(raw.split(",").map((name) => name.trim()).filter(Boolean))];
}

function buildChatsFilter(query) {
    const filter = {};
    const firstMessageRange = dateRangeFilter("firstMessageAt", query.firstMessageFrom, query.firstMessageTo);
    if (firstMessageRange) {
        Object.assign(filter, firstMessageRange);
    }
    const lastMessageRange = dateRangeFilter("lastMessageAt", query.lastMessageFrom, query.lastMessageTo);
    if (lastMessageRange) {
        Object.assign(filter, lastMessageRange);
    }
    const names = participantNames(query.participants);
    if (names.length > 0) {
        filter.participants = query.match === "all" ? { $all: names } : { $in: names };
    }
    return filter;
}

// Mirrors the pagination params parsed in app/src/lib/chat-filters.ts (parsePageParam/parseLimitParam).
// Keep both in sync: api/ is CommonJS and cannot import from the Next.js app.
const DEFAULT_PAGE = 1;
const DEFAULT_PAGE_SIZE = 20;
const MAX_PAGE_SIZE = 100;
const MAX_PAGE = 10000;

function pageNumber(value) {
    const parsed = Number.parseInt(value, 10);
    if (Number.isNaN(parsed) || parsed < 1) {
        return DEFAULT_PAGE;
    }
    return Math.min(MAX_PAGE, parsed);
}

function pageSize(value) {
    const parsed = Number.parseInt(value, 10);
    if (Number.isNaN(parsed)) {
        return DEFAULT_PAGE_SIZE;
    }
    return Math.min(MAX_PAGE_SIZE, Math.max(1, parsed));
}

// Summary fields the chats list may be sorted by. Mirrors the sortable
// columns/params handled in app/src/lib/chat-filters.ts (SORT_FIELDS).
// Keep both in sync: api/ is CommonJS and cannot import from the Next.js app.
const SORT_FIELDS = new Set([
    "chatName",
    "dateFirstMessage",
    "dateLastMessage",
    "totalMessages",
    "totalAttachments",
]);

function buildChatsSort(sortParam, orderParam) {
    const field =
        typeof sortParam === "string" && SORT_FIELDS.has(sortParam)
            ? sortParam
            : null;
    if (!field) {
        // Default ordering: upload recency, most recently uploaded first.
        return { _id: -1 };
    }
    const direction = orderParam === "desc" ? -1 : 1;
    // _id as a secondary key keeps pagination stable across equal values.
    return { [field]: direction, _id: -1 };
}

const getChats = async (req, res) => {
    const database = req.app.locals.db;
    try {
        const collection = database.collection("chats");
        const page = pageNumber(req.query.page);
        const limit = pageSize(req.query.limit);
        const filter = buildChatsFilter(req.query);
        const total = await collection.countDocuments(filter);
        const chats = await collection
            .find(filter, { projection: { messages: 0 } })
            .sort(buildChatsSort(req.query.sort, req.query.order))
            .skip((page - 1) * limit)
            .limit(limit)
            .toArray();
        res.json({ items: chats, total, page, limit });
    } catch (error) {
        console.error("Error fetching chats from MongoDB:", error);
        res.status(500).send("Error fetching chats from MongoDB.");
    }
};

const getParticipantFacet = async (req, res) => {
    const database = req.app.locals.db;
    try {
        const collection = database.collection("chats");
        const facet = await collection
            .aggregate([
                { $unwind: "$participants" },
                { $group: { _id: "$participants", chatCount: { $sum: 1 } } },
                { $project: { _id: 0, name: "$_id", chatCount: 1 } },
                { $sort: { name: 1 } },
            ])
            .toArray();
        res.json(facet);
    } catch (error) {
        console.error("Error fetching participant facet from MongoDB:", error);
        res.status(500).send("Error fetching participant facet from MongoDB.");
    }
};

const getChatData = async (req, res) => {
    const chatId = req.params.id;
    const database = req.app.locals.db;
    try {
        const collection = database.collection("chats");
        const chat = await collection.findOne({ _id: new ObjectId(chatId) });
        if (!chat) {
            return res.status(404).send("Chat not found.");
        }
        res.json(chat);
    } catch (error) {
        console.error("Error fetching chat messages from MongoDB:", error);
        res.status(500).send("Error fetching chat messages from MongoDB.");
    }
};

const uploadChat = async (req, res) => {
    if (!req.file) {
        return res.status(400).send("No file uploaded.");
    }

    const zip = new AdmZip(req.file.buffer);
    const zipEntries = zip.getEntries();

    let chatFile = null;
    const attachments = [];

    zipEntries.forEach((entry) => {
        if (entry.entryName === "_chat.txt") {
            chatFile = entry;
            console.log("Proccessing chat file:", entry.entryName);
        } else {
            attachments.push({
                name: path.basename(entry.entryName),
                buffer: entry.getData(),
            });
        }
    });

    if (!chatFile) {
        return res.status(400).send("_chat.txt not found in the zip file.");
    }

    const s3Client = req.app.locals.s3Client;
    const bucket = req.app.locals.s3Bucket;
    for (const attachment of attachments) {
        try {
            await s3Client.send(new PutObjectCommand({
                Bucket: bucket,
                Key: attachment.name,
                Body: attachment.buffer,
            }));
            console.log("Proccessing attachment:", attachment.name);
        } catch (error) {
            console.error("Error uploading attachment to storage:", error);
            return res.status(500).send("Error uploading attachment to storage.");
        }
    }

    const chatData = chatFile.getData().toString("utf8");
    const chatName = repairEncoding(path.basename(
        req.file.originalname,
        path.extname(req.file.originalname)
    ));
    const cleanData = chatData.replace(/[\u200E\u202A\u202C\u200F]/g, '');

    const messagePattern = /^\[(\d{1,2}\/\d{1,2}\/\d{2})(?:,? ?(\d{1,2}:\d{2}:\d{2}))\] (.*?): (.*)$/m;
    const attachmentPattern = /<adjunto: (.*\.(webp|jpg|mp4|jpeg|png|gif))>/;
    const lines = cleanData.split(/\r?\n/);
    const messages = [];
    let currentMessage = null;

    const pushMessage = (message) => {
        messages.push({ ...message, content: repairEncoding(message.content) });
    };

    lines.forEach((line) => {
        const match = line.match(messagePattern);
        if (match) {
            if (currentMessage) {
                pushMessage(currentMessage);
            }
            // Check if the message has an attachment and construct the message content as a public media URL
            const attachmentMatch = match[4].match(attachmentPattern);
            if (attachmentMatch) {
                const attachmentName = attachmentMatch[1];
                const attachmentUrl = `${req.app.locals.publicMediaURL}${attachmentName}`;
                currentMessage = {
                    date: `${match[1]} ${match[2]}`,
                    author: match[3],
                    content: attachmentUrl,
                };
            } else {
                currentMessage = {
                    date: `${match[1]} ${match[2]}`,
                    author: match[3],
                    content: match[4],
                };
            }
        } else if (currentMessage && line.length > 0 && !line.match(messagePattern)) {
            currentMessage.content += `\n${line}`;
        }
    });

    if (currentMessage) {
        pushMessage(currentMessage);
    }

    const dateFirstMessage = messages.length > 0 ? messages[0].date : null;
    const dateLastMessage =
        messages.length > 0 ? messages[messages.length - 1].date : null;
    const totalMessages = messages.length;
    const totalAttachments = messages.filter((m) => m.content.startsWith(req.app.locals.publicMediaURL)).length;

    const chatDataForDB = {
        chatName: chatName,
        dateFirstMessage: dateFirstMessage,
        dateLastMessage: dateLastMessage,
        firstMessageAt: dateFirstMessage ? parseChatDate(dateFirstMessage) : null,
        lastMessageAt: dateLastMessage ? parseChatDate(dateLastMessage) : null,
        participants: [...new Set(messages.map((m) => m.author))],
        totalMessages: totalMessages,
        totalAttachments: totalAttachments,
        messages: messages,
    };

    console.log("Chat data extracted:", chatName, "\ntotalMessages:", totalMessages, "\ntotalAttachments:", totalAttachments);

    const database = req.app.locals.db;
    try {
        const collection = database.collection("chats");
        await collection.insertOne(chatDataForDB);
        console.log("Chat data inserted into MongoDB.");
        res.status(201).send("Chat data inserted into database.");
    } catch (error) {
        console.error("Error inserting chat data into MongoDB:", error);
        res.status(500).send("Error inserting chat data into MongoDB.");
    }
};

// Windowed read of a chat's embedded messages array, addressed by absolute
// message index (`before` is the exclusive upper bound; omitted = newest).
// Mirrors app-side constants in app/src/app/chats/[id]/page.tsx.
const getChatMessages = async (req, res) => {
    const chatId = req.params.id;
    if (!ObjectId.isValid(chatId)) {
        return res.status(400).send("Invalid chat ID format.");
    }

    const database = req.app.locals.db;
    try {
        const collection = database.collection("chats");
        const [chat] = await collection
            .aggregate([
                { $match: { _id: new ObjectId(chatId) } },
                ...messageWindowStages(req.query.before, req.query.limit),
            ])
            .toArray();
        if (!chat) {
            return res.status(404).send("Chat not found.");
        }
        const position = chat.position ?? 0;
        const messages = (chat.window || []).map((message, offset) => ({
            index: position + offset,
            date: message.date,
            author: message.author,
            content: message.content,
        }));
        res.json({
            chatId,
            chatName: chat.chatName,
            totalMessages: chat.totalMessages,
            totalAttachments: chat.totalAttachments,
            messages,
            hasMore: position > 0,
        });
    } catch (error) {
        console.error("Error fetching chat messages from MongoDB:", error);
        res.status(500).send("Error fetching chat messages from MongoDB.");
    }
};

const searchMessages = async (req, res) => {
    const query = typeof req.query.q === "string" ? req.query.q.trim() : "";
    if (!query) {
        return res.status(400).send("Search query 'q' is required.");
    }
    if (query.length > MAX_QUERY_LENGTH) {
        return res.status(400).send("Search query is too long.");
    }

    const pattern = escapeRegexLiteral(query);
    const database = req.app.locals.db;
    try {
        const collection = database.collection("chats");
        const pipeline = [
            { $unwind: { path: "$messages", includeArrayIndex: "messageIndex" } },
            {
                $match: {
                    "messages.content": { $not: { $regex: attachmentContentPattern.source } },
                    $expr: {
                        $regexMatch: {
                            input: "$messages.content",
                            regex: pattern,
                            options: "i",
                        },
                    },
                },
            },
            {
                $addFields: {
                    dateParts: {
                        $regexFind: {
                            input: "$messages.date",
                            regex: "^(\\d{1,2})/(\\d{1,2})/(\\d{2}) (\\d{1,2}):(\\d{2}):(\\d{2})$",
                        },
                    },
                },
            },
            {
                $addFields: {
                    messageDate: {
                        $dateFromString: {
                            dateString: {
                                $cond: {
                                    if: {
                                        $eq: [
                                            { $size: { $ifNull: ["$dateParts.captures", []] } },
                                            6,
                                        ],
                                    },
                                    then: {
                                        $concat: [
                                            { $arrayElemAt: ["$dateParts.captures", 0] }, "/",
                                            { $arrayElemAt: ["$dateParts.captures", 1] }, "/20",
                                            { $arrayElemAt: ["$dateParts.captures", 2] }, " ",
                                            { $arrayElemAt: ["$dateParts.captures", 3] }, ":",
                                            { $arrayElemAt: ["$dateParts.captures", 4] }, ":",
                                            { $arrayElemAt: ["$dateParts.captures", 5] },
                                        ],
                                    },
                                    else: "",
                                },
                            },
                            format: "%d/%m/%Y %H:%M:%S",
                            timezone: "UTC",
                            onError: null,
                        },
                    },
                },
            },
            { $sort: { messageDate: -1, chatName: 1, messageIndex: 1 } },
            { $limit: MAX_SEARCH_RESULTS },
            {
                $project: {
                    _id: 0,
                    chatId: { $toString: "$_id" },
                    chatName: 1,
                    messageIndex: 1,
                    author: "$messages.author",
                    date: "$messages.date",
                    content: "$messages.content",
                },
            },
        ];

        const rows = await collection.aggregate(pipeline).toArray();
        const results = rows.map((row) => ({
            ...row,
            snippet: buildSnippet(row.content, query),
        }));
        res.json({ query, total: results.length, results });
    } catch (error) {
        console.error("Error searching messages from MongoDB:", error);
        res.status(500).send("Error searching messages.");
    }
};

const deleteChat = async (req, res) => {
    const chatId = req.params.id;
    console.log("Received chat ID for deletion:", chatId);

    if (!ObjectId.isValid(chatId)) {
        return res.status(400).send("Invalid chat ID format.");
    }

    const database = req.app.locals.db;
    try {
        const collection = database.collection("chats");
        const chat = await collection.findOne({ _id: new ObjectId(chatId) });

        if (!chat) {
            return res.status(404).send("Chat not found.");
        }

        await collection.deleteOne({ _id: new ObjectId(chatId) });
        res.status(200).send("Chat deleted.");
    } catch (error) {
        console.error("Error deleting chat from MongoDB:", error);
        res.status(500).send("Error deleting chat from MongoDB.");
    }
};

const batchDeleteChats = async (req, res) => {
    const ids = req.body?.ids;
    if (
        !Array.isArray(ids) ||
        ids.some((id) => typeof id !== "string" || id.length === 0)
    ) {
        return res.status(400).send("Request body must be { ids: string[] }.");
    }

    const database = req.app.locals.db;
    try {
        // Ids that are not valid ObjectIds are ignored instead of failing
        // the whole batch, matching the "unknown ids are ignored" behavior.
        const objectIds = ids
            .filter((id) => ObjectId.isValid(id))
            .map((id) => new ObjectId(id));
        const result = await database
            .collection("chats")
            .deleteMany({ _id: { $in: objectIds } });
        res.json({ deletedCount: result.deletedCount });
    } catch (error) {
        console.error("Error batch deleting chats from MongoDB:", error);
        res.status(500).send("Error deleting chats from MongoDB.");
    }
};

const getMedia = async (req, res) => {
    const key = req.params.key;
    const s3Client = req.app.locals.s3Client;
    const bucket = req.app.locals.s3Bucket;

    try {
        const response = await s3Client.send(new GetObjectCommand({
            Bucket: bucket,
            Key: key,
        }));

        const contentTypes = {
            ".jpg": "image/jpeg",
            ".jpeg": "image/jpeg",
            ".png": "image/png",
            ".gif": "image/gif",
            ".webp": "image/webp",
            ".mp4": "video/mp4",
            ".webm": "video/webm",
        };
        const contentType = contentTypes[path.extname(key).toLowerCase()] || "application/octet-stream";
        res.setHeader("Content-Type", contentType);
        if (response.ContentLength) {
            res.setHeader("Content-Length", String(response.ContentLength));
        }
        response.Body.pipe(res);
    } catch (error) {
        console.error("Error fetching media from storage:", error);
        res.status(404).send("Media not found.");
    }
};

module.exports = {
    getRoot,
    getChats,
    getChatData,
    getChatMessages,
    getParticipantFacet,
    uploadChat,
    deleteChat,
    batchDeleteChats,
    getMedia,
    searchMessages,
    escapeRegexLiteral,
};
