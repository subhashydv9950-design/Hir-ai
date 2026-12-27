-- Run only in an isolated test database as an administrator.
BEGIN;
CREATE ROLE hir_rls_test NOLOGIN NOSUPERUSER NOBYPASSRLS;
GRANT USAGE ON SCHEMA public TO hir_rls_test;
GRANT SELECT,INSERT,UPDATE,DELETE ON hir_profiles,hir_conversations,hir_messages TO hir_rls_test;
SET LOCAL ROLE hir_rls_test;
SELECT set_config('app.user_id','00000000-0000-4000-8000-000000000001',true);
INSERT INTO hir_profiles(id) VALUES ('00000000-0000-4000-8000-000000000001');
INSERT INTO hir_conversations(id,owner_id) VALUES ('00000000-0000-4000-8000-000000000011','00000000-0000-4000-8000-000000000001');
INSERT INTO hir_messages(id,conversation_id,owner_id,role,content) VALUES ('00000000-0000-4000-8000-000000000021','00000000-0000-4000-8000-000000000011','00000000-0000-4000-8000-000000000001','user','test');
SELECT set_config('app.user_id','00000000-0000-4000-8000-000000000002',true);
DO $$ BEGIN
 IF (SELECT count(*) FROM hir_profiles) <> 0 OR (SELECT count(*) FROM hir_conversations) <> 0 OR (SELECT count(*) FROM hir_messages) <> 0 THEN RAISE EXCEPTION 'cross-owner read allowed'; END IF;
 BEGIN
  INSERT INTO hir_profiles(id) VALUES ('00000000-0000-4000-8000-000000000001');
  RAISE EXCEPTION 'cross-owner insert allowed';
 EXCEPTION WHEN insufficient_privilege THEN NULL;
 END;
END $$;
SELECT set_config('app.user_id','',true);
DO $$ BEGIN
 IF (SELECT count(*) FROM hir_profiles) <> 0 OR (SELECT count(*) FROM hir_conversations) <> 0 OR (SELECT count(*) FROM hir_messages) <> 0 THEN RAISE EXCEPTION 'missing identity read allowed'; END IF;
END $$;
ROLLBACK;
