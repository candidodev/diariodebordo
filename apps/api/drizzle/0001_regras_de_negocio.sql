-- Regras que o banco garante sozinho, mesmo que um erro na API deixe passar.

-- RN01 e RN02: projeto em andamento, pausado ou concluído sempre tem pelo menos
-- 1 estudante pesquisador e 1 professor orientador com vínculo aceito.
--
-- A conferência acontece no fim da transação (DEFERRED), para permitir trocas em dois passos.
-- O bloqueio da linha do projeto impede que duas remoções simultâneas passem ao mesmo tempo.
CREATE FUNCTION enforce_project_team() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE
  target uuid;
  current_status text;
  students int;
  advisors int;
BEGIN
  IF TG_TABLE_NAME = 'projects' THEN
    target := NEW.id;
  ELSE
    target := OLD.project_id;
  END IF;

  SELECT status INTO current_status FROM projects WHERE id = target FOR NO KEY UPDATE;
  IF NOT FOUND OR current_status NOT IN ('active', 'paused', 'completed') THEN
    RETURN NULL;
  END IF;

  SELECT count(*) FILTER (WHERE role = 'student_researcher'),
         count(*) FILTER (WHERE role = 'advisor')
    INTO students, advisors
    FROM project_members
   WHERE project_id = target AND status = 'active';

  IF students < 1 OR advisors < 1 THEN
    RAISE EXCEPTION 'O projeto precisa de pelo menos 1 estudante pesquisador e 1 orientador.'
      USING ERRCODE = 'check_violation', CONSTRAINT = 'project_team_minimum';
  END IF;
  RETURN NULL;
END;
$$;
--> statement-breakpoint
CREATE CONSTRAINT TRIGGER projects_team_minimum
  AFTER INSERT OR UPDATE OF status ON projects
  DEFERRABLE INITIALLY DEFERRED
  FOR EACH ROW EXECUTE FUNCTION enforce_project_team();
--> statement-breakpoint
CREATE CONSTRAINT TRIGGER project_members_team_minimum
  AFTER UPDATE OR DELETE ON project_members
  DEFERRABLE INITIALLY DEFERRED
  FOR EACH ROW EXECUTE FUNCTION enforce_project_team();
--> statement-breakpoint
-- RF06: versão aprovada do Termo de Abertura não muda nem some.
-- Só é apagada junto com o projeto inteiro.
CREATE FUNCTION protect_approved_charter() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF OLD.approved_by IS NOT NULL
     AND (TG_OP = 'UPDATE' OR EXISTS (SELECT 1 FROM projects WHERE id = OLD.project_id)) THEN
    RAISE EXCEPTION 'Versão aprovada do termo de abertura não pode ser alterada.'
      USING ERRCODE = 'check_violation', CONSTRAINT = 'approved_charter_immutable';
  END IF;
  IF TG_OP = 'DELETE' THEN
    RETURN OLD;
  END IF;
  RETURN NEW;
END;
$$;
--> statement-breakpoint
CREATE TRIGGER project_charters_immutable
  BEFORE UPDATE OR DELETE ON project_charters
  FOR EACH ROW EXECUTE FUNCTION protect_approved_charter();
