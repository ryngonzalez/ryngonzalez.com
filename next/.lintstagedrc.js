module.exports = {
  "*": "node ./scripts/check-filenames.js",
  "*.{js,jsx,ts,tsx,md,html,css}": "prettier --write",
  "*.{js,jsx,ts,tsx}": "eslint --fix",
}
