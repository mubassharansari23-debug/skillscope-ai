-- ============================================================================
-- SkillScope AI - Production-Ready PostgreSQL Database Schema
-- Designed by: Senior Database Engineer
-- Target: PostgreSQL 15+
-- Description: Core relational schema designed for scalability, complete with
--              ACID guarantees, foreign key cascades, JSONB optimizations, 
--              partial indexes, and audit log tracking.
-- ============================================================================

-- Enable extensions for advanced query modeling and UUIDs
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pg_trgm"; -- Trigram extension for fuzzy search

-- Create custom schema for modularity (Optional, defaults to public)
CREATE SCHEMA IF NOT EXISTS core_app;
SET search_path TO core_app, public;

-- ============================================================================
-- ENUMS DEFINITIONS (Restricting state values at the engine level)
-- ============================================================================
CREATE TYPE user_role AS ENUM ('candidate', 'employer', 'admin');
CREATE TYPE proficiency_tier AS ENUM ('Beginner', 'Intermediate', 'Expert', 'Master');
CREATE TYPE job_workplace_type AS ENUM ('On-site', 'Remote', 'Hybrid');
CREATE TYPE job_employment_type AS ENUM ('Full-time', 'Part-time', 'Contract', 'Internship');
CREATE TYPE interview_status AS ENUM ('Scheduled', 'In_Progress', 'Completed', 'Cancelled');
CREATE TYPE subscription_status AS ENUM ('active', 'past_due', 'canceled', 'trialing');
CREATE TYPE payment_status AS ENUM ('succeeded', 'failed', 'pending');
CREATE TYPE course_progress_status AS ENUM ('Enrolled', 'In_Progress', 'Completed');

-- ============================================================================
-- 1. USERS TABLE
-- ============================================================================
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    role user_role NOT NULL DEFAULT 'candidate',
    is_active BOOLEAN DEFAULT TRUE NOT NULL,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP NOT NULL
);

-- Index for authentication email lookup
CREATE UNIQUE INDEX idx_users_email_lower ON users (LOWER(email));

-- ============================================================================
-- 2. PROFILES TABLE
-- ============================================================================
CREATE TABLE profiles (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    first_name VARCHAR(100) NOT NULL,
    last_name VARCHAR(100) NOT NULL,
    bio TEXT,
    avatar_url TEXT,
    phone VARCHAR(20),
    location VARCHAR(150),
    github_url VARCHAR(255),
    linkedin_url VARCHAR(255),
    portfolio_url VARCHAR(255),
    metadata JSONB, -- Schema-less space for customized profile preferences
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP NOT NULL,
    CONSTRAINT uq_profiles_user UNIQUE (user_id)
);

-- Index to optimize relational joins between users and profiles
CREATE INDEX idx_profiles_user_id ON profiles (user_id);
-- Trigram index for fuzzy profile searching (Candidate Search feature)
CREATE INDEX idx_profiles_search_name ON profiles USING gin ((first_name || ' ' || last_name) gin_trgm_ops);

-- ============================================================================
-- 3. SKILLS TABLE
-- ============================================================================
CREATE TABLE skills (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR(100) UNIQUE NOT NULL,
    category VARCHAR(100) NOT NULL, -- e.g. 'Frontend', 'Backend', 'DevOps', 'Data Science', 'AI/ML'
    description TEXT,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP NOT NULL
);

-- Index for searching skills by name and category
CREATE INDEX idx_skills_name ON skills (name);
CREATE INDEX idx_skills_category ON skills (category);

-- ============================================================================
-- PROFILE_SKILLS (M:N JOIN TABLE BETWEEN PROFILES AND SKILLS)
-- ============================================================================
CREATE TABLE profile_skills (
    profile_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    skill_id UUID NOT NULL REFERENCES skills(id) ON DELETE CASCADE,
    proficiency proficiency_tier NOT NULL DEFAULT 'Intermediate',
    years_experience INT CHECK (years_experience >= 0),
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP NOT NULL,
    PRIMARY KEY (profile_id, skill_id)
);

-- Indexes to optimize skill intersection queries (Finding candidates with skills)
CREATE INDEX idx_profile_skills_skill_id ON profile_skills (skill_id);
CREATE INDEX idx_profile_skills_profile_id ON profile_skills (profile_id);

-- ============================================================================
-- 4. COMPANIES TABLE
-- ============================================================================
CREATE TABLE companies (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR(255) NOT NULL,
    logo_url TEXT,
    website_url VARCHAR(255),
    industry VARCHAR(100),
    size_range VARCHAR(50), -- e.g., '1-10', '11-50', '501-1000'
    headquarters VARCHAR(150),
    description TEXT,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP NOT NULL
);

-- Index for looking up companies
CREATE INDEX idx_companies_name ON companies (name);

-- ============================================================================
-- 5. JOBS TABLE
-- ============================================================================
CREATE TABLE jobs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    company_id UUID NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
    title VARCHAR(255) NOT NULL,
    description TEXT NOT NULL,
    location VARCHAR(150),
    employment_type job_employment_type NOT NULL DEFAULT 'Full-time',
    workplace_type job_workplace_type NOT NULL DEFAULT 'On-site',
    salary_min NUMERIC(12, 2) CHECK (salary_min >= 0),
    salary_max NUMERIC(12, 2) CHECK (salary_max >= salary_min),
    is_active BOOLEAN DEFAULT TRUE NOT NULL,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP NOT NULL
);

-- Indexes for searching and filtering jobs
CREATE INDEX idx_jobs_company_id ON jobs (company_id);
CREATE INDEX idx_jobs_active_title ON jobs (title) WHERE is_active = TRUE;
CREATE INDEX idx_jobs_location_salary ON jobs (location, salary_max) WHERE is_active = TRUE;

-- ============================================================================
-- JOB_SKILLS (M:N JOIN TABLE BETWEEN JOBS AND SKILLS)
-- ============================================================================
CREATE TABLE job_skills (
    job_id UUID NOT NULL REFERENCES jobs(id) ON DELETE CASCADE,
    skill_id UUID NOT NULL REFERENCES skills(id) ON DELETE CASCADE,
    is_required BOOLEAN DEFAULT TRUE NOT NULL,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP NOT NULL,
    PRIMARY KEY (job_id, skill_id)
);

-- Index for searching jobs by a specific skill
CREATE INDEX idx_job_skills_skill_id ON job_skills (skill_id);

-- ============================================================================
-- 6. RESUMES TABLE
-- ============================================================================
CREATE TABLE resumes (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    profile_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    filename VARCHAR(255) NOT NULL,
    file_url TEXT NOT NULL,
    raw_text TEXT NOT NULL,
    parsed_metadata JSONB, -- Stores extracted work experience milestones, education blocks, etc.
    is_primary BOOLEAN DEFAULT FALSE NOT NULL,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP NOT NULL
);

-- Index to query all resumes of a profile
CREATE INDEX idx_resumes_profile_id ON resumes (profile_id);
-- Ensure only one resume can be primary at any time for a single profile
CREATE UNIQUE INDEX idx_resumes_primary_one ON resumes (profile_id) WHERE is_primary = TRUE;
-- GIN Index for fast nested JSON search on parsed resume attributes
CREATE INDEX idx_resumes_metadata_gin ON resumes USING gin (parsed_metadata);

-- ============================================================================
-- 7. PROJECTS TABLE
-- ============================================================================
CREATE TABLE projects (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    profile_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    title VARCHAR(150) NOT NULL,
    description TEXT,
    role VARCHAR(100),
    url VARCHAR(255),
    github_url VARCHAR(255),
    start_date DATE,
    end_date DATE,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP NOT NULL,
    CONSTRAINT chk_dates CHECK (end_date IS NULL OR end_date >= start_date)
);

-- Index to optimize querying a user's portfolio projects
CREATE INDEX idx_projects_profile_id ON projects (profile_id);

-- ============================================================================
-- PROJECT_SKILLS (M:N JOIN TABLE BETWEEN PROJECTS AND SKILLS)
-- ============================================================================
CREATE TABLE project_skills (
    project_id UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
    skill_id UUID NOT NULL REFERENCES skills(id) ON DELETE CASCADE,
    PRIMARY KEY (project_id, skill_id)
);

-- Index for fast mapping
CREATE INDEX idx_project_skills_skill ON project_skills (skill_id);

-- ============================================================================
-- 8. ROADMAPS TABLE
-- ============================================================================
CREATE TABLE roadmaps (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    title VARCHAR(255) NOT NULL,
    target_role VARCHAR(150) NOT NULL,
    description TEXT,
    steps JSONB NOT NULL, -- Nested sequence of nodes: [{"step": 1, "topic": "Docker", "duration": "2 weeks", "completed": false}]
    is_completed BOOLEAN DEFAULT FALSE NOT NULL,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP NOT NULL
);

-- Index to optimize user dashboard queries
CREATE INDEX idx_roadmaps_user_id ON roadmaps (user_id);
-- GIN index for roadmap steps traversal
CREATE INDEX idx_roadmaps_steps_gin ON roadmaps USING gin (steps);

-- ============================================================================
-- 9. INTERVIEWS TABLE
-- ============================================================================
CREATE TABLE interviews (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    job_id UUID REFERENCES jobs(id) ON DELETE SET NULL, -- Retain history if job is archived
    title VARCHAR(255) NOT NULL,
    scheduled_at TIMESTAMPTZ,
    status interview_status NOT NULL DEFAULT 'Scheduled',
    feedback TEXT,
    score INT CHECK (score >= 0 AND score <= 100),
    questions_answers JSONB, -- Stores full conversational context for AI grading
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP NOT NULL
);

-- Indexes for performance
CREATE INDEX idx_interviews_user_id ON interviews (user_id);
CREATE INDEX idx_interviews_status ON interviews (status);

-- ============================================================================
-- 10. COURSES TABLE
-- ============================================================================
CREATE TABLE courses (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    title VARCHAR(255) NOT NULL,
    provider VARCHAR(150) NOT NULL, -- e.g., 'Coursera', 'Udemy', 'Pluralsight'
    url TEXT NOT NULL,
    description TEXT,
    duration_hours INT CHECK (duration_hours > 0),
    rating NUMERIC(3,2) CHECK (rating >= 0.00 AND rating <= 5.00),
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP NOT NULL
);

-- Index to look up courses by provider
CREATE INDEX idx_courses_provider ON courses (provider);

-- ============================================================================
-- COURSE_SKILLS (M:N JOIN TABLE BETWEEN COURSES AND SKILLS FOR RECS)
-- ============================================================================
CREATE TABLE course_skills (
    course_id UUID NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
    skill_id UUID NOT NULL REFERENCES skills(id) ON DELETE CASCADE,
    PRIMARY KEY (course_id, skill_id)
);

-- ============================================================================
-- USER_COURSES (M:N JOIN TABLE TRACKING PROGRESS / ENROLLMENT)
-- ============================================================================
CREATE TABLE user_courses (
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    course_id UUID NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
    status course_progress_status NOT NULL DEFAULT 'Enrolled',
    enrolled_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP NOT NULL,
    completed_at TIMESTAMPTZ,
    PRIMARY KEY (user_id, course_id)
);

-- Index for checking active study logs
CREATE INDEX idx_user_courses_user ON user_courses (user_id);

-- ============================================================================
-- 11. NOTIFICATIONS TABLE
-- ============================================================================
CREATE TABLE notifications (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    title VARCHAR(255) NOT NULL,
    message TEXT NOT NULL,
    type VARCHAR(50) NOT NULL DEFAULT 'info', -- 'info', 'alert', 'success'
    is_read BOOLEAN DEFAULT FALSE NOT NULL,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP NOT NULL
);

-- Index for high-speed lookup of unread notifications
CREATE INDEX idx_notifications_unread ON notifications (user_id) WHERE is_read = FALSE;

-- ============================================================================
-- 12. SUBSCRIPTIONS TABLE
-- ============================================================================
CREATE TABLE subscriptions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    plan_name VARCHAR(100) NOT NULL, -- e.g. 'free', 'pro', 'enterprise'
    status subscription_status NOT NULL DEFAULT 'trialing',
    current_period_start TIMESTAMPTZ NOT NULL,
    current_period_end TIMESTAMPTZ NOT NULL,
    cancel_at_period_end BOOLEAN DEFAULT FALSE NOT NULL,
    stripe_subscription_id VARCHAR(255) UNIQUE,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP NOT NULL
);

-- Index for searching users subscription status
CREATE INDEX idx_subscriptions_user_id ON subscriptions (user_id);

-- ============================================================================
-- 13. PAYMENTS TABLE
-- ============================================================================
CREATE TABLE payments (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    subscription_id UUID REFERENCES subscriptions(id) ON DELETE SET NULL, -- Keep records if subscription record changes
    amount NUMERIC(10, 2) NOT NULL CHECK (amount >= 0),
    currency VARCHAR(3) DEFAULT 'USD' NOT NULL,
    status payment_status NOT NULL DEFAULT 'pending',
    stripe_charge_id VARCHAR(255) UNIQUE,
    invoice_pdf TEXT,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP NOT NULL
);

-- Index for financial queries
CREATE INDEX idx_payments_user_id ON payments (user_id);

-- ============================================================================
-- 14. REPORTS (SAVED ANALYSIS REPORTS AND INSIGHTS)
-- ============================================================================
CREATE TABLE reports (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    title VARCHAR(255) NOT NULL,
    type VARCHAR(100) NOT NULL, -- e.g. 'SkillGapAnalysis', 'MarketTrends', 'ResumeOptimization'
    report_data JSONB NOT NULL, -- Deep nested results with scores, recommendations
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP NOT NULL
);

-- Index to optimize querying historical user reports
CREATE INDEX idx_reports_user_id ON reports (user_id);
-- GIN index to search inside reports (e.g., reports highlighting 'Docker')
CREATE INDEX idx_reports_data_gin ON reports USING gin (report_data);

-- ============================================================================
-- 15. ACTIVITY LOGS (AUDIT TIMELINE TRACKING)
-- ============================================================================
-- Use a sequential BIGINT SERIAL id for lightning-fast timeline logs,
-- keeping indexes slim and writes extremely fast.
CREATE TABLE activity_logs (
    id BIGSERIAL PRIMARY KEY,
    user_id UUID REFERENCES users(id) ON DELETE SET NULL, -- Keep logs if user archives account
    action VARCHAR(255) NOT NULL, -- e.g., 'auth.login', 'resume.uploaded', 'subscription.renewed'
    ip_address VARCHAR(45), -- Supports IPv4 and IPv6 string lengths
    user_agent TEXT,
    payload JSONB, -- Contextual payload, e.g. {"resume_id": "uuid"}
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP NOT NULL
);

-- Index for timeline chronological query loads
CREATE INDEX idx_activity_logs_timeline ON activity_logs (user_id, created_at DESC);

-- ============================================================================
-- DYNAMIC UPDATED_AT AUTO-TRIGGERS
-- ============================================================================
-- General procedure to auto-update the updated_at timestamp across core tables
CREATE OR REPLACE FUNCTION update_timestamp_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Apply updated_at trigger across all stateful entities
CREATE TRIGGER trigger_users_update BEFORE UPDATE ON users FOR EACH ROW EXECUTE FUNCTION update_timestamp_column();
CREATE TRIGGER trigger_profiles_update BEFORE UPDATE ON profiles FOR EACH ROW EXECUTE FUNCTION update_timestamp_column();
CREATE TRIGGER trigger_companies_update BEFORE UPDATE ON companies FOR EACH ROW EXECUTE FUNCTION update_timestamp_column();
CREATE TRIGGER trigger_jobs_update BEFORE UPDATE ON jobs FOR EACH ROW EXECUTE FUNCTION update_timestamp_column();
CREATE TRIGGER trigger_resumes_update BEFORE UPDATE ON resumes FOR EACH ROW EXECUTE FUNCTION update_timestamp_column();
CREATE TRIGGER trigger_projects_update BEFORE UPDATE ON projects FOR EACH ROW EXECUTE FUNCTION update_timestamp_column();
CREATE TRIGGER trigger_roadmaps_update BEFORE UPDATE ON roadmaps FOR EACH ROW EXECUTE FUNCTION update_timestamp_column();
CREATE TRIGGER trigger_interviews_update BEFORE UPDATE ON interviews FOR EACH ROW EXECUTE FUNCTION update_timestamp_column();
CREATE TRIGGER trigger_courses_update BEFORE UPDATE ON courses FOR EACH ROW EXECUTE FUNCTION update_timestamp_column();
CREATE TRIGGER trigger_subscriptions_update BEFORE UPDATE ON subscriptions FOR EACH ROW EXECUTE FUNCTION update_timestamp_column();
