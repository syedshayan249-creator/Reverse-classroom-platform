// A tiny LOCAL database stored in one JSON file (default: backend/data/db.json).
// It offers the same collection methods as MongoDB (insertOne, findOne, find, updateOne ...),
// so the rest of the app works unchanged. No installation and no server are needed.
const fs = require('fs');
const path = require('path');

// Dates are saved as { "$date": "..." } so they come back as real Date objects.
function replacer(key, value) {
  return this[key] instanceof Date ? { $date: this[key].toISOString() } : value;
}
function reviver(key, value) {
  return value && typeof value === 'object' && typeof value.$date === 'string' ? new Date(value.$date) : value;
}

// { field: value } and { field: { $in: [...], $lt: x, $ne: x } }
function matches(doc, filter = {}) {
  for (const [field, cond] of Object.entries(filter)) {
    const value = doc[field];
    if (cond && typeof cond === 'object' && !(cond instanceof Date)) {
      for (const [op, x] of Object.entries(cond)) {
        if (op === '$in') { if (!x.includes(value)) return false; }
        else if (op === '$lt') { if (!(value < x)) return false; }
        else if (op === '$ne') { if (value === x) return false; }
        else throw new Error(`Local database: operator ${op} is not supported`);
      }
    } else if (value !== cond) return false;
  }
  return true;
}

// Applies a MongoDB-style projection: { _id: 0 } or { id: 1, title: 1 }
function project(doc, projection) {
  const copy = structuredClone(doc);
  if (!projection) return copy;
  const include = Object.keys(projection).filter((k) => projection[k] && k !== '_id');
  if (include.length) for (const k of Object.keys(copy)) if (!include.includes(k) && k !== '_id') delete copy[k];
  if (projection._id === 0) delete copy._id;
  return copy;
}

function duplicateKeyError() {
  const err = new Error('E11000 duplicate key error');
  err.code = 11000; // same code MongoDB uses, so the error handler treats both alike
  return err;
}

function open(file) {
  let data = { collections: {}, indexes: {} };
  if (fs.existsSync(file)) {
    try { data = JSON.parse(fs.readFileSync(file, 'utf8'), reviver); }
    catch (e) { throw new Error(`Cannot read the database file ${file}: ${e.message}`); }
  }
  data.collections = data.collections || {};
  data.indexes = data.indexes || {};

  // Write to a temp file first, then replace - a crash can never leave a half-written database.
  const save = () => {
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file + '.tmp', JSON.stringify(data, replacer, 2));
    fs.renameSync(file + '.tmp', file);
  };

  function collection(name) {
    const rows = (data.collections[name] = data.collections[name] || []);
    const unique = (data.indexes[name] = data.indexes[name] || []);
    const checkUnique = (doc, except) => {
      for (const keys of unique) {
        if (rows.some((r) => r !== except && keys.every((k) => r[k] === doc[k]))) throw duplicateKeyError();
      }
    };

    return {
      async createIndex(spec, options) {
        if (!options || !options.unique) return;
        const keys = Object.keys(spec);
        if (!unique.some((u) => u.join() === keys.join())) { unique.push(keys); save(); }
      },
      async insertOne(doc) {
        const copy = structuredClone(doc);
        checkUnique(copy);
        rows.push(copy);
        save();
        return { insertedId: copy._id };
      },
      async findOne(filter, options) {
        const doc = rows.find((r) => matches(r, filter));
        return doc ? project(doc, options && options.projection) : null;
      },
      find(filter, options) {
        const found = rows.filter((r) => matches(r, filter));
        const projection = options && options.projection;
        return {
          sort(spec) {
            const keys = Object.entries(spec);
            found.sort((a, b) => {
              for (const [k, dir] of keys) {
                const c = a[k] > b[k] ? 1 : a[k] < b[k] ? -1 : 0;
                if (c) return c * dir;
              }
              return 0;
            });
            return this;
          },
          async toArray() { return found.map((d) => project(d, projection)); },
        };
      },
      async countDocuments(filter) { return rows.filter((r) => matches(r, filter)).length; },
      async updateOne(filter, update) {
        const doc = rows.find((r) => matches(r, filter));
        if (!doc) return { matchedCount: 0 };
        const updated = { ...doc, ...(update.$set || {}) };
        checkUnique(updated, doc);
        Object.assign(doc, update.$set || {});
        save();
        return { matchedCount: 1 };
      },
      async findOneAndUpdate(filter, update, options) {
        let doc = rows.find((r) => matches(r, filter));
        if (!doc && options && options.upsert) { doc = { ...filter }; rows.push(doc); }
        if (!doc) return null;
        for (const [k, v] of Object.entries(update.$inc || {})) doc[k] = (doc[k] || 0) + v;
        Object.assign(doc, update.$set || {});
        save();
        return structuredClone(doc);
      },
      async deleteOne(filter) {
        const i = rows.findIndex((r) => matches(r, filter));
        if (i >= 0) { rows.splice(i, 1); save(); }
        return { deletedCount: i >= 0 ? 1 : 0 };
      },
      async deleteMany(filter) {
        let count = 0;
        for (let i = rows.length - 1; i >= 0; i--) if (matches(rows[i], filter)) { rows.splice(i, 1); count++; }
        if (count) save();
        return { deletedCount: count };
      },
    };
  }

  return { collection };
}

module.exports = { open };
