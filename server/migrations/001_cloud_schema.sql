-- HIR AI phase 8: PostgreSQL schema draft.
-- Authentication must supply the verified UUID as transaction-local app.user_id.
-- Not executed or deployed.

CREATE TABLE IF NOT EXISTS hir_profiles (
 id uuid PRIMARY KEY,
 display_name text NOT NULL DEFAULT '' CHECK (char_length(display_name) <= 120),
 created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS hir_conversations (
 id uuid PRIMARY KEY,
 owner_id uuid NOT NULL REFERENCES hir_profiles(id) ON DELETE CASCADE,
 title text NOT NULL DEFAULT 'New chat' CHECK (char_length(title) BETWEEN 1 AND 200),
 created_at timestamptz NOT NULL DEFAULT now(),
 updated_at timestamptz NOT NULL DEFAULT now(),
 UNIQUE(id, owner_id)
);
CREATE TABLE IF NOT EXISTS hir_messages (
 id uuid PRIMARY KEY,
 conversation_id uuid NOT NULL,
 owner_id uuid NOT NULL,
 role text NOT NULL CHECK(role IN ('user','assistant')),
 content text NOT NULL CHECK(char_length(content) BETWEEN 1 AND 100000),
 created_at timestamptz NOT NULL DEFAULT now(),
 FOREIGN KEY(conversation_id,owner_id) REFERENCES hir_conversations(id,owner_id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS hir_conversations_owner_idx ON hir_conversations(owner_id,updated_at DESC);
CREATE INDEX IF NOT EXISTS hir_messages_chat_idx ON hir_messages(conversation_id,created_at,id);

ALTER TABLE hir_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE hir_conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE hir_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE hir_profiles FORCE ROW LEVEL SECURITY;
ALTER TABLE hir_conversations FORCE ROW LEVEL SECURITY;
ALTER TABLE hir_messages FORCE ROW LEVEL SECURITY;

-- Missing or invalid session identity fails closed.
CREATE OR REPLACE FUNCTION hir_current_user() RETURNS uuid
LANGUAGE plpgsql STABLE AS $$
BEGIN
 RETURN NULLIF(current_setting('app.user_id',true),'')::uuid;
EXCEPTION WHEN invalid_text_representation THEN
 RETURN NULL;
END;
$$;

DROP POLICY IF EXISTS hir_profile_owner ON hir_profiles;
CREATE POLICY hir_profile_owner ON hir_profiles
 USING (id=hir_current_user()) WITH CHECK (id=hir_current_user());
DROP POLICY IF EXISTS hir_conversation_owner ON hir_conversations;
CREATE POLICY hir_conversation_owner ON hir_conversations
 USING (owner_id=hir_current_user()) WITH CHECK (owner_id=hir_current_user());
DROP POLICY IF EXISTS hir_message_owner ON hir_messages;
CREATE POLICY hir_message_owner ON hir_messages
 USING (owner_id=hir_current_user()) WITH CHECK (owner_id=hir_current_user());

-- Production must use a non-owner, non-superuser application role without BYPASSRLS.
-- Revoke public access; grant only the needed operations to the configured application role.
REVOKE ALL ON hir_profiles,hir_conversations,hir_messages FROM PUBLIC;
