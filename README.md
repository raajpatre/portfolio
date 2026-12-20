# Portfolio Website - Phase 1

## Setup Instructions

1. **Environment Variables**:
   Copy `.env.example` to `.env.local` and fill in the required credentials.
   ```bash
   cp .env.example .env.local
   ```

2. **Supabase Setup**:
   - Create a new project in your Supabase dashboard.
   - Go to the SQL Editor and run the queries found in `SUPABASE_MIGRATION.sql` to initialize the database schema and RLS policies.
   - Run [`battle_log_photos.sql`](supabase/migrations/battle_log_photos.sql) and [`battle_log_categories.sql`](supabase/migrations/battle_log_categories.sql) once per database in the SQL Editor. For an existing database, apply any pending migrations on their own.
   - Run [`battle_log_photo_crops.sql`](supabase/migrations/battle_log_photo_crops.sql) after `battle_log_photos.sql` to enable per-photo framing.
   - Get the URL, Anon Key, and Service Role Key from Project Settings > API and add them to `.env.local`.

3. **Cloudinary Setup**:
   - Create a Cloudinary account.
   - Get your Cloud Name, API Key, and API Secret and add them to `.env.local`.
   - Create a signed upload preset or folder named `raaj-portfolio/projects` and `raaj-portfolio/certificates`.

4. **Run Development Server**:
   ```bash
   npm run dev
   ```
