import express from 'express'
import http from 'http'
import { injectMiddleware } from './middlewares'
import { injectRoutes } from './routes'
import { Env } from './utils/constants/Env'

const app = express()
injectMiddleware(app)

// Create HTTP server for Socket.IO
const server = http.createServer(app)

// Use the routes
injectRoutes(app)

// Start the Express server.
const PORT = Env.PORT

  ; (async function startServer() {
    // test db connecetion
    //

    // Use the HTTP server instead of app.listen
    server.listen(PORT, () => {
      console.log(`Server listening on port ${PORT}`)
      console.log(`Server started at: ${new Date().toISOString()}`)
    })
  })()
