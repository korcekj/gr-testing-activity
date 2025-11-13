import path from 'node:path'

process.env.NODE_CONFIG_DIR = [path.resolve(process.cwd(), 'config')].join(path.delimiter)
