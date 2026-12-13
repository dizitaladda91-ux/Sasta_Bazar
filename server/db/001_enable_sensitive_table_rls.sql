-- Enable row level security for tables accessed only by the trusted server API.
-- No client-facing policies are intentionally created here.
ALTER TABLE storefront_content ENABLE ROW LEVEL SECURITY;
ALTER TABLE stripe_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE order_refunds ENABLE ROW LEVEL SECURITY;
