use serde::{Deserialize, Serialize};

/// On-Chain Exam Record stored inside a Block (PDPA-compliant: no raw PII or video).
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ExamRecord {
    pub record_id: String,
    pub course_code: String,
    pub course_name: String,
    pub faculty: String,
    /// SHA-256 hashed student ID (PDPA privacy protection)
    pub student_id_hash: String,
    /// AI Proctoring Integrity Score (0.0 - 100.0)
    pub ai_integrity_score: f64,
    /// Status determined by AI threshold: "VERIFIED_CLEAN" or "FLAGGED_REVIEW"
    pub integrity_status: String,
    /// SHA-256 hash of the raw evidence clip / AI proctoring log
    pub evidence_sha256: String,
    /// SHA-256 hash of the official exam score record
    pub score_sha256: String,
    /// Content Identifier (CID) pointing to AES-256 encrypted file on Off-Chain IPFS
    pub ipfs_cid: String,
    /// Trust Score delta awarded on-chain (+10 for clean pass, 0 for flagged)
    pub trust_score_awarded: i32,
    /// Digital Badge awarded if clean pass (e.g., "Verified Integrity Badge")
    pub badge_awarded: Option<String>,
}

/// Individual Validator Node vote during PoIA Consensus.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ConsensusVote {
    pub node_id: String,
    pub node_name: String,
    pub organization: String,
    pub effective_weight: f64,
    pub approved: bool,
    pub reason: String,
    pub v_credit_reward: i32,
}

/// Summary of PoIA Consensus round attached to every Block.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ConsensusSummary {
    pub mechanism: String,
    pub total_weight: f64,
    pub approved_weight: f64,
    pub approval_percentage: f64,
    pub required_threshold_pct: f64,
    pub approved_organizations: usize,
    pub required_organizations: usize,
    pub accepted: bool,
    pub votes: Vec<ConsensusVote>,
}

/// Core Blockchain Block matching all Assignment 1 mandatory fields.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Block {
    pub index: u64,
    pub timestamp: String,
    pub previous_hash: String,
    pub data: ExamRecord,
    pub consensus: ConsensusSummary,
    pub block_hash: String,
}

/// Off-Chain IPFS Encrypted Storage entry (large video/AI logs encrypted with AES-256-GCM).
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct OffChainIpfsObject {
    pub cid: String,
    pub ciphertext_hex: String,
    pub nonce_hex: String,
    pub file_size_kb: u32,
    pub encryption_algo: String,
    pub storage_provider: String,
    pub gateway_url: Option<String>,
    pub local_file_path: Option<String>,
    pub has_video_clip: bool,
    pub tampered_note: Option<String>,
}

/// Off-Chain University Database entry (stores PII, actual exam score, and AES-256 decryption key).
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct UniversityDbRecord {
    pub record_id: String,
    pub student_id: String,
    pub student_name: String,
    pub faculty: String,
    pub course_code: String,
    pub exam_score: f64,
    pub exam_timestamp: String,
    pub ipfs_cid: String,
    /// Restricted to Exam Investigation Committee only
    pub aes_256_key_hex: String,
    /// Summary of AI behavior alerts (stored encrypted on IPFS as well)
    pub ai_events_summary: String,
}

/// Validator Node participating in Proof of Integrity Authority (PoIA) Consensus.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ValidatorNode {
    pub id: String,
    pub name: String,
    pub organization: String,
    pub role: String,
    /// Current voting weight (strictly capped at 25.0% per organization to prevent 51% attack)
    pub reputation_weight: f64,
    /// Accumulated V-Credit token reward from honest validation & external recruiter verifications
    pub v_credits: i32,
    pub blocks_validated: u64,
    pub slashed_count: u32,
    pub status: String, // "ACTIVE" | "SLASHED_PROBATION"
}

/// Request payload to submit a new AI-proctored exam session.
#[derive(Debug, Clone, Deserialize)]
pub struct SubmitExamRequest {
    pub student_id: String,
    pub student_name: String,
    pub faculty: String,
    pub course_code: String,
    pub course_name: String,
    pub exam_score: f64,
    pub ai_integrity_score: f64,
    pub ai_events_summary: String,
    pub evidence_clip_log: String,
    /// Optional base64-encoded webcam evidence video recorded during exam
    pub video_base64: Option<String>,
    /// Optional video MIME type (e.g., "video/webm" or "video/mp4")
    pub video_mime: Option<String>,
}

/// Response from submitting an exam through PoIA Consensus.
#[derive(Debug, Clone, Serialize)]
pub struct SubmitExamResponse {
    pub accepted: bool,
    pub message: String,
    pub block: Option<Block>,
    pub consensus: ConsensusSummary,
    pub ipfs_cid: Option<String>,
    pub storage_provider: Option<String>,
    pub gateway_url: Option<String>,
}

/// Verification detail for a single block (both On-chain and Off-chain checks).
#[derive(Debug, Clone, Serialize)]
pub struct BlockVerificationDetail {
    pub index: u64,
    pub hash_valid: bool,
    pub previous_hash_valid: bool,
    pub offchain_score_valid: bool,
    pub offchain_evidence_valid: bool,
    pub expected_block_hash: String,
    pub stored_block_hash: String,
    pub issues: Vec<String>,
}

/// Full chain + off-chain verification report.
#[derive(Debug, Clone, Serialize)]
pub struct VerificationReport {
    pub chain_valid: bool,
    pub total_blocks: usize,
    pub valid_blocks: usize,
    pub tampered_blocks: Vec<u64>,
    pub details: Vec<BlockVerificationDetail>,
}

/// Request to simulate tampering (for demonstration & grading Data Verification).
#[derive(Debug, Clone, Deserialize)]
pub struct TamperRequest {
    pub block_index: u64,
    /// "ONCHAIN_AI_SCORE" | "OFFCHAIN_EXAM_SCORE" | "OFFCHAIN_IPFS_CLIP"
    pub tamper_type: String,
    pub new_value: Option<String>,
}

/// Request to simulate a 51% / Collusion Attack against PoIA Consensus.
#[derive(Debug, Clone, Deserialize)]
pub struct AttackSimulationRequest {
    /// "WEIGHT_DOMINANCE_51" | "COLLUSION_FORGED_BLOCK"
    pub attack_type: String,
}

/// Detailed result of a 51% Attack Simulation (shows defense + slashing).
#[derive(Debug, Clone, Serialize)]
pub struct AttackSimulationResult {
    pub attack_type: String,
    pub attack_title: String,
    pub attack_blocked: bool,
    pub defense_mechanisms_triggered: Vec<String>,
    pub explanation: String,
    pub consensus: ConsensusSummary,
    pub slashed_nodes: Vec<String>,
    pub updated_validators: Vec<ValidatorNode>,
}

/// Request for Committee to decrypt Off-chain IPFS evidence using AES-256 key from University DB.
#[derive(Debug, Clone, Deserialize)]
pub struct DecryptRequest {
    pub block_index: u64,
    pub committee_role: String,
}

#[derive(Debug, Clone, Serialize)]
pub struct DecryptResponse {
    pub authorized: bool,
    pub ipfs_cid: String,
    pub decrypted_evidence: Option<String>,
    pub decrypted_video_data_url: Option<String>,
    pub storage_provider: Option<String>,
    pub gateway_url: Option<String>,
    pub computed_sha256: Option<String>,
    pub onchain_sha256: String,
    pub hash_matches_onchain: bool,
    pub message: String,
}

/// Request for External Recruiter / HR to verify a student's Trust Score & Badges (triggers Node V-Credit Incentive!).
#[derive(Debug, Clone, Deserialize)]
pub struct RecruiterVerifyRequest {
    pub student_id: String,
    pub verifier_company: String,
}

#[derive(Debug, Clone, Serialize)]
pub struct RecruiterVerifyResponse {
    pub verified: bool,
    pub student_id_hash: String,
    pub student_name: Option<String>,
    pub total_exams: usize,
    pub clean_exams: usize,
    pub flagged_exams: usize,
    pub total_trust_score: i32,
    pub badges: Vec<String>,
    pub university_perks_unlocked: Vec<String>,
    pub verifier_company: String,
    pub node_incentive_distributed: i32,
    pub message: String,
}

/// Analytics & Statistics Dashboard payload.
#[derive(Debug, Clone, Serialize)]
pub struct CourseStat {
    pub course_code: String,
    pub course_name: String,
    pub faculty: String,
    pub total_exams: usize,
    pub clean_count: usize,
    pub flagged_count: usize,
    pub avg_ai_integrity: f64,
}

#[derive(Debug, Clone, Serialize)]
pub struct FacultyStat {
    pub faculty: String,
    pub total_exams: usize,
    pub clean_rate_pct: f64,
    pub avg_ai_integrity: f64,
}

#[derive(Debug, Clone, Serialize)]
pub struct StudentTrustProfile {
    pub student_id: String,
    pub student_name: String,
    pub student_id_hash: String,
    pub faculty: String,
    pub total_exams: usize,
    pub clean_exams: usize,
    pub flagged_exams: usize,
    pub total_trust_score: i32,
    pub badges: Vec<String>,
    pub perks: Vec<String>,
}

#[derive(Debug, Clone, Serialize)]
pub struct AnalyticsOverview {
    pub total_blocks: usize,
    pub total_exam_records: usize,
    pub overall_clean_rate_pct: f64,
    pub avg_ai_integrity_score: f64,
    pub total_v_credits_issued: i32,
    pub recruiter_verifications_count: u64,
    pub course_stats: Vec<CourseStat>,
    pub faculty_stats: Vec<FacultyStat>,
    pub student_profiles: Vec<StudentTrustProfile>,
    pub validators: Vec<ValidatorNode>,
}
