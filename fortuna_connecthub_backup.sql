--
-- PostgreSQL database dump
--

\restrict rmjR52KgdZ7FwfYOPVcr3jVBMi2Z4pNNewTKwgX9UOjMvmSbGMCGnRoORdNBzgD

-- Dumped from database version 18.3
-- Dumped by pg_dump version 18.3

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET transaction_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

--
-- Name: pgcrypto; Type: EXTENSION; Schema: -; Owner: -
--

CREATE EXTENSION IF NOT EXISTS pgcrypto WITH SCHEMA public;


--
-- Name: EXTENSION pgcrypto; Type: COMMENT; Schema: -; Owner: -
--

COMMENT ON EXTENSION pgcrypto IS 'cryptographic functions';


SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- Name: connecthub_login_audit; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.connecthub_login_audit (
    audit_id bigint NOT NULL,
    user_id uuid,
    username character varying(100),
    event_type character varying(30) NOT NULL,
    success boolean DEFAULT false NOT NULL,
    ip_address character varying(50),
    user_agent text,
    event_details text,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


--
-- Name: connecthub_login_audit_audit_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.connecthub_login_audit_audit_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: connecthub_login_audit_audit_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.connecthub_login_audit_audit_id_seq OWNED BY public.connecthub_login_audit.audit_id;


--
-- Name: connecthub_roles; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.connecthub_roles (
    role_id integer NOT NULL,
    role_name character varying(50) NOT NULL,
    description text,
    is_active boolean DEFAULT true NOT NULL,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


--
-- Name: connecthub_roles_role_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.connecthub_roles_role_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: connecthub_roles_role_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.connecthub_roles_role_id_seq OWNED BY public.connecthub_roles.role_id;


--
-- Name: connecthub_sessions; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.connecthub_sessions (
    session_id uuid DEFAULT gen_random_uuid() NOT NULL,
    user_id uuid NOT NULL,
    token_hash text NOT NULL,
    expires_at timestamp without time zone NOT NULL,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    ip_address character varying(50),
    user_agent text
);


--
-- Name: connecthub_users; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.connecthub_users (
    user_id uuid DEFAULT gen_random_uuid() NOT NULL,
    username character varying(100) NOT NULL,
    email character varying(255) NOT NULL,
    password_hash text NOT NULL,
    full_name character varying(150),
    role_id integer NOT NULL,
    is_active boolean DEFAULT true NOT NULL,
    is_locked boolean DEFAULT false NOT NULL,
    failed_login_attempts integer DEFAULT 0 NOT NULL,
    last_login timestamp without time zone,
    password_changed_at timestamp without time zone,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    CONSTRAINT chk_failed_login_attempts CHECK ((failed_login_attempts >= 0))
);


--
-- Name: connecthub_login_audit audit_id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.connecthub_login_audit ALTER COLUMN audit_id SET DEFAULT nextval('public.connecthub_login_audit_audit_id_seq'::regclass);


--
-- Name: connecthub_roles role_id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.connecthub_roles ALTER COLUMN role_id SET DEFAULT nextval('public.connecthub_roles_role_id_seq'::regclass);


--
-- Data for Name: connecthub_login_audit; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.connecthub_login_audit (audit_id, user_id, username, event_type, success, ip_address, user_agent, event_details, created_at) FROM stdin;
1	0dd92077-18b4-475f-8fe4-80304ee0c8c2	sandeep@fortunaglobalsupplychain.com	LOGIN_FAILED	f	\N	\N	Invalid password - attempt 1 of 5	2026-11-30 14:31:55.119585
2	0dd92077-18b4-475f-8fe4-80304ee0c8c2	sandeep@fortunaglobalsupplychain.com	LOGIN_FAILED	f	\N	\N	Invalid password - attempt 2 of 5	2026-11-30 14:33:28.813229
3	0dd92077-18b4-475f-8fe4-80304ee0c8c2	sandeep@fortunaglobalsupplychain.com	LOGIN_FAILED	f	\N	\N	Invalid password - attempt 3 of 5	2026-11-30 14:33:30.559674
4	0dd92077-18b4-475f-8fe4-80304ee0c8c2	sandeep@fortunaglobalsupplychain.com	LOGIN_FAILED	f	\N	\N	Invalid password - attempt 4 of 5	2026-11-30 14:33:45.575762
5	0dd92077-18b4-475f-8fe4-80304ee0c8c2	sandeep@fortunaglobalsupplychain.com	LOGIN_SUCCESS	t	::1	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36	Successful login - Role: SUPER_ADMIN	2026-11-30 15:11:52.55604
6	0dd92077-18b4-475f-8fe4-80304ee0c8c2	sandeep@fortunaglobalsupplychain.com	LOGIN_SUCCESS	t	::1	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36	Successful login - Role: SUPER_ADMIN	2026-11-30 15:15:44.441996
7	0dd92077-18b4-475f-8fe4-80304ee0c8c2	sandeep@fortunaglobalsupplychain.com	LOGIN_SUCCESS	t	::1	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36	Successful login - Role: SUPER_ADMIN	2026-11-30 15:16:00.248954
8	0dd92077-18b4-475f-8fe4-80304ee0c8c2	sandeep@fortunaglobalsupplychain.com	LOGIN_SUCCESS	t	::1	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36	Successful login - Role: SUPER_ADMIN	2026-11-30 15:16:57.069562
9	0dd92077-18b4-475f-8fe4-80304ee0c8c2	sandeep@fortunaglobalsupplychain.com	LOGIN_SUCCESS	t	::1	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36	Successful login - Role: SUPER_ADMIN	2026-11-30 16:13:21.582888
10	0dd92077-18b4-475f-8fe4-80304ee0c8c2	sandeep@fortunaglobalsupplychain.com	LOGIN_SUCCESS	t	::1	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36	Successful login - Role: SUPER_ADMIN	2026-11-30 16:16:54.585115
11	0dd92077-18b4-475f-8fe4-80304ee0c8c2	sandeep@fortunaglobalsupplychain.com	LOGIN_SUCCESS	t	::1	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36	Successful login - Role: SUPER_ADMIN	2026-11-30 16:26:34.672398
12	0dd92077-18b4-475f-8fe4-80304ee0c8c2	sandeep@fortunaglobalsupplychain.com	LOGIN_SUCCESS	t	::1	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36	Successful login - Role: SUPER_ADMIN	2026-11-30 16:29:23.57916
13	0dd92077-18b4-475f-8fe4-80304ee0c8c2	sandeep@fortunaglobalsupplychain.com	LOGIN_SUCCESS	t	::1	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36	Successful login - Role: SUPER_ADMIN	2026-11-30 17:27:27.133477
14	0dd92077-18b4-475f-8fe4-80304ee0c8c2	sandeep@fortunaglobalsupplychain.com	LOGIN_FAILED	f	\N	\N	Invalid password - attempt 1 of 5	2026-11-30 21:56:42.891089
15	0dd92077-18b4-475f-8fe4-80304ee0c8c2	sandeep@fortunaglobalsupplychain.com	LOGIN_SUCCESS	t	::1	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36	Successful login - Role: SUPER_ADMIN	2026-11-30 21:56:48.477135
16	0dd92077-18b4-475f-8fe4-80304ee0c8c2	sandeep@fortunaglobalsupplychain.com	LOGIN_SUCCESS	t	::1	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36	Successful login - Role: SUPER_ADMIN	2026-11-30 22:13:34.191676
17	0dd92077-18b4-475f-8fe4-80304ee0c8c2	sandeep@fortunaglobalsupplychain.com	LOGIN_SUCCESS	t	::1	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36	Successful login - Role: SUPER_ADMIN	2026-12-01 12:02:07.673215
18	0dd92077-18b4-475f-8fe4-80304ee0c8c2	sandeep@fortunaglobalsupplychain.com	LOGIN_SUCCESS	t	::1	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36	Successful login - Role: SUPER_ADMIN	2026-12-01 12:09:51.895416
19	\N	sandeepkondapalli457@gmail.com	LOGIN_FAILED	f	\N	\N	Invalid credentials	2026-12-01 12:13:07.686183
20	\N	sandeepkondapalli457@gmail.com	LOGIN_FAILED	f	\N	\N	Invalid credentials	2026-12-01 12:13:10.023581
21	\N	sandeep.fortunaglobalsupplychain@gmail.com	LOGIN_FAILED	f	\N	\N	Invalid credentials	2026-12-01 12:13:29.544471
22	0dd92077-18b4-475f-8fe4-80304ee0c8c2	sandeep@fortunaglobalsupplychain.com	LOGIN_SUCCESS	t	::1	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36	Successful login - Role: SUPER_ADMIN	2026-12-01 12:14:18.430112
23	0dd92077-18b4-475f-8fe4-80304ee0c8c2	sandeep@fortunaglobalsupplychain.com	LOGIN_SUCCESS	t	::1	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36	Successful login - Role: SUPER_ADMIN	2026-12-01 12:16:04.428608
24	0dd92077-18b4-475f-8fe4-80304ee0c8c2	sandeep@fortunaglobalsupplychain.com	LOGIN_SUCCESS	t	::1	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36	Successful login - Role: SUPER_ADMIN	2026-12-01 22:28:17.496109
25	0dd92077-18b4-475f-8fe4-80304ee0c8c2	sandeep@fortunaglobalsupplychain.com	LOGIN_SUCCESS	t	::1	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36	Successful login - Role: SUPER_ADMIN	2026-12-01 23:09:05.701994
26	0dd92077-18b4-475f-8fe4-80304ee0c8c2	sandeep@fortunaglobalsupplychain.com	LOGIN_SUCCESS	t	::1	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36	Successful login - Role: SUPER_ADMIN	2026-12-01 23:23:09.420801
27	0dd92077-18b4-475f-8fe4-80304ee0c8c2	sandeep@fortunaglobalsupplychain.com	LOGIN_SUCCESS	t	::1	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36	Successful login - Role: SUPER_ADMIN	2026-12-02 09:14:09.381051
28	0dd92077-18b4-475f-8fe4-80304ee0c8c2	sandeep@fortunaglobalsupplychain.com	LOGIN_SUCCESS	t	::1	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36	Successful login - Role: SUPER_ADMIN	2026-12-02 12:46:48.133399
29	0dd92077-18b4-475f-8fe4-80304ee0c8c2	sandeep@fortunaglobalsupplychain.com	LOGIN_SUCCESS	t	::1	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36	Successful login - Role: SUPER_ADMIN	2026-12-02 16:24:47.122922
30	0dd92077-18b4-475f-8fe4-80304ee0c8c2	sandeep@fortunaglobalsupplychain.com	LOGIN_SUCCESS	t	::1	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36	Successful login - Role: SUPER_ADMIN	2026-12-02 16:30:18.04668
31	0dd92077-18b4-475f-8fe4-80304ee0c8c2	sandeep@fortunaglobalsupplychain.com	LOGIN_SUCCESS	t	::1	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36	Successful login - Role: SUPER_ADMIN	2026-12-02 16:35:38.07035
32	0dd92077-18b4-475f-8fe4-80304ee0c8c2	sandeep@fortunaglobalsupplychain.com	LOGIN_SUCCESS	t	::1	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36	Successful login - Role: SUPER_ADMIN	2026-12-02 23:18:20.417763
33	0dd92077-18b4-475f-8fe4-80304ee0c8c2	sandeep@fortunaglobalsupplychain.com	LOGIN_SUCCESS	t	::1	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36	Successful login - Role: SUPER_ADMIN	2026-12-03 17:31:58.58235
\.


--
-- Data for Name: connecthub_roles; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.connecthub_roles (role_id, role_name, description, is_active, created_at, updated_at) FROM stdin;
1	SUPER_ADMIN	Full system access	t	2026-11-28 11:58:23.262577	2026-11-28 11:58:23.262577
2	ADMIN	Administrative access	t	2026-11-28 11:58:23.262577	2026-11-28 11:58:23.262577
3	MANAGER	Management access	t	2026-11-28 11:58:23.262577	2026-11-28 11:58:23.262577
4	USER	Standard user access	t	2026-11-28 11:58:23.262577	2026-11-28 11:58:23.262577
\.


--
-- Data for Name: connecthub_sessions; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.connecthub_sessions (session_id, user_id, token_hash, expires_at, created_at, ip_address, user_agent) FROM stdin;
9890e9d1-cd79-4d54-9c60-66fa0ca998e6	0dd92077-18b4-475f-8fe4-80304ee0c8c2	56ae770366d3113e59a96bc0fbf7e84f0c92503c49b336b2369f3ef3efa99f42	2026-12-01 03:11:52.544	2026-11-30 15:11:52.549046	::1	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36
64b95242-a026-4be7-b445-8d5e73b39077	0dd92077-18b4-475f-8fe4-80304ee0c8c2	2af33d7b67bebb41d3e4e3aef7745a7d9be17bcbefbba4b06a5602b5d15625fe	2026-12-01 03:15:44.435	2026-11-30 15:15:44.43927	::1	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36
ccb3922c-d9df-485e-b6e3-bd6a2c3f6cfb	0dd92077-18b4-475f-8fe4-80304ee0c8c2	eed76d646553ab9007fef99770cd0ee3d49e3a2abd201c59d165b70d52035327	2026-12-01 03:16:00.241	2026-11-30 15:16:00.244565	::1	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36
c358f229-eef7-4cf4-8b50-7f9183e9abfd	0dd92077-18b4-475f-8fe4-80304ee0c8c2	33647492a2f280d76ad02f0184477384aba7df6d1fc9e01571123aa35d2b4f0e	2026-12-01 03:16:57.064	2026-11-30 15:16:57.066139	::1	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36
1bd8ff92-8408-4cc9-8155-2a44c7aabacd	0dd92077-18b4-475f-8fe4-80304ee0c8c2	bfb34aa6a4f64de7daca7ee08759253ad136e1e45e1d1a055afc99962f4e63f7	2026-12-01 04:13:21.577	2026-11-30 16:13:21.578827	::1	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36
8aeb925b-b0e0-458c-9f20-1829fa7744c6	0dd92077-18b4-475f-8fe4-80304ee0c8c2	9c60e165c74da403eecd40593ca30329701c6fd449ed8d8dc28fc55ec60c5cd2	2026-12-01 04:16:54.582	2026-11-30 16:16:54.582601	::1	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36
6f39aa81-5380-4a17-84c8-68af8f3389e8	0dd92077-18b4-475f-8fe4-80304ee0c8c2	c71f6e5214d01602f4a99521b5ac49ef302ad461861e8b0b76b5c10663a0022a	2026-12-01 04:26:34.662	2026-11-30 16:26:34.669799	::1	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36
4e28caa7-d477-45ef-9045-28a0697fe26d	0dd92077-18b4-475f-8fe4-80304ee0c8c2	7f72129dac1a6494b53120ae3d9675916cb09ed016935364ee5b938feb85ece3	2026-12-01 10:13:34.183	2026-11-30 22:13:34.185027	::1	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36
a923ce23-14a3-44d8-b723-17f4a3c35af0	0dd92077-18b4-475f-8fe4-80304ee0c8c2	8b692de4d4a8afb801cd66e1fe0e3632430c06d1fb23865480d634363c980e3c	2026-12-02 11:23:09.409	2026-12-01 23:23:09.414618	::1	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36
\.


--
-- Data for Name: connecthub_users; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.connecthub_users (user_id, username, email, password_hash, full_name, role_id, is_active, is_locked, failed_login_attempts, last_login, password_changed_at, created_at, updated_at) FROM stdin;
0dd92077-18b4-475f-8fe4-80304ee0c8c2	admin	sandeep@fortunaglobalsupplychain.com	$2b$12$Ki14vnfOgMmO1EO2nVBOJOuKzKaWn1FpHG8e8FtYvVwIhpACAZkwG	Fortuna Super Administrator	1	t	f	0	2026-12-03 17:31:58.569422	2026-11-28 11:59:11.643727	2026-11-28 11:59:11.643727	2026-12-03 17:31:58.569422
\.


--
-- Name: connecthub_login_audit_audit_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.connecthub_login_audit_audit_id_seq', 33, true);


--
-- Name: connecthub_roles_role_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.connecthub_roles_role_id_seq', 4, true);


--
-- Name: connecthub_login_audit connecthub_login_audit_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.connecthub_login_audit
    ADD CONSTRAINT connecthub_login_audit_pkey PRIMARY KEY (audit_id);


--
-- Name: connecthub_roles connecthub_roles_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.connecthub_roles
    ADD CONSTRAINT connecthub_roles_pkey PRIMARY KEY (role_id);


--
-- Name: connecthub_roles connecthub_roles_role_name_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.connecthub_roles
    ADD CONSTRAINT connecthub_roles_role_name_key UNIQUE (role_name);


--
-- Name: connecthub_sessions connecthub_sessions_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.connecthub_sessions
    ADD CONSTRAINT connecthub_sessions_pkey PRIMARY KEY (session_id);


--
-- Name: connecthub_sessions connecthub_sessions_token_hash_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.connecthub_sessions
    ADD CONSTRAINT connecthub_sessions_token_hash_key UNIQUE (token_hash);


--
-- Name: connecthub_users connecthub_users_email_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.connecthub_users
    ADD CONSTRAINT connecthub_users_email_key UNIQUE (email);


--
-- Name: connecthub_users connecthub_users_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.connecthub_users
    ADD CONSTRAINT connecthub_users_pkey PRIMARY KEY (user_id);


--
-- Name: connecthub_users connecthub_users_username_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.connecthub_users
    ADD CONSTRAINT connecthub_users_username_key UNIQUE (username);


--
-- Name: idx_connecthub_audit_created; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_connecthub_audit_created ON public.connecthub_login_audit USING btree (created_at DESC);


--
-- Name: idx_connecthub_audit_user_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_connecthub_audit_user_id ON public.connecthub_login_audit USING btree (user_id);


--
-- Name: idx_connecthub_audit_username; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_connecthub_audit_username ON public.connecthub_login_audit USING btree (username);


--
-- Name: idx_connecthub_sessions_expires; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_connecthub_sessions_expires ON public.connecthub_sessions USING btree (expires_at);


--
-- Name: idx_connecthub_sessions_user_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_connecthub_sessions_user_id ON public.connecthub_sessions USING btree (user_id);


--
-- Name: idx_connecthub_users_active; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_connecthub_users_active ON public.connecthub_users USING btree (is_active);


--
-- Name: idx_connecthub_users_role_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_connecthub_users_role_id ON public.connecthub_users USING btree (role_id);


--
-- Name: connecthub_login_audit connecthub_login_audit_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.connecthub_login_audit
    ADD CONSTRAINT connecthub_login_audit_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.connecthub_users(user_id) ON DELETE SET NULL;


--
-- Name: connecthub_sessions connecthub_sessions_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.connecthub_sessions
    ADD CONSTRAINT connecthub_sessions_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.connecthub_users(user_id) ON DELETE CASCADE;


--
-- Name: connecthub_users connecthub_users_role_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.connecthub_users
    ADD CONSTRAINT connecthub_users_role_id_fkey FOREIGN KEY (role_id) REFERENCES public.connecthub_roles(role_id);


--
-- PostgreSQL database dump complete
--

\unrestrict rmjR52KgdZ7FwfYOPVcr3jVBMi2Z4pNNewTKwgX9UOjMvmSbGMCGnRoORdNBzgD

