import { createClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.VITE_SUPABASE_URL!
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!

const supabase = createClient(supabaseUrl, supabaseServiceKey)

async function createAdmin() {
  const email = 'admin@pau.edu.ng'
  const password = 'admin123456'

  const { data, error } = await supabase.auth.admin.createUser({
    email,
    password,
    user_metadata: {
      full_name: 'Admin User',
      role: 'admin',
    },
    email_confirm: true,
  })

  if (error) {
    console.error('Error creating admin:', error)
    return
  }

  await supabase.from('profiles').update({ role: 'admin' }).eq('id', data.user.id)

  console.log('Admin created successfully:', data.user.email)
}

createAdmin()