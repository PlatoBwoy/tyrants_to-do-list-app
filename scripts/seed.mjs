// Creates the judges' test account with sample data. Usage: npm run seed
import { createClient } from '@supabase/supabase-js'

const email = process.env.TEST_EMAIL || 'judge@example.com'
const password = process.env.TEST_PASSWORD || 'JudgePass123!'
const admin = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY)

const { data, error } = await admin.auth.admin.createUser({ email, password, email_confirm: true })
if (error) { console.error(error.message); process.exit(1) }
const user_id = data.user.id

const sample = {
  'Groceries': [['Milk', true], ['Bread', false], ['Tomatoes', false], ['Rice', true]],
  'Work': [['Send weekly report', true], ['Book team offsite', false], ['Review pull requests', false]],
}
for (const [name, items] of Object.entries(sample)) {
  const { data: list, error: e1 } = await admin.from('lists').insert({ name, user_id }).select().single()
  if (e1) throw e1
  const { error: e2 } = await admin.from('items').insert(items.map(([text, done]) => ({ list_id: list.id, user_id, text, done })))
  if (e2) throw e2
}
console.log(`Seeded ${email} / ${password}`)
