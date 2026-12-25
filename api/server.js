const express = require("express");
const cors = require("cors");
const { MongoClient } = require("mongodb");
require("dotenv").config();

const app = express();
const port = Number(process.env.PORT) || 8080;

const routes = require("./routes");

const corsOptions = {
    origin: "*",
    optionsSuccessStatus: 200,
};

app.use(cors(corsOptions));
app.use(express.json());
app.use("/api", routes);

const uri = process.env.MONGODB_URI;
const client = new MongoClient(uri);

async function createDefaultCollection(database) {
    try {
        // Check if the collection exists
        const collections = await database
            .listCollections({ name: "chats" })
            .toArray();
        if (collections.length === 0) {
            await database.createCollection("chats");
            console.log("Default collection 'chats' created.");
        } else {
            console.log("Collection 'chats' already exists.");
        }
    } catch (error) {
        console.error("Error creating default collection:", error);
    }
}

const { S3Client, HeadBucketCommand, CreateBucketCommand } = require("@aws-sdk/client-s3");

const s3Client = new S3Client({
    endpoint: process.env.S3_ENDPOINT_URL || "http://localhost:3900",
    region: process.env.S3_REGION || "garage",
    forcePathStyle: true,
    credentials: {
        accessKeyId: process.env.S3_ACCESS_KEY,
        secretAccessKey: process.env.S3_SECRET_KEY,
    },
});

// Create default bucket if it doesn't exist
async function createDefaultBucket() {
    const bucket = process.env.S3_BUCKET_NAME;
    try {
        await s3Client.send(new HeadBucketCommand({ Bucket: bucket }));
        console.log("Bucket " + bucket + " already exists.");
    } catch (error) {
        if (error.name === "NotFound" || error.$metadata?.httpStatusCode === 404) {
            await s3Client.send(new CreateBucketCommand({ Bucket: bucket }));
            console.log("Default bucket " + bucket + " created.");
        } else {
            console.error("Error creating default bucket:", error);
        }
    }
}

async function startServer() {
    try {
        await client.connect();
        const database = client.db("wacbidb");
        await createDefaultCollection(database);
        await createDefaultBucket();

        app.locals.db = database;
        app.locals.s3Client = s3Client;
        app.locals.s3Bucket = process.env.S3_BUCKET_NAME;
        app.locals.publicMediaURL = process.env.MEDIA_PUBLIC_URL
            || 'http://localhost:8080/api/media/';

        app.listen(port, () => {
            console.log(`Server is running on http://localhost:${port}`);
        });
    } catch (error) {
        console.error("Error starting server:", error);
    }
}

startServer();
