import { sqliteTable, text, integer, primaryKey } from 'drizzle-orm/sqlite-core'
const cols=()=>({owner:text('owner').notNull(),run:integer('run').notNull(),rev:integer('rev').notNull(),data:text('data').notNull()})
export const runs=sqliteTable('runs',cols(),t=>[primaryKey({columns:[t.owner,t.run]})])
export const log=sqliteTable('ledger',{...cols(),kind:text('kind').notNull()},t=>[primaryKey({columns:[t.owner,t.run,t.rev]})])
