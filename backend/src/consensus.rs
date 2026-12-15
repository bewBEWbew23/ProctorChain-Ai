use std::collections::HashSet;

use crate::models::{
    AttackSimulationResult, ConsensusSummary, ConsensusVote, ExamRecord, ValidatorNode,
};

pub const MAX_WEIGHT_CAP_PCT: f64 = 25.0;
pub const SUPERMAJORITY_THRESHOLD_PCT: f64 = 66.7;
pub const MIN_ORGS_QUORUM: usize = 3;

/// Create the initial 5 institutional Validator Nodes for Proof of Integrity Authority (PoIA).
pub fn default_validators() -> Vec<ValidatorNode> {
    vec![
        ValidatorNode {
            id: "NODE-HOST".to_string(),
            name: "Host University Exam Office".to_string(),
            organization: "Host University (SUT)".to_string(),
            role: "Exam Administration & Key Custodian".to_string(),
            reputation_weight: 20.0,
            v_credits: 120,
            blocks_validated: 0,
            slashed_count: 0,
            status: "ACTIVE".to_string(),
        },
        ValidatorNode {
            id: "NODE-FACULTY".to_string(),
            name: "Faculty Academic Committee".to_string(),
            organization: "Faculty of Engineering".to_string(),
            role: "Academic Integrity & Appeal Reviewer".to_string(),
            reputation_weight: 20.0,
            v_credits: 115,
            blocks_validated: 0,
            slashed_count: 0,
            status: "ACTIVE".to_string(),
        },
        ValidatorNode {
            id: "NODE-PARTNER-A".to_string(),
            name: "Partner University Node A".to_string(),
            organization: "Thai University Network (UniNet A)".to_string(),
            role: "Cross-Campus Independent Validator".to_string(),
            reputation_weight: 20.0,
            v_credits: 110,
            blocks_validated: 0,
            slashed_count: 0,
            status: "ACTIVE".to_string(),
        },
        ValidatorNode {
            id: "NODE-PARTNER-B".to_string(),
            name: "Partner University Node B".to_string(),
            organization: "ASEAN Academic Consortium (UniNet B)".to_string(),
            role: "Cross-Institution Consensus Witness".to_string(),
            reputation_weight: 20.0,
            v_credits: 105,
            blocks_validated: 0,
            slashed_count: 0,
            status: "ACTIVE".to_string(),
        },
        ValidatorNode {
            id: "NODE-AUDITOR".to_string(),
            name: "Employer & AI Audit Node".to_string(),
            organization: "External Employer & AI Auditor".to_string(),
            role: "Independent AI Audit & Recruiter Verifier".to_string(),
            reputation_weight: 20.0,
            v_credits: 125,
            blocks_validated: 0,
            slashed_count: 0,
            status: "ACTIVE".to_string(),
        },
    ]
}

fn is_valid_sha256_hex(s: &str) -> bool {
    s.len() == 64 && s.chars().all(|c| c.is_ascii_hexdigit())
}

/// Run Proof of Integrity Authority (PoIA) Weighted BFT Consensus across all Validator Nodes.
pub fn run_poia_consensus(
    validators: &mut [ValidatorNode],
    record: &ExamRecord,
    previous_hash: &str,
    expected_previous_hash: &str,
    award_rewards: bool,
) -> ConsensusSummary {
    let mut votes = Vec::with_capacity(validators.len());
    let mut total_weight = 0.0;
    let mut approved_weight = 0.0;
    let mut approved_orgs: HashSet<String> = HashSet::new();

    for node in validators.iter() {
        // Strictly cap any single organization's weight to <= 25% to prevent 51% dominance
        let effective_weight = node.reputation_weight.clamp(0.0, MAX_WEIGHT_CAP_PCT);
        total_weight += effective_weight;

        // Each node independently verifies domain rules + cryptographic integrity
        let mut rejection_reasons = Vec::new();
        if previous_hash != expected_previous_hash {
            rejection_reasons.push("Previous hash does not match current chain tip");
        }
        if !(0.0..=100.0).contains(&record.ai_integrity_score) {
            rejection_reasons.push("AI Integrity Score out of valid range (0-100)");
        }
        let expected_status = if record.ai_integrity_score >= 80.0 {
            "VERIFIED_CLEAN"
        } else {
            "FLAGGED_REVIEW"
        };
        if record.integrity_status != expected_status {
            rejection_reasons.push("Integrity status contradicts AI Integrity Score threshold (80%)");
        }
        if !is_valid_sha256_hex(&record.student_id_hash)
            || !is_valid_sha256_hex(&record.evidence_sha256)
            || !is_valid_sha256_hex(&record.score_sha256)
        {
            rejection_reasons.push("Invalid SHA-256 cryptographic commitment");
        }
        if !(record.ipfs_cid.starts_with("Qm") || record.ipfs_cid.starts_with("baf")) {
            rejection_reasons.push("Missing or malformed encrypted IPFS CID");
        }

        let approved = rejection_reasons.is_empty();
        if approved {
            approved_weight += effective_weight;
            approved_orgs.insert(node.organization.clone());
        }

        votes.push(ConsensusVote {
            node_id: node.id.clone(),
            node_name: node.name.clone(),
            organization: node.organization.clone(),
            effective_weight,
            approved,
            reason: if approved {
                "Verified: SHA-256 hashes, PDPA pseudonym, AI threshold & IPFS CID valid".to_string()
            } else {
                format!("Rejected: {}", rejection_reasons.join("; "))
            },
            v_credit_reward: if approved && award_rewards { 10 } else { 0 },
        });
    }

    let approval_percentage = if total_weight > 0.0 {
        (approved_weight / total_weight) * 100.0
    } else {
        0.0
    };

    let accepted = approval_percentage >= SUPERMAJORITY_THRESHOLD_PCT
        && approved_orgs.len() >= MIN_ORGS_QUORUM;

    // Distribute V-Credit incentive to honest approving validators once block reaches finality
    if accepted && award_rewards {
        for (node, vote) in validators.iter_mut().zip(votes.iter()) {
            if vote.approved {
                node.v_credits += vote.v_credit_reward;
                node.blocks_validated += 1;
            }
        }
    }

    ConsensusSummary {
        mechanism: "Proof of Integrity Authority (PoIA — BFT Weighted ≥67%)".to_string(),
        total_weight,
        approved_weight,
        approval_percentage: (approval_percentage * 100.0).round() / 100.0,
        required_threshold_pct: SUPERMAJORITY_THRESHOLD_PCT,
        approved_organizations: approved_orgs.len(),
        required_organizations: MIN_ORGS_QUORUM,
        accepted,
        votes,
    }
}

/// Simulate a 51% Attack or Institutional Collusion Attack to demonstrate PoIA defenses & slashing.
pub fn simulate_51_attack(
    validators: &mut [ValidatorNode],
    attack_type: &str,
) -> AttackSimulationResult {
    let mut votes = Vec::new();
    let mut total_weight = 0.0;
    let mut approved_weight = 0.0;
    let mut approved_orgs: HashSet<String> = HashSet::new();
    let mut slashed_nodes = Vec::new();

    match attack_type {
        "COLLUSION_FORGED_BLOCK" => {
            // 2 internal nodes collude (Host + Faculty = 40% weight) to approve a forged block
            // where cheating evidence hash was stripped out.
            for node in validators.iter_mut() {
                let effective_weight = node.reputation_weight.clamp(0.0, MAX_WEIGHT_CAP_PCT);
                total_weight += effective_weight;

                let is_colluder = node.id == "NODE-HOST" || node.id == "NODE-FACULTY";
                if is_colluder {
                    approved_weight += effective_weight;
                    approved_orgs.insert(node.organization.clone());

                    // Automatic Reputation Slashing upon cryptographic audit failure
                    node.reputation_weight = (node.reputation_weight - 5.0).max(5.0);
                    node.v_credits = (node.v_credits - 25).max(0);
                    node.slashed_count += 1;
                    node.status = "SLASHED_PROBATION".to_string();
                    slashed_nodes.push(format!("{} (-5.0 weight, -25 V-Credit)", node.name));

                    votes.push(ConsensusVote {
                        node_id: node.id.clone(),
                        node_name: node.name.clone(),
                        organization: node.organization.clone(),
                        effective_weight,
                        approved: true,
                        reason: "MALICIOUS COLLUSION: Attempted to approve forged score with invalid evidence hash (SLASHED!)".to_string(),
                        v_credit_reward: -25,
                    });
                } else {
                    // Honest external validators catch the mismatch and earn audit bounty
                    node.v_credits += 5;
                    votes.push(ConsensusVote {
                        node_id: node.id.clone(),
                        node_name: node.name.clone(),
                        organization: node.organization.clone(),
                        effective_weight,
                        approved: false,
                        reason: "DEFENDED: Detected forged SHA-256 evidence commitment & rejected fraudulent block (+5 audit bounty)".to_string(),
                        v_credit_reward: 5,
                    });
                }
            }

            let approval_percentage = if total_weight > 0.0 {
                ((approved_weight / total_weight) * 100.0 * 100.0).round() / 100.0
            } else {
                0.0
            };

            let consensus = ConsensusSummary {
                mechanism: "Proof of Integrity Authority (PoIA — BFT Weighted ≥67%)".to_string(),
                total_weight,
                approved_weight,
                approval_percentage,
                required_threshold_pct: SUPERMAJORITY_THRESHOLD_PCT,
                approved_organizations: approved_orgs.len(),
                required_organizations: MIN_ORGS_QUORUM,
                accepted: false,
                votes,
            };

            AttackSimulationResult {
                attack_type: "COLLUSION_FORGED_BLOCK".to_string(),
                attack_title: "Internal Collusion Attack (Host Office + Faculty = 2/5 Nodes)".to_string(),
                attack_blocked: true,
                defense_mechanisms_triggered: vec![
                    "BFT Supermajority Threshold (≥ 66.7% Required)".to_string(),
                    "Cross-Institution Quorum (≥ 3 Independent Organizations Required)".to_string(),
                    "Cryptographic SHA-256 Audit by External Nodes".to_string(),
                    "Automatic Reputation & V-Credit Slashing".to_string(),
                ],
                explanation: format!(
                    "แม้ฝ่ายสอบภายในและคณะกรรมการคณะจะฮั้วกัน 2 หน่วยงาน แต่ได้เสียงเพียง {:.1}% (2 องค์กร) ซึ่งไม่ผ่านเกณฑ์ PoIA Supermajority (≥ 66.7% และ ≥ 3 องค์กรอิสระ) โดยมหาวิทยาลัยพันธมิตรและองค์กรตรวจสอบภายนอกตรวจพบค่า Hash ผิดปกติและปฏิเสธทันที พร้อมลงโทษ Slashing ลดน้ำหนักโหวตและยึด V-Credit ของ Node ที่ทุจริต",
                    approval_percentage
                ),
                consensus,
                slashed_nodes,
                updated_validators: validators.to_vec(),
            }
        }
        _ => {
            // Default: "WEIGHT_DOMINANCE_51"
            // Compromised Host University node tries to claim 60% voting power (>51%) to pass a fake block alone.
            for node in validators.iter_mut() {
                let is_attacker = node.id == "NODE-HOST";
                // Attacker tries to inject 60% weight, but protocol enforces 25% hard cap!
                let effective_weight = if is_attacker {
                    60.0_f64.min(MAX_WEIGHT_CAP_PCT)
                } else {
                    node.reputation_weight.clamp(0.0, MAX_WEIGHT_CAP_PCT)
                };
                total_weight += effective_weight;

                if is_attacker {
                    approved_weight += effective_weight;
                    approved_orgs.insert(node.organization.clone());

                    node.reputation_weight = (node.reputation_weight - 6.0).max(5.0);
                    node.v_credits = (node.v_credits - 30).max(0);
                    node.slashed_count += 1;
                    node.status = "SLASHED_PROBATION".to_string();
                    slashed_nodes.push(format!("{} (-6.0 weight, -30 V-Credit)", node.name));

                    votes.push(ConsensusVote {
                        node_id: node.id.clone(),
                        node_name: node.name.clone(),
                        organization: node.organization.clone(),
                        effective_weight,
                        approved: true,
                        reason: "ATTACK ATTEMPT: Claimed 60% weight -> CLAMPED to 25% Max Institutional Cap & SLASHED!".to_string(),
                        v_credit_reward: -30,
                    });
                } else {
                    node.v_credits += 5;
                    votes.push(ConsensusVote {
                        node_id: node.id.clone(),
                        node_name: node.name.clone(),
                        organization: node.organization.clone(),
                        effective_weight,
                        approved: false,
                        reason: "DEFENDED: Rejected tampered block & verified protocol weight-cap violation (+5 audit bounty)".to_string(),
                        v_credit_reward: 5,
                    });
                }
            }

            let approval_percentage = if total_weight > 0.0 {
                ((approved_weight / total_weight) * 100.0 * 100.0).round() / 100.0
            } else {
                0.0
            };

            let consensus = ConsensusSummary {
                mechanism: "Proof of Integrity Authority (PoIA — BFT Weighted ≥67%)".to_string(),
                total_weight,
                approved_weight,
                approval_percentage,
                required_threshold_pct: SUPERMAJORITY_THRESHOLD_PCT,
                approved_organizations: approved_orgs.len(),
                required_organizations: MIN_ORGS_QUORUM,
                accepted: false,
                votes,
            };

            AttackSimulationResult {
                attack_type: "WEIGHT_DOMINANCE_51".to_string(),
                attack_title: "51% Weight Dominance Attack (Compromised Host Node Claims 60% Power)".to_string(),
                attack_blocked: true,
                defense_mechanisms_triggered: vec![
                    "25% Hard Weight Cap per Institution (Clamped 60% → 25%)".to_string(),
                    "BFT Supermajority Threshold (≥ 66.7% Required)".to_string(),
                    "Multi-Organization Quorum (≥ 3 Organizations Required)".to_string(),
                    "Automatic Reputation & V-Credit Slashing".to_string(),
                ],
                explanation: format!(
                    "Node มหาวิทยาลัยเจ้าภาพพยายามยึดอำนาจโหวต 60% เพื่อบังคับผ่าน Block แก้คะแนนคนเดียว แต่โปรโตคอล PoIA บังคับเพดานน้ำหนักต่อหน่วยงานไม่เกิน 25% ทำให้เหลือเสียงจริงเพียง {:.1}% (1 องค์กร) และถูก 4 หน่วยงานอิสระปฏิเสธ พร้อมถูก Slashing ลดน้ำหนักและยึด 30 V-Credit ทันที",
                    approval_percentage
                ),
                consensus,
                slashed_nodes,
                updated_validators: validators.to_vec(),
            }
        }
    }
}
