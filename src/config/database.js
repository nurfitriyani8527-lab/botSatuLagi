const { MongoClient } = require("mongodb");

const uri = process.env.MONGODB_URI;
const mongoClient = new MongoClient(uri);

const database = mongoClient.db("botCaya");

let connected = false;


async function koneksi() {
    if (connected) return;

    await mongoClient.connect();
    connected = true;

    console.log("MongoDB terhubung!");
}

module.exports = { koneksi, database };