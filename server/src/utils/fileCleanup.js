const fs = require('fs');
const path = require('path');

/**
 * Remove a single file if it exists.
 * @param {string} filePath
 */
function removeFile(filePath) {
  try {
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
      console.log(`[cleanup] Removed file: ${filePath}`);
    }
  } catch (err) {
    console.error(`[cleanup] Failed to remove file ${filePath}:`, err.message);
  }
}

/**
 * Remove all files inside a directory (non-recursive, files only).
 * @param {string} dirPath
 */
function cleanDirectory(dirPath) {
  try {
    if (!fs.existsSync(dirPath)) return;

    const files = fs.readdirSync(dirPath);
    for (const file of files) {
      const fullPath = path.join(dirPath, file);
      if (fs.statSync(fullPath).isFile()) {
        fs.unlinkSync(fullPath);
        console.log(`[cleanup] Removed: ${fullPath}`);
      }
    }
  } catch (err) {
    console.error(`[cleanup] Failed to clean directory ${dirPath}:`, err.message);
  }
}

/**
 * Ensure a directory exists, create it if it doesn't.
 * @param {string} dirPath
 */
function ensureDir(dirPath) {
  if (!fs.existsSync(dirPath)) {
    fs.mkdirSync(dirPath, { recursive: true });
  }
}

module.exports = { removeFile, cleanDirectory, ensureDir };
