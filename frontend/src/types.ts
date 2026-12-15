export interface ExamRecord {
  record_id: string;
  course_code: string;
  course_name: string;
  faculty: string;
  student_id_hash: string;
  ai_integrity_score: number;
  integrity_status: 'VERIFIED_CLEAN' | 'FLAGGED_REVIEW' | string;
  evidence_sha256: string;
  score_sha256: string;
  ipfs_cid: string;
  trust_score_awarded: number;
  badge_awarded: string | null;
}

export interface ConsensusVote {
  node_id: string;
  node_name: string;
  organization: string;
  effective_weight: number;
  approved: boolean;
  reason: string;
  v_credit_reward: number;
}

export interface ConsensusSummary {
  mechanism: string;
  total_weight: number;
  approved_weight: number;
  approval_percentage: number;
  required_threshold_pct: number;
  approved_organizations: number;
  required_organizations: number;
  accepted: boolean;
  votes: ConsensusVote[];
}

export interface Block {
  index: number;
  timestamp: string;
  previous_hash: string;
  data: ExamRecord;
  consensus: ConsensusSummary;
  block_hash: string;
}

export interface ValidatorNode {
  id: string;
  name: string;
  organization: string;
  role: string;
  reputation_weight: number;
  v_credits: number;
  blocks_validated: number;
  slashed_count: number;
  status: 'ACTIVE' | 'SLASHED_PROBATION' | string;
}

export interface BlockVerificationDetail {
  index: number;
  hash_valid: boolean;
  previous_hash_valid: boolean;
  offchain_score_valid: boolean;
  offchain_evidence_valid: boolean;
  expected_block_hash: string;
  stored_block_hash: string;
  issues: string[];
}

export interface VerificationReport {
  chain_valid: boolean;
  total_blocks: number;
  valid_blocks: number;
  tampered_blocks: number[];
  details: BlockVerificationDetail[];
}

export interface OffChainIpfsObject {
  cid: string;
  ciphertext_hex: string;
  nonce_hex: string;
  file_size_kb: number;
  encryption_algo: string;
  storage_provider: string;
  gateway_url: string | null;
  local_file_path: string | null;
  has_video_clip: boolean;
  tampered_note: string | null;
}

export interface OffChainDbSummary {
  record_id: string;
  student_id: string;
  student_name: string;
  course_code: string;
  exam_score: number;
  ipfs_cid: string;
  ai_events_summary: string;
  aes_key_preview: string;
}

export interface ChainOverviewResponse {
  blocks: Block[];
  validators: ValidatorNode[];
  verification: VerificationReport;
  ipfs_objects: OffChainIpfsObject[];
  university_db_records: OffChainDbSummary[];
}

export interface SubmitExamRequest {
  student_id: string;
  student_name: string;
  faculty: string;
  course_code: string;
  course_name: string;
  exam_score: number;
  ai_integrity_score: number;
  ai_events_summary: string;
  evidence_clip_log: string;
  video_base64?: string;
  video_mime?: string;
}

export interface SubmitExamResponse {
  accepted: boolean;
  message: string;
  block: Block | null;
  consensus: ConsensusSummary;
  ipfs_cid: string | null;
  storage_provider?: string | null;
  gateway_url?: string | null;
}

export interface AttackSimulationResult {
  attack_type: string;
  attack_title: string;
  attack_blocked: boolean;
  defense_mechanisms_triggered: string[];
  explanation: string;
  consensus: ConsensusSummary;
  slashed_nodes: string[];
  updated_validators: ValidatorNode[];
}

export interface DecryptResponse {
  authorized: boolean;
  ipfs_cid: string;
  decrypted_evidence: string | null;
  decrypted_video_data_url: string | null;
  storage_provider: string | null;
  gateway_url: string | null;
  computed_sha256: string | null;
  onchain_sha256: string;
  hash_matches_onchain: boolean;
  message: string;
}

export interface RecruiterVerifyResponse {
  verified: boolean;
  student_id_hash: string;
  student_name: string | null;
  total_exams: number;
  clean_exams: number;
  flagged_exams: number;
  total_trust_score: number;
  badges: string[];
  university_perks_unlocked: string[];
  verifier_company: string;
  node_incentive_distributed: number;
  message: string;
}

export interface CourseStat {
  course_code: string;
  course_name: string;
  faculty: string;
  total_exams: number;
  clean_count: number;
  flagged_count: number;
  avg_ai_integrity: number;
}

export interface FacultyStat {
  faculty: string;
  total_exams: number;
  clean_rate_pct: number;
  avg_ai_integrity: number;
}

export interface StudentTrustProfile {
  student_id: string;
  student_name: string;
  student_id_hash: string;
  faculty: string;
  total_exams: number;
  clean_exams: number;
  flagged_exams: number;
  total_trust_score: number;
  badges: string[];
  perks: string[];
}

export interface AnalyticsOverview {
  total_blocks: number;
  total_exam_records: number;
  overall_clean_rate_pct: number;
  avg_ai_integrity_score: number;
  total_v_credits_issued: number;
  recruiter_verifications_count: number;
  course_stats: CourseStat[];
  faculty_stats: FacultyStat[];
  student_profiles: StudentTrustProfile[];
  validators: ValidatorNode[];
}
