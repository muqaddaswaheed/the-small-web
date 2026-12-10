// Loads the compiled app under plain Node's ESM loader, without the test runner,
// so import errors that Vitest tolerates (such as a named import that a CommonJS
// package does not expose) fail here. It only imports modules: no server starts
// and no database is contacted.
process.env.MONGODB_URI ??= 'mongodb://127.0.0.1:27017';
await import('../dist/app.module.js');
console.log('smoke: compiled app loads under plain Node');
