
CREATE TABLE public.users (
  id            serial PRIMARY KEY,
  name          character varying NOT NULL,
  email         character varying NOT NULL UNIQUE,
  password_hash text NOT NULL,
  role          character varying NOT NULL
                CHECK (role IN ('ADMIN', 'OWNER', 'ENGINEER', 'FARMER')),
  created_at    timestamp without time zone DEFAULT now()
);

CREATE TABLE public.farms (
  id         serial PRIMARY KEY,
  name       character varying NOT NULL,
  owner_id   integer REFERENCES public.users (id),
  created_at timestamp without time zone DEFAULT now()
);

-- Which users work on which farm, and in which role.
CREATE TABLE public.farm_users (
  id         serial PRIMARY KEY,
  farm_id    integer NOT NULL REFERENCES public.farms (id),
  user_id    integer NOT NULL REFERENCES public.users (id),
  role       character varying NOT NULL
             CHECK (role IN ('OWNER', 'ENGINEER', 'FARMER')),
  created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE public.trees (
  id             serial PRIMARY KEY,
  farm_id        integer REFERENCES public.farms (id),
  code           character varying,
  planted_at     date,
  created_at     timestamp without time zone DEFAULT now(),
  treestatus     character varying DEFAULT 'Healthy',
  owner_notes    text,
  task_order     integer DEFAULT 0,   -- position in the daily task cycle
  last_task_date date,                -- set by the daily job
  image_url      text
);

CREATE TABLE public.tasks (
  id          serial PRIMARY KEY,
  tree_id     integer REFERENCES public.trees (id),
  farmer_id   integer REFERENCES public.users (id),
  task_date   date NOT NULL,
  note        text,
  created_at  timestamp without time zone DEFAULT now(),
  status      character varying,
  assigned_by integer REFERENCES public.users (id),
  task_type   character varying DEFAULT 'check',
  trees_ids   integer[],              -- trees covered by a multi-tree task
  trees_codes text[],
  needs_check boolean DEFAULT false
);

CREATE TABLE public.tree_images (
  id                serial PRIMARY KEY,
  tree_id           integer NOT NULL REFERENCES public.trees (id),
  task_id           integer REFERENCES public.tasks (id),
  image_url         text NOT NULL,
  added_by          integer REFERENCES public.users (id),
  note              text,
  created_at        timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
  client_request_id uuid UNIQUE       -- makes offline re-sends safe
);

CREATE TABLE public.notifications (
  id         serial PRIMARY KEY,
  user_id    integer REFERENCES public.users (id),
  message    text,
  title      text,
  is_read    boolean DEFAULT false,
  created_at timestamp without time zone DEFAULT now()
);
