// Small shared helpers for the controllers
const AppError = require("./AppError");

/** Copy only the listed fields from `source` (ignores anything else the client sent) */
function pick(source = {}, fields) {
  return fields.reduce((out, field) => {
    if (source[field] !== undefined) out[field] = source[field];
    return out;
  }, {});
}

/** Escape text for use inside a regular expression */
const escapeRegex = (text) => String(text).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** Case-insensitive "contains" regular expression */
const containsRegex = (text) => new RegExp(escapeRegex(String(text).trim()), "i");

/** Page and page size from the query string, with limits */
function paging(query, defaultLimit = 12, maxLimit = 50) {
  const page = Math.max(1, parseInt(query.page, 10) || 1);
  const limit = Math.min(maxLimit, Math.max(1, parseInt(query.limit, 10) || defaultLimit));
  return { page, limit, skip: (page - 1) * limit };
}

/** Throw a 404 when a document wasn't found */
function found(doc, what = "Item") {
  if (!doc) throw new AppError(`${what} not found`, 404);
  return doc;
}

const sameId = (a, b) => a && b && String(a._id || a) === String(b._id || b);

module.exports = { pick, escapeRegex, containsRegex, paging, found, sameId };
