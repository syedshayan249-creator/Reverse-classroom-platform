// Study materials (converted from MaterialsPanel.java)
const materialModel = require('../models/materialModel');
const { HttpError, asyncHandler } = require('../utils/httpError');
const { isEmpty, parseId } = require('../utils/validators');
const { fullPath, displayName, removeFile, sendStoredFile } = require('../utils/files');
const fs = require('fs');

const list = asyncHandler(async (req, res) => {
  const rows = await materialModel.getAll();
  // never expose the server path - send only a readable file name
  res.json(rows.map(({ filePath, ...m }) => ({ ...m, fileName: displayName(filePath) })));
});

const create = asyncHandler(async (req, res) => {
  try {
    const { title, description } = req.body || {};
    if (isEmpty(title)) throw new HttpError(400, 'Please enter a title.');
    if (String(title).trim().length > 150) throw new HttpError(400, 'Title is too long (max 150 characters).');
    if (!req.file) throw new HttpError(400, 'Please choose a file.');
    await materialModel.add(req.user.id, String(title).trim(), String(description || '').trim(), req.file.filename);
    res.status(201).json({ message: 'Material uploaded.' });
  } catch (err) {
    if (req.file) removeFile(req.file.filename); // do not keep files that were not saved
    throw err;
  }
});

const remove = asyncHandler(async (req, res) => {
  const id = parseId(req.params.id);
  const material = await materialModel.getById(id);
  if (!material) throw new HttpError(404, 'Material not found.');
  await materialModel.remove(id);
  removeFile(material.filePath);
  res.json({ message: 'Material deleted.' });
});

const download = asyncHandler(async (req, res) => {
  const material = await materialModel.getById(parseId(req.params.id));
  if (!material) throw new HttpError(404, 'Material not found.');
  const file = fullPath(material.filePath);
  if (!fs.existsSync(file)) throw new HttpError(404, 'File not found on the server.');
  sendStoredFile(res, material.filePath);
});

module.exports = { list, create, remove, download };
