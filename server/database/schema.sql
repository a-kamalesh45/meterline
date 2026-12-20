CREATE TABLE reports (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    workloads JSONB NOT NULL,
    results JSONB NOT NULL,
    current_monthly_cost NUMERIC NOT NULL,
    optimized_monthly_cost NUMERIC NOT NULL,
    annual_savings NUMERIC NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE leads (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    report_id UUID NOT NULL REFERENCES reports(id),
    email TEXT NOT NULL,
    company_name TEXT,
    role TEXT,
    spend_band TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(report_id, email)
);

CREATE TABLE llm_usage (
    usage_date DATE PRIMARY KEY,
    request_count INTEGER NOT NULL DEFAULT 0,
    input_tokens BIGINT NOT NULL DEFAULT 0,
    output_tokens BIGINT NOT NULL DEFAULT 0,
    spent_usd NUMERIC NOT NULL DEFAULT 0,
    reserved_usd NUMERIC NOT NULL DEFAULT 0,
    CHECK (spent_usd >= 0),
    CHECK (reserved_usd >= 0),
    CHECK (spent_usd + reserved_usd <= 5)
);

CREATE INDEX idx_leads_report_id
ON leads(report_id);

ALTER TABLE reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE leads ENABLE ROW LEVEL SECURITY;
ALTER TABLE llm_usage ENABLE ROW LEVEL SECURITY;