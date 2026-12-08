const mongoose = require('mongoose');

// Connects to MongoDB. If MONGO_URI is empty (quick local try-out),
// an in-memory MongoDB is started instead. Data is lost on restart.
async function connectDB() {
  let uri = process.env.MONGO_URI;
  if (!uri) {
    const { MongoMemoryServer } = require('mongodb-memory-server');
    const mem = await MongoMemoryServer.create();
    uri = mem.getUri('eventhub');
    console.warn('MONGO_URI not set: using a temporary in-memory database');
  }
  await mongoose.connect(uri);
  console.log('MongoDB connected');
}

module.exports = connectDB;
