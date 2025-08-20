const cds = require("@sap/cds");
const proxy = require("@cap-js-community/odata-v2-adapter");
cds.on("bootstrap", app => app.use(proxy()));// OData V4 to V2 adapter
module.exports = cds.server;