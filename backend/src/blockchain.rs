use std::collections::HashMap;

use chrono::Utc;
use serde::{Deserialize, Serialize};
use uuid::Uuid;

use crate::consensus::{default_validators, run_poia_consensus, simulate_51_attack};
use crate::crypto::{
    decrypt_evidence_aes256, encrypt_evidence_aes256, hash_exam_score, hash_student_id, sha256_hex,
    EncryptedPackage,
};
use crate::storage::StoredEncryptedObject;
use crate::models::{
    AnalyticsOverview, AttackSimulationRequest, AttackSimulationResult, Block,
    BlockVerificationDetail, ConsensusSummary, CourseStat, DecryptRequest, DecryptResponse,
    ExamRecord, FacultyStat, OffChainIpfsObject, RecruiterVerifyRequest, RecruiterVerifyResponse,
    StudentTrustProfile, SubmitExamRequest, SubmitExamResponse, TamperRequest, UniversityDbRecord,
    ValidatorNode, VerificationReport,
};

/// Unified off-chain evidence payload encrypted together with AES-256-GCM.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct EvidenceBundle {
    pub ai_log: String,
    pub video_base64: Option<String>,
    pub video_mime: Option<String>,
}

impl EvidenceBundle {
    pub fn encode(ai_log: &str, video_base64: Option<String>, video_mime: Option<String>) -> String {
        serde_json::to_string(&Self {
            ai_log: ai_log.to_string(),
            video_base64,
            video_mime,
        })
        .unwrap_or_else(|_| ai_log.to_string())
    }

    pub fn decode(plaintext: &str) -> (String, Option<String>) {
        if let Ok(bundle) = serde_json::from_str::<EvidenceBundle>(plaintext) {
            let video_data_url = bundle.video_base64.map(|b64| {
                let mime = bundle
                    .video_mime
                    .unwrap_or_else(|| "video/webm".to_string());
                format!("data:{};base64,{}", mime, b64)
            });
            (bundle.ai_log, video_data_url)
        } else {
            (plaintext.to_string(), None)
        }
    }
}

pub struct ProctorChainState {
    pub chain: Vec<Block>,
    pub validators: Vec<ValidatorNode>,
    /// Simulated Off-Chain IPFS Encrypted Storage keyed by CID
    pub ipfs_storage: HashMap<String, OffChainIpfsObject>,
    /// Simulated Off-Chain University DB keyed by record_id (stores PII + AES-256 Key + Raw Score)
    pub university_db: HashMap<String, UniversityDbRecord>,
    pub recruiter_verifications_count: u64,
}

impl ProctorChainState {
    /// Initialize ProctorChain-AI with Genesis Block (#0) + 5 pre-seeded exam blocks (#1..#5).
    pub fn new_seeded() -> Self {
        let mut state = Self {
            chain: Vec::new(),
            validators: default_validators(),
            ipfs_storage: HashMap::new(),
            university_db: HashMap::new(),
            recruiter_verifications_count: 3,
        };

        // Block #0 — Genesis Block
        let genesis_timestamp = "2026-12-01T08:00:00Z".to_string();
        let genesis_record = ExamRecord {
            record_id: "GENESIS-0000".to_string(),
            course_code: "SYSTEM".to_string(),
            course_name: "ProctorChain-AI Genesis Block".to_string(),
            faculty: "Consortium Network".to_string(),
            student_id_hash: sha256_hex("PROCTORCHAIN_GENESIS_ROOT"),
            ai_integrity_score: 100.0,
            integrity_status: "VERIFIED_CLEAN".to_string(),
            evidence_sha256: sha256_hex("GENESIS_EVIDENCE_ANCHOR"),
            score_sha256: sha256_hex("GENESIS_SCORE_ANCHOR"),
            ipfs_cid: "QmPc000000000000000000000000000000000000000000".to_string(),
            trust_score_awarded: 0,
            badge_awarded: Some("Network Genesis Anchor".to_string()),
        };
        let genesis_consensus = ConsensusSummary {
            mechanism: "Proof of Integrity Authority (PoIA — Genesis Bootstrap)".to_string(),
            total_weight: 100.0,
            approved_weight: 100.0,
            approval_percentage: 100.0,
            required_threshold_pct: 66.7,
            approved_organizations: 5,
            required_organizations: 3,
            accepted: true,
            votes: vec![],
        };
        let genesis_hash =
            Self::calculate_block_hash(0, &genesis_timestamp, "0000000000000000000000000000000000000000000000000000000000000000", &genesis_record);

        state.chain.push(Block {
            index: 0,
            timestamp: genesis_timestamp,
            previous_hash: "0000000000000000000000000000000000000000000000000000000000000000"
                .to_string(),
            data: genesis_record,
            consensus: genesis_consensus,
            block_hash: genesis_hash,
        });

        // Pre-seed 5 realistic exam blocks (#1..#5) so the chain starts with 6 linked blocks
        let seed_exams = vec![
            (
                "2026-12-02T09:30:00Z",
                SubmitExamRequest {
                    student_id: "B6706876".to_string(),
                    student_name: "นายพงศ์พิพัฒน์ พงเจริญ".to_string(),
                    faculty: "Computer Engineering".to_string(),
                    course_code: "ENG23 3055".to_string(),
                    course_name: "Introduction to Blockchain Technology".to_string(),
                    exam_score: 92.5,
                    ai_integrity_score: 97.4,
                    ai_events_summary: "0 violations | Continuous face match 99.6% | Single active browser window".to_string(),
                    evidence_clip_log: "[AI-LOG 09:00-09:30] FaceID=Verified(99.6%); GazeDrift=0.4%; AudioAnomaly=None; ScreenLock=Active; ClipFrames=54000".to_string(),
                    video_base64: None,
                    video_mime: None,
                },
            ),
            (
                "2026-12-03T10:15:00Z",
                SubmitExamRequest {
                    student_id: "B6707590".to_string(),
                    student_name: "นายธนกร สามผ่องบุญ".to_string(),
                    faculty: "Computer Engineering".to_string(),
                    course_code: "ENG23 3055".to_string(),
                    course_name: "Introduction to Blockchain Technology".to_string(),
                    exam_score: 89.0,
                    ai_integrity_score: 95.8,
                    ai_events_summary: "0 violations | Continuous face match 98.9% | Clean desk environment".to_string(),
                    evidence_clip_log: "[AI-LOG 09:45-10:15] FaceID=Verified(98.9%); GazeDrift=1.1%; AudioAnomaly=None; ScreenLock=Active; ClipFrames=54000".to_string(),
                    video_base64: None,
                    video_mime: None,
                },
            ),
            (
                "2026-12-05T13:40:00Z",
                SubmitExamRequest {
                    student_id: "B6706876".to_string(),
                    student_name: "นายพงศ์พิพัฒน์ พงเจริญ".to_string(),
                    faculty: "Computer Engineering".to_string(),
                    course_code: "ENG23 3012".to_string(),
                    course_name: "Artificial Intelligence & Machine Learning".to_string(),
                    exam_score: 88.0,
                    ai_integrity_score: 92.6,
                    ai_events_summary: "Minor head turn (3s) | No secondary device detected | Clean submission".to_string(),
                    evidence_clip_log: "[AI-LOG 13:00-13:40] FaceID=Verified(98.2%); GazeDrift=3.2%; SecondaryObject=None; AudioAnomaly=None; ClipFrames=72000".to_string(),
                    video_base64: None,
                    video_mime: None,
                },
            ),
            (
                "2026-12-07T15:20:00Z",
                SubmitExamRequest {
                    student_id: "B6701122".to_string(),
                    student_name: "นางสาวพิมพ์ชนก ใจดี".to_string(),
                    faculty: "Information Technology".to_string(),
                    course_code: "ENG23 3088".to_string(),
                    course_name: "Cybersecurity & Cryptography".to_string(),
                    exam_score: 76.5,
                    ai_integrity_score: 62.0,
                    ai_events_summary: "ALERT: Smartphone detected near desk (18s) + Off-screen gaze 42s -> Flagged for Committee Review".to_string(),
                    evidence_clip_log: "[AI-ALERT-CLIP 15:04:12-15:05:10] ObjectDetect=Smartphone(conf=0.91); GazeAway=42s; TabSwitch=2; Action=EncryptedClipArchivedToIPFS".to_string(),
                    video_base64: None,
                    video_mime: None,
                },
            ),
            (
                "2026-12-09T11:05:00Z",
                SubmitExamRequest {
                    student_id: "B6707590".to_string(),
                    student_name: "นายธนกร สามผ่องบุญ".to_string(),
                    faculty: "Computer Engineering".to_string(),
                    course_code: "ENG23 3022".to_string(),
                    course_name: "Operating Systems".to_string(),
                    exam_score: 85.5,
                    ai_integrity_score: 94.1,
                    ai_events_summary: "0 violations | Verified webcam & screen capture | Full integrity pass".to_string(),
                    evidence_clip_log: "[AI-LOG 10:30-11:05] FaceID=Verified(99.1%); GazeDrift=1.8%; AudioAnomaly=None; ScreenLock=Active; ClipFrames=63000".to_string(),
                    video_base64: None,
                    video_mime: None,
                },
            ),
        ];

        for (ts, req) in seed_exams {
            let _ = state.submit_exam_with_timestamp(req, Some(ts.to_string()));
        }

        state
    }

    /// Deterministic SHA-256 Block Hash linking Index, Time, Previous Hash, and On-Chain Data.
    pub fn calculate_block_hash(
        index: u64,
        timestamp: &str,
        previous_hash: &str,
        data: &ExamRecord,
    ) -> String {
        let canonical = format!(
            "{}|{}|{}|{}|{}|{}|{:.2}|{}|{}|{}|{}|{}|{}",
            index,
            timestamp,
            previous_hash,
            data.record_id,
            data.course_code,
            data.student_id_hash,
            data.ai_integrity_score,
            data.integrity_status,
            data.evidence_sha256,
            data.score_sha256,
            data.ipfs_cid,
            data.trust_score_awarded,
            data.badge_awarded.as_deref().unwrap_or("NONE"),
        );
        sha256_hex(&canonical)
    }

    /// Finalize an already-encrypted & stored exam submission via PoIA Consensus and append Block.
    pub fn finalize_exam_submission(
        &mut self,
        req: SubmitExamRequest,
        record_id: String,
        encrypted: EncryptedPackage,
        stored: StoredEncryptedObject,
        custom_timestamp: Option<String>,
    ) -> SubmitExamResponse {
        let timestamp = custom_timestamp.unwrap_or_else(|| Utc::now().to_rfc3339());
        let has_video_clip = req
            .video_base64
            .as_ref()
            .map(|v| !v.is_empty())
            .unwrap_or(false);

        // 1. Hash sensitive student ID (PDPA) and official exam score using SHA-256
        let student_id_hash = hash_student_id(&req.student_id);
        let score_sha256 =
            hash_exam_score(&req.student_id, &req.course_code, req.exam_score, &timestamp);

        // 2. Determine AI Integrity Status, Trust Score & Digital Badge
        let is_clean = req.ai_integrity_score >= 80.0;
        let integrity_status = if is_clean {
            "VERIFIED_CLEAN".to_string()
        } else {
            "FLAGGED_REVIEW".to_string()
        };

        let (trust_score_awarded, badge_awarded) = if req.ai_integrity_score >= 95.0 {
            (15, Some("Gold Integrity Scholar".to_string()))
        } else if is_clean {
            (10, Some("Verified Integrity Pass".to_string()))
        } else {
            (0, None)
        };

        let exam_record = ExamRecord {
            record_id: record_id.clone(),
            course_code: req.course_code.trim().to_uppercase(),
            course_name: req.course_name.trim().to_string(),
            faculty: req.faculty.trim().to_string(),
            student_id_hash,
            ai_integrity_score: (req.ai_integrity_score * 100.0).round() / 100.0,
            integrity_status,
            evidence_sha256: encrypted.plaintext_hash.clone(),
            score_sha256,
            ipfs_cid: stored.cid.clone(),
            trust_score_awarded,
            badge_awarded,
        };

        // 3. Run PoIA Weighted BFT Consensus across all 5 Institutional Validator Nodes
        let prev_block = self.chain.last().expect("Chain always has genesis block");
        let previous_hash = prev_block.block_hash.clone();
        let next_index = prev_block.index + 1;

        let consensus = run_poia_consensus(
            &mut self.validators,
            &exam_record,
            &previous_hash,
            &previous_hash,
            true,
        );

        if !consensus.accepted {
            return SubmitExamResponse {
                accepted: false,
                message: format!(
                    "Block rejected by PoIA Consensus ({:.1}% approval, {} orgs)",
                    consensus.approval_percentage, consensus.approved_organizations
                ),
                block: None,
                consensus,
                ipfs_cid: None,
                storage_provider: None,
                gateway_url: None,
            };
        }

        // 4. Compute SHA-256 Block Hash & append Block to Chain
        let block_hash =
            Self::calculate_block_hash(next_index, &timestamp, &previous_hash, &exam_record);

        let new_block = Block {
            index: next_index,
            timestamp: timestamp.clone(),
            previous_hash,
            data: exam_record,
            consensus: consensus.clone(),
            block_hash,
        };

        // 5. Store Off-Chain encrypted file reference & PII/AES-key in University DB
        let file_size_kb = ((encrypted.ciphertext_hex.len() as u32) / 2048).max(1);
        self.ipfs_storage.insert(
            stored.cid.clone(),
            OffChainIpfsObject {
                cid: stored.cid.clone(),
                ciphertext_hex: encrypted.ciphertext_hex,
                nonce_hex: encrypted.nonce_hex,
                file_size_kb,
                encryption_algo: "AES-256-GCM".to_string(),
                storage_provider: stored.storage_provider.clone(),
                gateway_url: stored.gateway_url.clone(),
                local_file_path: Some(stored.local_file_path),
                has_video_clip,
                tampered_note: None,
            },
        );

        self.university_db.insert(
            record_id.clone(),
            UniversityDbRecord {
                record_id,
                student_id: req.student_id.trim().to_uppercase(),
                student_name: req.student_name.trim().to_string(),
                faculty: req.faculty.trim().to_string(),
                course_code: req.course_code.trim().to_uppercase(),
                exam_score: req.exam_score,
                exam_timestamp: timestamp,
                ipfs_cid: stored.cid.clone(),
                aes_256_key_hex: encrypted.aes_key_hex,
                ai_events_summary: req.ai_events_summary,
            },
        );

        self.chain.push(new_block.clone());

        SubmitExamResponse {
            accepted: true,
            message: format!(
                "Block #{} approved by PoIA Consensus ({:.1}% across {} organizations) and sealed with SHA-256",
                next_index, consensus.approval_percentage, consensus.approved_organizations
            ),
            block: Some(new_block),
            consensus,
            ipfs_cid: Some(stored.cid),
            storage_provider: Some(stored.storage_provider),
            gateway_url: stored.gateway_url,
        }
    }

    fn submit_exam_with_timestamp(
        &mut self,
        req: SubmitExamRequest,
        custom_timestamp: Option<String>,
    ) -> SubmitExamResponse {
        let record_id = format!("EXAM-{}", &Uuid::new_v4().to_string()[..8].to_uppercase());
        let bundle_json = EvidenceBundle::encode(
            &req.evidence_clip_log,
            req.video_base64.clone(),
            req.video_mime.clone(),
        );
        let encrypted = match encrypt_evidence_aes256(&bundle_json) {
            Ok(pkg) => pkg,
            Err(err) => {
                return SubmitExamResponse {
                    accepted: false,
                    message: format!("Encryption failed: {}", err),
                    block: None,
                    consensus: ConsensusSummary {
                        mechanism: "Proof of Integrity Authority (PoIA)".to_string(),
                        total_weight: 0.0,
                        approved_weight: 0.0,
                        approval_percentage: 0.0,
                        required_threshold_pct: 66.7,
                        approved_organizations: 0,
                        required_organizations: 3,
                        accepted: false,
                        votes: vec![],
                    },
                    ipfs_cid: None,
                    storage_provider: None,
                    gateway_url: None,
                }
            }
        };

        let stored = StoredEncryptedObject {
            cid: encrypted.ipfs_cid.clone(),
            storage_provider: "Seeded Local Encrypted Vault".to_string(),
            gateway_url: None,
            local_file_path: format!("offchain_storage/{}.enc", encrypted.ipfs_cid),
        };

        self.finalize_exam_submission(req, record_id, encrypted, stored, custom_timestamp)
    }

    /// Full Data Verification: checks On-Chain Block Hashes, Previous-Hash Links,
    /// Off-Chain University DB Score Hashes, and Off-Chain AES-256 Encrypted IPFS Evidence Hashes.
    pub fn verify_chain(&self) -> VerificationReport {
        let mut details = Vec::with_capacity(self.chain.len());
        let mut tampered_blocks = Vec::new();
        let mut valid_blocks = 0;

        for (i, block) in self.chain.iter().enumerate() {
            let mut issues = Vec::new();

            let expected_block_hash = Self::calculate_block_hash(
                block.index,
                &block.timestamp,
                &block.previous_hash,
                &block.data,
            );
            let hash_valid = expected_block_hash == block.block_hash;
            if !hash_valid {
                issues.push(
                    "ON-CHAIN TAMPER: Recomputed SHA-256 Block Hash does not match stored Block Hash!"
                        .to_string(),
                );
            }

            let previous_hash_valid = if i == 0 {
                block.previous_hash == "0000000000000000000000000000000000000000000000000000000000000000"
            } else {
                block.previous_hash == self.chain[i - 1].block_hash
            };
            if !previous_hash_valid {
                issues.push(format!(
                    "CHAIN LINK BROKEN: previous_hash does not match Block #{} hash!",
                    block.index.saturating_sub(1)
                ));
            }

            // Off-Chain verification (for exam blocks, index > 0)
            let mut offchain_score_valid = true;
            let mut offchain_evidence_valid = true;

            if i > 0 {
                if let Some(db_rec) = self.university_db.get(&block.data.record_id) {
                    let recomputed_score_hash = hash_exam_score(
                        &db_rec.student_id,
                        &db_rec.course_code,
                        db_rec.exam_score,
                        &db_rec.exam_timestamp,
                    );
                    if recomputed_score_hash != block.data.score_sha256 {
                        offchain_score_valid = false;
                        issues.push(format!(
                            "OFF-CHAIN DB TAMPER: University DB score ({:.1}) SHA-256 mismatches On-Chain score hash!",
                            db_rec.exam_score
                        ));
                    }

                    if let Some(ipfs_obj) = self.ipfs_storage.get(&block.data.ipfs_cid) {
                        match decrypt_evidence_aes256(
                            &ipfs_obj.ciphertext_hex,
                            &ipfs_obj.nonce_hex,
                            &db_rec.aes_256_key_hex,
                        ) {
                            Ok(plaintext) => {
                                let recomputed_ev_hash = sha256_hex(&plaintext);
                                if recomputed_ev_hash != block.data.evidence_sha256 {
                                    offchain_evidence_valid = false;
                                    issues.push(
                                        "OFF-CHAIN IPFS TAMPER: Decrypted evidence SHA-256 mismatches On-Chain evidence hash!"
                                            .to_string(),
                                    );
                                }
                            }
                            Err(_) => {
                                offchain_evidence_valid = false;
                                issues.push(
                                    "OFF-CHAIN IPFS TAMPER: Encrypted evidence clip corrupted/modified (AES-256-GCM authentication failed)!"
                                        .to_string(),
                                );
                            }
                        }
                    } else {
                        offchain_evidence_valid = false;
                        issues.push("OFF-CHAIN IPFS MISSING: Encrypted evidence CID not found!".to_string());
                    }
                } else {
                    offchain_score_valid = false;
                    issues.push("OFF-CHAIN DB MISSING: University DB record deleted!".to_string());
                }
            }

            let is_block_ok =
                hash_valid && previous_hash_valid && offchain_score_valid && offchain_evidence_valid;
            if is_block_ok {
                valid_blocks += 1;
            } else {
                tampered_blocks.push(block.index);
            }

            details.push(BlockVerificationDetail {
                index: block.index,
                hash_valid,
                previous_hash_valid,
                offchain_score_valid,
                offchain_evidence_valid,
                expected_block_hash,
                stored_block_hash: block.block_hash.clone(),
                issues,
            });
        }

        VerificationReport {
            chain_valid: tampered_blocks.is_empty(),
            total_blocks: self.chain.len(),
            valid_blocks,
            tampered_blocks,
            details,
        }
    }

    /// Simulate tampering on either On-Chain Block Data, Off-Chain University DB Score, or Off-Chain IPFS Evidence.
    pub fn simulate_tamper(&mut self, req: TamperRequest) -> Result<VerificationReport, String> {
        if req.block_index == 0 {
            return Err("Cannot tamper Genesis Block #0 — select an exam block (#1 or higher)".to_string());
        }
        let block = self
            .chain
            .get_mut(req.block_index as usize)
            .ok_or_else(|| format!("Block #{} not found", req.block_index))?;

        let record_id = block.data.record_id.clone();
        let ipfs_cid = block.data.ipfs_cid.clone();

        match req.tamper_type.as_str() {
            "ONCHAIN_AI_SCORE" => {
                let forged_ai: f64 = req
                    .new_value
                    .as_deref()
                    .and_then(|v| v.parse::<f64>().ok())
                    .unwrap_or(99.9);
                block.data.ai_integrity_score = forged_ai;
                block.data.integrity_status = "VERIFIED_CLEAN".to_string();
            }
            "OFFCHAIN_EXAM_SCORE" => {
                let forged_score: f64 = req
                    .new_value
                    .as_deref()
                    .and_then(|v| v.parse::<f64>().ok())
                    .unwrap_or(99.5);
                if let Some(db_rec) = self.university_db.get_mut(&record_id) {
                    db_rec.exam_score = forged_score;
                } else {
                    return Err("Off-chain University DB record not found".to_string());
                }
            }
            "OFFCHAIN_IPFS_CLIP" => {
                if let Some(ipfs_obj) = self.ipfs_storage.get_mut(&ipfs_cid) {
                    // Corrupt ciphertext hex to simulate someone editing/deleting part of the video evidence
                    let mut chars: Vec<char> = ipfs_obj.ciphertext_hex.chars().collect();
                    if let Some(first) = chars.first_mut() {
                        *first = if *first == 'a' { 'b' } else { 'a' };
                    }
                    ipfs_obj.ciphertext_hex = chars.into_iter().collect();
                    ipfs_obj.tampered_note =
                        Some("Simulated video clip tampering applied to IPFS ciphertext".to_string());
                } else {
                    return Err("Off-chain IPFS object not found".to_string());
                }
            }
            other => return Err(format!("Unknown tamper_type: {}", other)),
        }

        Ok(self.verify_chain())
    }

    /// Run 51% / Collusion Attack Simulation against PoIA Consensus.
    pub fn run_attack_simulation(&mut self, req: AttackSimulationRequest) -> AttackSimulationResult {
        simulate_51_attack(&mut self.validators, &req.attack_type)
    }

    /// Committee-only AES-256 decryption of Off-Chain IPFS evidence + On-Chain SHA-256 proof check.
    pub fn decrypt_evidence(&self, req: DecryptRequest) -> Result<DecryptResponse, String> {
        let block = self
            .chain
            .get(req.block_index as usize)
            .ok_or_else(|| format!("Block #{} not found", req.block_index))?;

        if block.index == 0 {
            return Err("Genesis block has no encrypted exam evidence".to_string());
        }

        let ipfs_obj_opt = self.ipfs_storage.get(&block.data.ipfs_cid);
        let storage_provider = ipfs_obj_opt.map(|o| o.storage_provider.clone());
        let gateway_url = ipfs_obj_opt.and_then(|o| o.gateway_url.clone());

        // Enforce PDPA role access control: only Exam Investigation Committee may access AES-256 key
        if req.committee_role != "EXAM_COMMITTEE" {
            return Ok(DecryptResponse {
                authorized: false,
                ipfs_cid: block.data.ipfs_cid.clone(),
                decrypted_evidence: None,
                decrypted_video_data_url: None,
                storage_provider,
                gateway_url,
                computed_sha256: None,
                onchain_sha256: block.data.evidence_sha256.clone(),
                hash_matches_onchain: false,
                message: "ACCESS DENIED (PDPA): Only Exam Investigation Committee holds the AES-256 decryption key in University DB. Public CID alone cannot reveal student video.".to_string(),
            });
        }

        let db_rec = self
            .university_db
            .get(&block.data.record_id)
            .ok_or_else(|| "University DB key record missing".to_string())?;
        let ipfs_obj = ipfs_obj_opt
            .ok_or_else(|| "IPFS encrypted payload missing".to_string())?;

        match decrypt_evidence_aes256(
            &ipfs_obj.ciphertext_hex,
            &ipfs_obj.nonce_hex,
            &db_rec.aes_256_key_hex,
        ) {
            Ok(plaintext) => {
                let computed = sha256_hex(&plaintext);
                let matches = computed == block.data.evidence_sha256;
                let (ai_log, video_data_url) = EvidenceBundle::decode(&plaintext);
                Ok(DecryptResponse {
                    authorized: true,
                    ipfs_cid: block.data.ipfs_cid.clone(),
                    decrypted_evidence: Some(ai_log),
                    decrypted_video_data_url: video_data_url,
                    storage_provider,
                    gateway_url,
                    computed_sha256: Some(computed),
                    onchain_sha256: block.data.evidence_sha256.clone(),
                    hash_matches_onchain: matches,
                    message: if matches {
                        "DECRYPTED & VERIFIED: AES-256-GCM succeeded and SHA-256 matches On-Chain proof 100%.".to_string()
                    } else {
                        "WARNING: Decrypted evidence SHA-256 does NOT match On-Chain record!".to_string()
                    },
                })
            }
            Err(err) => Ok(DecryptResponse {
                authorized: true,
                ipfs_cid: block.data.ipfs_cid.clone(),
                decrypted_evidence: None,
                decrypted_video_data_url: None,
                storage_provider,
                gateway_url,
                computed_sha256: None,
                onchain_sha256: block.data.evidence_sha256.clone(),
                hash_matches_onchain: false,
                message: format!("TAMPER DETECTED DURING DECRYPTION: {}", err),
            }),
        }
    }

    /// External Recruiter / Employer Verification -> Verifies Student Trust Score & Badges
    /// AND distributes V-Credit fee sharing to active Validator Nodes (demonstrating Node Incentive!).
    pub fn recruiter_verify(&mut self, req: RecruiterVerifyRequest) -> RecruiterVerifyResponse {
        let normalized_id = req.student_id.trim().to_uppercase();
        let target_hash = hash_student_id(&normalized_id);

        let mut total_exams = 0usize;
        let mut clean_exams = 0usize;
        let mut flagged_exams = 0usize;
        let mut total_trust_score = 0i32;
        let mut badges = Vec::new();
        let mut student_name: Option<String> = None;

        for block in self.chain.iter().skip(1) {
            if block.data.student_id_hash == target_hash {
                total_exams += 1;
                if block.data.integrity_status == "VERIFIED_CLEAN" {
                    clean_exams += 1;
                } else {
                    flagged_exams += 1;
                }
                total_trust_score += block.data.trust_score_awarded;
                if let Some(badge) = &block.data.badge_awarded {
                    badges.push(format!("{} ({})", badge, block.data.course_code));
                }
                if student_name.is_none() {
                    if let Some(db) = self.university_db.get(&block.data.record_id) {
                        student_name = Some(db.student_name.clone());
                    }
                }
            }
        }

        if total_exams == 0 {
            return RecruiterVerifyResponse {
                verified: false,
                student_id_hash: target_hash,
                student_name: None,
                total_exams: 0,
                clean_exams: 0,
                flagged_exams: 0,
                total_trust_score: 0,
                badges: vec![],
                university_perks_unlocked: vec![],
                verifier_company: req.verifier_company,
                node_incentive_distributed: 0,
                message: format!("ไม่พบประวัติการสอบบนเชนสำหรับรหัสนักศึกษา {}", normalized_id),
            };
        }

        // Distribute Verification Fee Sharing (+5 V-Credit per active Validator Node!)
        let mut distributed = 0;
        for node in self.validators.iter_mut() {
            if node.status == "ACTIVE" {
                node.v_credits += 5;
                distributed += 5;
            }
        }
        self.recruiter_verifications_count += 1;

        let perks = Self::compute_student_perks(total_trust_score, flagged_exams);

        RecruiterVerifyResponse {
            verified: true,
            student_id_hash: target_hash,
            student_name,
            total_exams,
            clean_exams,
            flagged_exams,
            total_trust_score,
            badges,
            university_perks_unlocked: perks,
            verifier_company: req.verifier_company.clone(),
            node_incentive_distributed: distributed,
            message: format!(
                "ยืนยันความโปร่งใสบน Blockchain สำเร็จให้แก่ {}! แจกค่าธรรมเนียมตรวจสอบรวม +{} V-Credit ให้ Validator Nodes ที่ออนไลน์แล้ว",
                req.verifier_company, distributed
            ),
        }
    }

    fn compute_student_perks(trust_score: i32, flagged_exams: usize) -> Vec<String> {
        let mut perks = Vec::new();
        if trust_score >= 10 && flagged_exams == 0 {
            perks.push("Verified Integrity Badge (LinkedIn / Resume)".to_string());
        }
        if trust_score >= 20 && flagged_exams == 0 {
            perks.push("ส่วนลดค่าสอบ TOEIC / ใบรับรองมาตรฐาน 20%".to_string());
        }
        if trust_score >= 25 && flagged_exams == 0 {
            perks.push("สิทธิ์ Fast-Track ยื่นขอทุนการศึกษามหาวิทยาลัย".to_string());
        }
        perks
    }

    /// Aggregate Statistics & Analytics (by Course, Faculty, Student Trust Profiles, and Validator Nodes).
    pub fn analytics(&self) -> AnalyticsOverview {
        let exam_blocks: Vec<&Block> = self.chain.iter().skip(1).collect();
        let total_exam_records = exam_blocks.len();

        let mut clean_total = 0usize;
        let mut ai_sum = 0.0;

        let mut course_map: HashMap<String, (String, String, usize, usize, usize, f64)> =
            HashMap::new();
        let mut faculty_map: HashMap<String, (usize, usize, f64)> = HashMap::new();
        let mut student_map: HashMap<String, StudentTrustProfile> = HashMap::new();

        for b in &exam_blocks {
            let d = &b.data;
            let is_clean = d.integrity_status == "VERIFIED_CLEAN";
            if is_clean {
                clean_total += 1;
            }
            ai_sum += d.ai_integrity_score;

            // Course stats
            let c_entry = course_map.entry(d.course_code.clone()).or_insert((
                d.course_name.clone(),
                d.faculty.clone(),
                0,
                0,
                0,
                0.0,
            ));
            c_entry.2 += 1;
            if is_clean {
                c_entry.3 += 1;
            } else {
                c_entry.4 += 1;
            }
            c_entry.5 += d.ai_integrity_score;

            // Faculty stats
            let f_entry = faculty_map
                .entry(d.faculty.clone())
                .or_insert((0, 0, 0.0));
            f_entry.0 += 1;
            if is_clean {
                f_entry.1 += 1;
            }
            f_entry.2 += d.ai_integrity_score;

            // Student profiles (joined with University DB for display in authorized campus view)
            let (s_id, s_name) = self
                .university_db
                .get(&d.record_id)
                .map(|r| (r.student_id.clone(), r.student_name.clone()))
                .unwrap_or_else(|| ("ANONYMIZED".to_string(), "Protected Student".to_string()));

            let s_entry = student_map
                .entry(d.student_id_hash.clone())
                .or_insert_with(|| StudentTrustProfile {
                    student_id: s_id,
                    student_name: s_name,
                    student_id_hash: d.student_id_hash.clone(),
                    faculty: d.faculty.clone(),
                    total_exams: 0,
                    clean_exams: 0,
                    flagged_exams: 0,
                    total_trust_score: 0,
                    badges: vec![],
                    perks: vec![],
                });
            s_entry.total_exams += 1;
            if is_clean {
                s_entry.clean_exams += 1;
            } else {
                s_entry.flagged_exams += 1;
            }
            s_entry.total_trust_score += d.trust_score_awarded;
            if let Some(badge) = &d.badge_awarded {
                s_entry
                    .badges
                    .push(format!("{} ({})", badge, d.course_code));
            }
        }

        let mut course_stats: Vec<CourseStat> = course_map
            .into_iter()
            .map(
                |(code, (name, faculty, total, clean, flagged, sum_ai))| CourseStat {
                    course_code: code,
                    course_name: name,
                    faculty,
                    total_exams: total,
                    clean_count: clean,
                    flagged_count: flagged,
                    avg_ai_integrity: ((sum_ai / total as f64) * 10.0).round() / 10.0,
                },
            )
            .collect();
        course_stats.sort_by(|a, b| a.course_code.cmp(&b.course_code));

        let mut faculty_stats: Vec<FacultyStat> = faculty_map
            .into_iter()
            .map(|(faculty, (total, clean, sum_ai))| FacultyStat {
                faculty,
                total_exams: total,
                clean_rate_pct: (((clean as f64 / total as f64) * 100.0) * 10.0).round() / 10.0,
                avg_ai_integrity: ((sum_ai / total as f64) * 10.0).round() / 10.0,
            })
            .collect();
        faculty_stats.sort_by(|a, b| a.faculty.cmp(&b.faculty));

        let mut student_profiles: Vec<StudentTrustProfile> = student_map
            .into_values()
            .map(|mut p| {
                p.perks = Self::compute_student_perks(p.total_trust_score, p.flagged_exams);
                p
            })
            .collect();
        student_profiles.sort_by(|a, b| b.total_trust_score.cmp(&a.total_trust_score));

        let overall_clean_rate_pct = if total_exam_records > 0 {
            (((clean_total as f64 / total_exam_records as f64) * 100.0) * 10.0).round() / 10.0
        } else {
            100.0
        };
        let avg_ai_integrity_score = if total_exam_records > 0 {
            ((ai_sum / total_exam_records as f64) * 10.0).round() / 10.0
        } else {
            100.0
        };
        let total_v_credits_issued: i32 = self.validators.iter().map(|v| v.v_credits).sum();

        AnalyticsOverview {
            total_blocks: self.chain.len(),
            total_exam_records,
            overall_clean_rate_pct,
            avg_ai_integrity_score,
            total_v_credits_issued,
            recruiter_verifications_count: self.recruiter_verifications_count,
            course_stats,
            faculty_stats,
            student_profiles,
            validators: self.validators.clone(),
        }
    }
}
