import { readFileSync } from 'node:fs'
import { createCollect } from '@stapleport/collect'

const { network, treasury, operation, data } = JSON.parse(readFileSync(0, 'utf8'))
if (!['createOrder', 'checkOrder'].includes(operation)) throw new Error('Invalid operation')
const client = createCollect({ network, treasury })
process.stdout.write(JSON.stringify(await client[operation](data)))
