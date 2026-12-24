// Collection "materials":  { id, teacherId, title, description, filePath, uploadedAt }
const { collection, nextId } = require('../config/db');
const userModel = require('./userModel');
const { formatDateTime } = require('../utils/dates');

async function add(teacherId, title, description, filePath) {
  const materials = await collection('materials');
  await materials.insertOne({ id: await nextId('materials'), teacherId, title, description, filePath, uploadedAt: new Date() });
}

async function getAll() {
  const materials = await collection('materials');
  const docs = await materials.find({}, { projection: { _id: 0 } }).sort({ uploadedAt: -1, id: -1 }).toArray();
  const teachers = await userModel.namesByIds(docs.map((m) => m.teacherId));
  return docs.map((m) => ({
    id: m.id, title: m.title, description: m.description || '',
    teacher: teachers[m.teacherId]?.fullName || '', uploadedAt: formatDateTime(m.uploadedAt), filePath: m.filePath,
  }));
}

async function getById(id) {
  const materials = await collection('materials');
  const m = await materials.findOne({ id }, { projection: { _id: 0, id: 1, filePath: 1 } });
  return m || null;
}

async function remove(id) {
  const materials = await collection('materials');
  return (await materials.deleteOne({ id })).deletedCount > 0;
}

module.exports = { add, getAll, getById, remove };
