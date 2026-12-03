-- ====================================================================
-- GOLF TRACKER - ESQUEMA DE BASE DE DATOS (SUPABASE)
-- Copiá y pegá este código en el "SQL Editor" de tu panel de Supabase
-- y hacé clic en "RUN".
-- ====================================================================

-- 1. CREAR TABLA DE CANCHAS (golf_courses)
CREATE TABLE IF NOT EXISTS public.golf_courses (
    id TEXT PRIMARY KEY,
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    par INTEGER NOT NULL,
    course_rating NUMERIC NOT NULL,
    slope_rating INTEGER NOT NULL,
    holes_par INTEGER[] NOT NULL,
    created_at TIMESTAMPTZ DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL
);

-- Habilitar Row Level Security (RLS) para Canchas
ALTER TABLE public.golf_courses ENABLE ROW LEVEL SECURITY;

-- Políticas de Seguridad RLS para Canchas:
-- Cualquiera puede leer todas las canchas (públicas y compartidas por usuarios)
DROP POLICY IF EXISTS "Allow select for user's own or public courses" ON public.golf_courses;
CREATE POLICY "Allow select for user's own or public courses" ON public.golf_courses
    FOR SELECT USING (true);

-- Solo el usuario creador puede insertar
CREATE POLICY "Allow insert for users on their own courses" ON public.golf_courses
    FOR INSERT WITH CHECK (auth.uid() = user_id);

-- Solo el usuario creador puede actualizar
CREATE POLICY "Allow update for users on their own courses" ON public.golf_courses
    FOR UPDATE USING (auth.uid() = user_id);

-- Solo el usuario creador puede borrar
CREATE POLICY "Allow delete for users on their own courses" ON public.golf_courses
    FOR DELETE USING (auth.uid() = user_id);


-- 2. CREAR TABLA DE SALIDAS (golf_rounds)
CREATE TABLE IF NOT EXISTS public.golf_rounds (
    id TEXT PRIMARY KEY,
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE DEFAULT auth.uid() NOT NULL,
    course_id TEXT REFERENCES public.golf_courses(id) ON DELETE RESTRICT,
    date DATE NOT NULL,
    strokes INTEGER[] NOT NULL,
    putts INTEGER[] NOT NULL,
    penalties INTEGER[] NOT NULL,
    total_strokes INTEGER NOT NULL,
    played_par INTEGER NOT NULL,
    score_differential NUMERIC NOT NULL,
    notes TEXT,
    created_at TIMESTAMPTZ DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL
);

-- Habilitar Row Level Security (RLS) para Salidas
ALTER TABLE public.golf_rounds ENABLE ROW LEVEL SECURITY;

-- Políticas de Seguridad RLS para Salidas (Privacidad Absoluta: cada uno ve solo lo suyo):
-- Solo ver mis propias rondas
CREATE POLICY "Allow select for user's own rounds" ON public.golf_rounds
    FOR SELECT USING (auth.uid() = user_id);

-- Solo insertar mis propias rondas
CREATE POLICY "Allow insert for user's own rounds" ON public.golf_rounds
    FOR INSERT WITH CHECK (auth.uid() = user_id);

-- Solo actualizar mis propias rondas
CREATE POLICY "Allow update for user's own rounds" ON public.golf_rounds
    FOR UPDATE USING (auth.uid() = user_id);

-- Solo borrar mis propias rondas
CREATE POLICY "Allow delete for user's own rounds" ON public.golf_rounds
    FOR DELETE USING (auth.uid() = user_id);


-- 3. CREAR TABLA DE PARTIDAS EN VIVO / LOBBIES (golf_live_lobbies)
CREATE TABLE IF NOT EXISTS public.golf_live_lobbies (
    id TEXT PRIMARY KEY,
    course_id TEXT REFERENCES public.golf_courses(id) ON DELETE CASCADE,
    creator_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    creator_name TEXT NOT NULL,
    status TEXT DEFAULT 'active' NOT NULL,
    players JSONB NOT NULL DEFAULT '[]'::jsonb,
    created_at TIMESTAMPTZ DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL,
    updated_at TIMESTAMPTZ DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL
);

-- Habilitar RLS para Lobbies
ALTER TABLE public.golf_live_lobbies ENABLE ROW LEVEL SECURITY;

-- Políticas de Seguridad RLS para Lobbies (acceso libre para lectura/escritura mediante el ID de la partida)
CREATE POLICY "Allow public select on active lobbies" ON public.golf_live_lobbies FOR SELECT USING (true);
CREATE POLICY "Allow public insert on lobbies" ON public.golf_live_lobbies FOR INSERT WITH CHECK (true);
CREATE POLICY "Allow public update on lobbies" ON public.golf_live_lobbies FOR UPDATE USING (true);


-- 4. BACKUP AUTOMÁTICO INMUTABLE DE TARJETAS (golf_rounds_backup)
-- Registra automáticamente cada creación, modificación o eliminación en golf_rounds
CREATE TABLE IF NOT EXISTS public.golf_rounds_backup (
    backup_id BIGSERIAL PRIMARY KEY,
    round_id TEXT NOT NULL,
    user_id UUID NOT NULL,
    course_id TEXT,
    date DATE NOT NULL,
    strokes INTEGER[] NOT NULL,
    putts INTEGER[] NOT NULL,
    penalties INTEGER[] NOT NULL,
    total_strokes INTEGER NOT NULL,
    played_par INTEGER NOT NULL,
    score_differential NUMERIC NOT NULL,
    notes TEXT,
    operation TEXT NOT NULL,
    backed_up_at TIMESTAMPTZ DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_golf_rounds_backup_user_date
    ON public.golf_rounds_backup (user_id, date DESC, backed_up_at DESC);

ALTER TABLE public.golf_rounds_backup ENABLE ROW LEVEL SECURITY;

-- Solo lectura de sus propios backups (sin UPDATE ni DELETE para preservar historial inmutable)
DROP POLICY IF EXISTS "Allow select for user's own round backups" ON public.golf_rounds_backup;
CREATE POLICY "Allow select for user's own round backups" ON public.golf_rounds_backup
    FOR SELECT USING (auth.uid() = user_id);

CREATE OR REPLACE FUNCTION public.backup_golf_round_changes()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
    IF (TG_OP = 'INSERT') THEN
        INSERT INTO public.golf_rounds_backup (
            round_id, user_id, course_id, date, strokes, putts, penalties,
            total_strokes, played_par, score_differential, notes, operation
        ) VALUES (
            NEW.id, NEW.user_id, NEW.course_id, NEW.date, NEW.strokes, NEW.putts, NEW.penalties,
            NEW.total_strokes, NEW.played_par, NEW.score_differential, NEW.notes, 'INSERT'
        );
        RETURN NEW;
    ELSIF (TG_OP = 'UPDATE') THEN
        IF (OLD IS DISTINCT FROM NEW) THEN
            INSERT INTO public.golf_rounds_backup (
                round_id, user_id, course_id, date, strokes, putts, penalties,
                total_strokes, played_par, score_differential, notes, operation
            ) VALUES (
                OLD.id, OLD.user_id, OLD.course_id, OLD.date, OLD.strokes, OLD.putts, OLD.penalties,
                OLD.total_strokes, OLD.played_par, OLD.score_differential, OLD.notes, 'UPDATE_BEFORE'
            );
            INSERT INTO public.golf_rounds_backup (
                round_id, user_id, course_id, date, strokes, putts, penalties,
                total_strokes, played_par, score_differential, notes, operation
            ) VALUES (
                NEW.id, NEW.user_id, NEW.course_id, NEW.date, NEW.strokes, NEW.putts, NEW.penalties,
                NEW.total_strokes, NEW.played_par, NEW.score_differential, NEW.notes, 'UPDATE_AFTER'
            );
        END IF;
        RETURN NEW;
    ELSIF (TG_OP = 'DELETE') THEN
        INSERT INTO public.golf_rounds_backup (
            round_id, user_id, course_id, date, strokes, putts, penalties,
            total_strokes, played_par, score_differential, notes, operation
        ) VALUES (
            OLD.id, OLD.user_id, OLD.course_id, OLD.date, OLD.strokes, OLD.putts, OLD.penalties,
            OLD.total_strokes, OLD.played_par, OLD.score_differential, OLD.notes, 'DELETE'
        );
        RETURN OLD;
    END IF;
    RETURN NULL;
END;
$$;

DROP TRIGGER IF EXISTS trg_golf_rounds_backup ON public.golf_rounds;
CREATE TRIGGER trg_golf_rounds_backup
    AFTER INSERT OR UPDATE OR DELETE ON public.golf_rounds
    FOR EACH ROW EXECUTE FUNCTION public.backup_golf_round_changes();

-- Respaldo inicial de todas las tarjetas existentes en golf_rounds
INSERT INTO public.golf_rounds_backup (
    round_id, user_id, course_id, date, strokes, putts, penalties,
    total_strokes, played_par, score_differential, notes, operation
)
SELECT
    r.id, r.user_id, r.course_id, r.date, r.strokes, r.putts, r.penalties,
    r.total_strokes, r.played_par, r.score_differential, r.notes, 'INITIAL_BACKFILL'
FROM public.golf_rounds r
WHERE NOT EXISTS (
    SELECT 1 FROM public.golf_rounds_backup b WHERE b.round_id = r.id
);
