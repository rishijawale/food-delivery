import { createRequire } from "module"

const require = createRequire(import.meta.url)
const serverless = require("serverless-http")
const app = require("../backend/app")

export default serverless(app)
