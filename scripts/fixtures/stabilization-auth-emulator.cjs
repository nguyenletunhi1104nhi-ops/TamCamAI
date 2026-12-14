// Standalone installed Auth Emulator; no Firebase CLI account/configuration read.
const path = require('node:path');
const base = process.argv[2];
const port = Number(process.argv[3]);
if (!path.isAbsolute(base) || !Number.isInteger(port) || port < 1024) throw Error('Invalid local emulator arguments');
const configPath = require.resolve(path.join(base, 'configstore.js'));
require.cache[configPath] = { id: configPath, filename: configPath, loaded: true,
  exports: { configstore: { get: () => undefined, set() {}, delete() {}, all: {} } } };
const net = require('node:net');
const connect = net.Socket.prototype.connect;
net.Socket.prototype.connect = function (...args) {
  const first = args[0];
  const options = Array.isArray(first) ? first[0] : first;
  const host = typeof options === 'object' ? options.host : args[1];
  if (host && !['127.0.0.1', 'localhost', '::1'].includes(host)) throw Error('External network disabled in Auth fixture');
  return connect.apply(this, args);
};
const { createApp } = require(path.join(base, 'emulator/auth/server.js'));
// Browser fixture uses a non-project API key; Auth Emulator resolves that key
// against this default. Keep it identical to its Admin SDK synthetic project.
createApp('demo-tamcam-phase13d', 0).then(app => {
  const server = app.listen(port, '127.0.0.1', () => console.log('AUTH_EMULATOR_READY'));
  process.on('SIGTERM', () => server.close(() => process.exit(0)));
}).catch(error => { console.error(error); process.exitCode = 1; });
