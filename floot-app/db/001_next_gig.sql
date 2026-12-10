-- Next Gig tables, added on top of Floot's auth resource (users, sessions, user_passwords,
-- password_reset_codes, login_attempts). Every row belongs to one member and is removed
-- with them (ON DELETE CASCADE) and by /_api/ng/delete_data.
CREATE TABLE IF NOT EXISTS user_state (
  user_id    integer PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  state      jsonb NOT NULL DEFAULT '{}'::jsonb,
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS library_docs (
  id         text PRIMARY KEY,
  user_id    integer NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name       text NOT NULL,
  body       text NOT NULL,
  approved   boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS library_docs_user_id_idx ON library_docs(user_id);

CREATE TABLE IF NOT EXISTS ai_usage (
  user_id integer NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  day     date NOT NULL,
  calls   integer NOT NULL DEFAULT 0,
  PRIMARY KEY (user_id, day)
);
