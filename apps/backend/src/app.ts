import express from 'express'
import helmet from 'helmet'
import cors from 'cors'

/* eslint-disable import/first */

// middlewares
import loggingMiddleware from './middlewares/loggingMiddleware'
import errorMiddleware from './middlewares/errorMiddleware'

// utils
// NOTE: import axios for init interceptor for global axios
import '../../../packages/shared/src/utils/axios'

// routers
import ApiRouter from './api'

const app = express()

app.use(helmet())
app.use(cors())

app.use(express.urlencoded({ extended: true }))
app.use(express.json())

app.use(loggingMiddleware)

app.use('/api', ApiRouter())

app.use(errorMiddleware)

export default app
