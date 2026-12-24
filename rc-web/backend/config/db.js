// Gives the models a database. Two modes, chosen in the .env file:
//   DB_MODE=local    (default) a built-in database stored in a file on your computer - nothing to install
//   DB_MODE=mongodb  a real MongoDB server (local install or Atlas), address in MONGODB_URI
require('dotenv').config();
const path = require('path');

const mode = (process.env.DB_MODE || 'local').toLowerCase();
const localFile = path.resolve(__dirname, '..', process.env.LOCAL_DB_FILE || 'data/db.json');

let dbPromise = null;

function connectMongo() {
  const { MongoClient } = require('mongodb'); // only loaded in mongodb mode
  const uri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017';
  const client = new MongoClient(uri, { serverSelectionTimeoutMS: 5000 });
  return client.connect().then((c) => c.db(process.env.DB_NAME || 'reverse_classroom'));
}

function getDb() {
  if (!dbPromise) {
    dbPromise = (mode === 'mongodb' ? connectMongo() : Promise.resolve(require('./localStore').open(localFile)))
      .catch((err) => { dbPromise = null; throw err; }); // allow a retry on the next request
  }
  return dbPromise;
}

// Usage: const users = await collection('users');
async function collection(name) {
  return (await getDb()).collection(name);
}

// Simple 1, 2, 3 ... ids per collection
async function nextId(name) {
  const counters = await collection('counters');
  const result = await counters.findOneAndUpdate(
    { _id: name }, { $inc: { seq: 1 } }, { upsert: true, returnDocument: 'after' });
  const doc = result && result.value !== undefined ? result.value : result; // works with every driver version
  return doc.seq;
}

const describe = () => (mode === 'mongodb' ? 'MongoDB server' : `local database file: ${localFile}`);

module.exports = { getDb, collection, nextId, describe };
