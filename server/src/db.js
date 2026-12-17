import mongoose from 'mongoose';

let connected = false;
export const isDbConnected = () => connected;

export async function connectDb(uri) {
  if (!uri) {
    console.log('[db] MONGO_URI not set — running without scan history');
    return;
  }
  try {
    await mongoose.connect(uri, { serverSelectionTimeoutMS: 3000 });
    connected = true;
    console.log('[db] connected to MongoDB');
    mongoose.connection.on('disconnected', () => { connected = false; });
    mongoose.connection.on('connected', () => { connected = true; });
  } catch (err) {
    console.warn(`[db] could not connect (${err.message}) — running without scan history`);
  }
}
