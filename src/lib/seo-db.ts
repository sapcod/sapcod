import mysql from 'mysql2/promise';

const globalForMysql = globalThis as unknown as {
  seoPool: mysql.Pool | undefined;
  seoSchemaReady: Promise<void> | undefined;
};

function getDatabaseUrl(): string {
  const envUrl = process.env.DATABASE_URL;
  if (envUrl && envUrl.startsWith('mysql://')) {
    return envUrl;
  }
  return 'mysql://root@127.0.0.1:3306/sapcod';
}

export function getSeoPool(): mysql.Pool {
  if (!globalForMysql.seoPool) {
    globalForMysql.seoPool = mysql.createPool({
      uri: getDatabaseUrl(),
      waitForConnections: true,
      connectionLimit: 10,
      queueLimit: 0,
      timezone: 'Z',
    });
  }
  return globalForMysql.seoPool;
}

const SCHEMA_STATEMENTS = [
  `CREATE TABLE IF NOT EXISTS seo_clients (
    id INT AUTO_INCREMENT PRIMARY KEY,
    organization_id VARCHAR(64) NOT NULL,
    business_name VARCHAR(255) NOT NULL,
    website_url VARCHAR(500) NOT NULL,
    industry VARCHAR(150) DEFAULT NULL,
    target_location VARCHAR(255) DEFAULT NULL,
    target_audience TEXT DEFAULT NULL,
    competitors_json JSON DEFAULT NULL,
    tone_of_voice VARCHAR(100) DEFAULT 'professional',
    never_claim_rules TEXT DEFAULT NULL,
    status ENUM('active','paused','archived') DEFAULT 'active',
    plan_tier ENUM('starter','growth','authority') DEFAULT 'starter',
    billing_cycle ENUM('1_month','3_months','6_months','12_months') DEFAULT '1_month',
    base_monthly_price_inr DECIMAL(10,2) NOT NULL DEFAULT 11999.00,
    applied_discount_pct DECIMAL(5,2) NOT NULL DEFAULT 0.00,
    setup_fee_inr DECIMAL(10,2) NOT NULL DEFAULT 4999.00,
    publishing_addon TINYINT(1) DEFAULT 0,
    publishing_addon_price_inr DECIMAL(10,2) DEFAULT 0.00,
    monthly_article_quota INT NOT NULL DEFAULT 4,
    monthly_check_quota INT NOT NULL DEFAULT 10,
    assigned_staff_id VARCHAR(64) DEFAULT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_org (organization_id),
    INDEX idx_staff (assigned_staff_id),
    INDEX idx_status (status)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

  `CREATE TABLE IF NOT EXISTS seo_pricing_plans (
    id INT AUTO_INCREMENT PRIMARY KEY,
    slug VARCHAR(64) NOT NULL UNIQUE,
    name VARCHAR(100) NOT NULL,
    base_monthly_inr DECIMAL(10,2) NOT NULL,
    base_monthly_usd DECIMAL(10,2) NOT NULL,
    setup_fee_inr DECIMAL(10,2) NOT NULL,
    setup_fee_usd DECIMAL(10,2) NOT NULL,
    publishing_bundle_inr DECIMAL(10,2) NOT NULL DEFAULT 0.00,
    articles_per_month INT NOT NULL,
    tracking_questions INT NOT NULL,
    checks_per_month INT NOT NULL DEFAULT 1,
    discount_3m_pct DECIMAL(5,2) NOT NULL DEFAULT 10.00,
    discount_6m_pct DECIMAL(5,2) NOT NULL DEFAULT 20.00,
    discount_12m_pct DECIMAL(5,2) NOT NULL DEFAULT 40.00,
    renewal_note VARCHAR(255) DEFAULT 'Introductory term discount applies to first billing term. Standard monthly rate applies on renewal.',
    is_active TINYINT(1) DEFAULT 1,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

  `CREATE TABLE IF NOT EXISTS seo_knowledge_bases (
    id INT AUTO_INCREMENT PRIMARY KEY,
    client_id INT NOT NULL,
    raw_summary_md LONGTEXT NOT NULL,
    products_services_json JSON DEFAULT NULL,
    pricing_info TEXT DEFAULT NULL,
    locations TEXT DEFAULT NULL,
    usps_json JSON DEFAULT NULL,
    faqs_json JSON DEFAULT NULL,
    never_claim_list TEXT DEFAULT NULL,
    approved_by_client TINYINT(1) DEFAULT 0,
    last_scraped_at TIMESTAMP NULL DEFAULT NULL,
    version INT NOT NULL DEFAULT 1,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_kb_client (client_id),
    CONSTRAINT fk_kb_client FOREIGN KEY (client_id) REFERENCES seo_clients(id) ON DELETE CASCADE
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

  `CREATE TABLE IF NOT EXISTS seo_tracking_questions (
    id INT AUTO_INCREMENT PRIMARY KEY,
    client_id INT NOT NULL,
    question_text VARCHAR(500) NOT NULL,
    intent_type ENUM('informational','commercial','transactional','local') DEFAULT 'commercial',
    is_active TINYINT(1) DEFAULT 1,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_tq_client (client_id),
    CONSTRAINT fk_tq_client FOREIGN KEY (client_id) REFERENCES seo_clients(id) ON DELETE CASCADE
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

  `CREATE TABLE IF NOT EXISTS seo_topic_ideas (
    id INT AUTO_INCREMENT PRIMARY KEY,
    client_id INT NOT NULL,
    topic_title VARCHAR(300) NOT NULL,
    main_keyword VARCHAR(200) NOT NULL,
    source_type ENUM('autocomplete','web_research','manual') DEFAULT 'autocomplete',
    source_url VARCHAR(500) DEFAULT NULL,
    buyer_intent_score TINYINT DEFAULT 5,
    business_fit_score TINYINT DEFAULT 5,
    status ENUM('suggested','approved','assigned','written','rejected') DEFAULT 'suggested',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_ti_client (client_id),
    INDEX idx_ti_status (status),
    CONSTRAINT fk_ti_client FOREIGN KEY (client_id) REFERENCES seo_clients(id) ON DELETE CASCADE
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

  `CREATE TABLE IF NOT EXISTS seo_articles (
    id INT AUTO_INCREMENT PRIMARY KEY,
    client_id INT NOT NULL,
    topic_id INT DEFAULT NULL,
    title VARCHAR(300) NOT NULL,
    seo_title VARCHAR(70) DEFAULT NULL,
    meta_description VARCHAR(170) DEFAULT NULL,
    url_slug VARCHAR(255) DEFAULT NULL,
    content_html LONGTEXT DEFAULT NULL,
    content_txt LONGTEXT DEFAULT NULL,
    docx_path VARCHAR(500) DEFAULT NULL,
    txt_path VARCHAR(500) DEFAULT NULL,
    sources_json JSON DEFAULT NULL,
    status ENUM('draft','in_review','changes_requested','approved','published') DEFAULT 'draft',
    revision_count TINYINT NOT NULL DEFAULT 0,
    max_revisions TINYINT NOT NULL DEFAULT 1,
    published_url VARCHAR(500) DEFAULT NULL,
    published_at TIMESTAMP NULL DEFAULT NULL,
    created_by_staff_id VARCHAR(64) DEFAULT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_art_client (client_id),
    INDEX idx_art_status (status),
    CONSTRAINT fk_art_client FOREIGN KEY (client_id) REFERENCES seo_clients(id) ON DELETE CASCADE
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

  `CREATE TABLE IF NOT EXISTS seo_visibility_checks (
    id INT AUTO_INCREMENT PRIMARY KEY,
    client_id INT NOT NULL,
    tracking_question_id INT NOT NULL,
    check_date DATE NOT NULL,
    engine_used VARCHAR(64) DEFAULT 'gemini_grounded',
    client_mentioned TINYINT(1) DEFAULT 0,
    client_cited TINYINT(1) DEFAULT 0,
    client_position INT DEFAULT NULL,
    cited_article_url VARCHAR(500) DEFAULT NULL,
    competitors_mentioned_json JSON DEFAULT NULL,
    cited_domains_json JSON DEFAULT NULL,
    search_presence_note TEXT DEFAULT NULL,
    estimated_api_cost DECIMAL(8,4) DEFAULT 0.0000,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_vc_client_date (client_id, check_date),
    CONSTRAINT fk_vc_client FOREIGN KEY (client_id) REFERENCES seo_clients(id) ON DELETE CASCADE,
    CONSTRAINT fk_vc_tq FOREIGN KEY (tracking_question_id) REFERENCES seo_tracking_questions(id) ON DELETE CASCADE
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

  `CREATE TABLE IF NOT EXISTS seo_reports (
    id INT AUTO_INCREMENT PRIMARY KEY,
    client_id INT NOT NULL,
    period_label VARCHAR(64) NOT NULL,
    start_date DATE NOT NULL,
    end_date DATE NOT NULL,
    summary_text TEXT DEFAULT NULL,
    metrics_json JSON DEFAULT NULL,
    docx_path VARCHAR(500) DEFAULT NULL,
    pdf_path VARCHAR(500) DEFAULT NULL,
    share_token VARCHAR(128) DEFAULT NULL UNIQUE,
    share_expires_at TIMESTAMP NULL DEFAULT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_rep_client (client_id),
    CONSTRAINT fk_rep_client FOREIGN KEY (client_id) REFERENCES seo_clients(id) ON DELETE CASCADE
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

  `CREATE TABLE IF NOT EXISTS seo_jobs (
    id INT AUTO_INCREMENT PRIMARY KEY,
    client_id INT NOT NULL,
    job_type ENUM('scrape_kb','find_topics','write_article','visibility_check','generate_report') NOT NULL,
    status ENUM('queued','running','completed','failed') DEFAULT 'queued',
    progress_message VARCHAR(255) DEFAULT NULL,
    error_message TEXT DEFAULT NULL,
    started_at TIMESTAMP NULL DEFAULT NULL,
    completed_at TIMESTAMP NULL DEFAULT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_job_client_status (client_id, status),
    CONSTRAINT fk_job_client FOREIGN KEY (client_id) REFERENCES seo_clients(id) ON DELETE CASCADE
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
];

export async function ensureSeoSchema(): Promise<void> {
  if (!globalForMysql.seoSchemaReady) {
    globalForMysql.seoSchemaReady = (async () => {
      const pool = getSeoPool();
      for (const stmt of SCHEMA_STATEMENTS) {
        await pool.query(stmt);
      }
      await pool.query(
        `INSERT IGNORE INTO seo_pricing_plans
          (slug, name, base_monthly_inr, base_monthly_usd, setup_fee_inr, setup_fee_usd, publishing_bundle_inr, articles_per_month, tracking_questions, checks_per_month, discount_3m_pct, discount_6m_pct, discount_12m_pct)
         VALUES
          ('starter', 'Starter', 11999.00, 149.00, 4999.00, 59.00, 2000.00, 4, 10, 1, 10.00, 20.00, 40.00),
          ('growth', 'Growth', 21999.00, 269.00, 7999.00, 99.00, 3500.00, 8, 20, 2, 10.00, 20.00, 40.00),
          ('authority', 'Authority', 34999.00, 429.00, 12999.00, 159.00, 5000.00, 12, 35, 4, 10.00, 20.00, 40.00)`
      );
    })();
  }
  return globalForMysql.seoSchemaReady;
}

export async function seoQuery<T = Record<string, unknown>>(
  sql: string,
  params: unknown[] = []
): Promise<T[]> {
  await ensureSeoSchema();
  const pool = getSeoPool();
  const [rows] = await pool.query(sql, params);
  return rows as T[];
}

export async function seoExecute(
  sql: string,
  params: unknown[] = []
): Promise<mysql.ResultSetHeader> {
  await ensureSeoSchema();
  const pool = getSeoPool();
  const [result] = await pool.execute(sql, params as never);
  return result as mysql.ResultSetHeader;
}
