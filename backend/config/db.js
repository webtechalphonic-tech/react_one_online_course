const mongoose = require('mongoose');
const path = require('path');
const fs = require('fs');

let memoryServer = null;

async function connectDB() {
  const uri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/edupro_academy';
  const useMemoryPref = (process.env.USE_MEMORY_DB || 'auto').toLowerCase();

  if (useMemoryPref !== 'true') {
    try {
      await mongoose.connect(uri, {
        serverSelectionTimeoutMS: 3000,
      });
      console.log(`[MongoDB] Connected to primary URI: ${uri}`);
      return { mode: 'primary', uri };
    } catch (err) {
      if (useMemoryPref === 'false') {
        throw err;
      }
      console.warn(
        `[MongoDB] Primary URI (${uri}) unreachable (${err.message}). Starting embedded MongoMemoryServer...`
      );
    }
  }

  const { MongoMemoryServer } = require('mongodb-memory-server');
  const dbPath = path.join(__dirname, '..', '.local_mongo_data');
  if (!fs.existsSync(dbPath)) {
    fs.mkdirSync(dbPath, { recursive: true });
  }

  try {
    memoryServer = await MongoMemoryServer.create({
      instance: {
        dbName: 'edupro_academy',
        dbPath,
        storageEngine: 'wiredTiger',
      },
    });
  } catch {
    // Fallback to pure ephemeral memory instance if wiredTiger lock exists
    memoryServer = await MongoMemoryServer.create({
      instance: { dbName: 'edupro_academy' },
    });
  }

  const memUri = memoryServer.getUri();
  await mongoose.connect(memUri);
  console.log(`[MongoDB] Connected to embedded MongoDB server at ${memUri}`);
  return { mode: 'memory', uri: memUri };
}

module.exports = { connectDB };
