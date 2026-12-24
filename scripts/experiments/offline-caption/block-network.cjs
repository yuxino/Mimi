// Lab guard for the pinned translation package and its Node workers.
// This blocks the package's ordinary network paths, not arbitrary native code.
const deny = () => { throw Error("Network disabled in local evaluation"); };
const net = require("node:net");
net.Socket.prototype.connect = deny;
net.connect = net.createConnection = require("node:tls").connect = deny;
globalThis.fetch = deny;
require("node:module").syncBuiltinESMExports();
