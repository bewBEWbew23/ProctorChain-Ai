use std::sync::{Arc, RwLock};

use axum::{
    extract::State,
    http::StatusCode,
    response::IntoResponse,
    routing::{get, post},
    Json, Router,
};
use serde::Serialize;

use crate::blockchain::ProctorChainState;
use crate::models::{
    AttackSimulationRequest, Block, DecryptRequest, OffChainIpfsObject, RecruiterVerifyRequest,
    SubmitExamRequest, TamperRequest, ValidatorNode, VerificationReport,
};

pub type SharedState = Arc<RwLock<ProctorChainState>>;

#[derive(Serialize)]
struct OffChainDbSummary {
    record_id: String,
    student_id: String,
    student_name: String,
    course_code: String,
    exam_score: f64,
    ipfs_cid: String,
    ai_events_summary: String,
    aes_key_preview: String,
}

#[derive(Serialize)]
struct ChainOverviewResponse {
    blocks: Vec<Block>,
    validators: Vec<ValidatorNode>,
    verification: VerificationReport,
    ipfs_objects: Vec<OffChainIpfsObject>,
    university_db_records: Vec<OffChainDbSummary>,
}

pub fn build_router(state: SharedState) -> Router {
    Router::new()
        .route("/api/health", get(health))
        .route("/api/chain", get(get_chain))
        .route("/api/exams", post(submit_exam))
        .route("/api/verify", get(verify_chain))
        .route("/api/tamper", post(simulate_tamper))
        .route("/api/simulate-attack", post(simulate_attack))
        .route("/api/decrypt", post(decrypt_evidence))
        .route("/api/recruiter-verify", post(recruiter_verify))
        .route("/api/analytics", get(get_analytics))
        .route("/api/reset", post(reset_chain))
        .with_state(state)
}

async fn health() -> impl IntoResponse {
    Json(serde_json::json!({
        "status": "ok",
        "service": "ProctorChain-AI Rust Blockchain Node",
        "consensus": "Proof of Integrity Authority (PoIA)"
    }))
}

async fn get_chain(State(state): State<SharedState>) -> impl IntoResponse {
    let guard = state.read().expect("state lock poisoned");
    let verification = guard.verify_chain();
    let ipfs_objects: Vec<OffChainIpfsObject> = guard.ipfs_storage.values().cloned().collect();
    let university_db_records: Vec<OffChainDbSummary> = guard
        .university_db
        .values()
        .map(|r| OffChainDbSummary {
            record_id: r.record_id.clone(),
            student_id: r.student_id.clone(),
            student_name: r.student_name.clone(),
            course_code: r.course_code.clone(),
            exam_score: r.exam_score,
            ipfs_cid: r.ipfs_cid.clone(),
            ai_events_summary: r.ai_events_summary.clone(),
            aes_key_preview: format!("{}••••••••{}", &r.aes_256_key_hex[..8], &r.aes_256_key_hex[56..]),
        })
        .collect();

    Json(ChainOverviewResponse {
        blocks: guard.chain.clone(),
        validators: guard.validators.clone(),
        verification,
        ipfs_objects,
        university_db_records,
    })
}

async fn submit_exam(
    State(state): State<SharedState>,
    Json(payload): Json<SubmitExamRequest>,
) -> impl IntoResponse {
    let mut guard = state.write().expect("state lock poisoned");
    let result = guard.submit_exam(payload);
    let status = if result.accepted {
        StatusCode::CREATED
    } else {
        StatusCode::BAD_REQUEST
    };
    (status, Json(result))
}

async fn verify_chain(State(state): State<SharedState>) -> impl IntoResponse {
    let guard = state.read().expect("state lock poisoned");
    Json(guard.verify_chain())
}

async fn simulate_tamper(
    State(state): State<SharedState>,
    Json(payload): Json<TamperRequest>,
) -> impl IntoResponse {
    let mut guard = state.write().expect("state lock poisoned");
    match guard.simulate_tamper(payload) {
        Ok(report) => (StatusCode::OK, Json(serde_json::to_value(report).unwrap())),
        Err(err) => (
            StatusCode::BAD_REQUEST,
            Json(serde_json::json!({ "error": err })),
        ),
    }
}

async fn simulate_attack(
    State(state): State<SharedState>,
    Json(payload): Json<AttackSimulationRequest>,
) -> impl IntoResponse {
    let mut guard = state.write().expect("state lock poisoned");
    let res = guard.run_attack_simulation(payload);
    Json(res)
}

async fn decrypt_evidence(
    State(state): State<SharedState>,
    Json(payload): Json<DecryptRequest>,
) -> impl IntoResponse {
    let guard = state.read().expect("state lock poisoned");
    match guard.decrypt_evidence(payload) {
        Ok(res) => (StatusCode::OK, Json(serde_json::to_value(res).unwrap())),
        Err(err) => (
            StatusCode::BAD_REQUEST,
            Json(serde_json::json!({ "error": err })),
        ),
    }
}

async fn recruiter_verify(
    State(state): State<SharedState>,
    Json(payload): Json<RecruiterVerifyRequest>,
) -> impl IntoResponse {
    let mut guard = state.write().expect("state lock poisoned");
    let res = guard.recruiter_verify(payload);
    Json(res)
}

async fn get_analytics(State(state): State<SharedState>) -> impl IntoResponse {
    let guard = state.read().expect("state lock poisoned");
    Json(guard.analytics())
}

async fn reset_chain(State(state): State<SharedState>) -> impl IntoResponse {
    let mut guard = state.write().expect("state lock poisoned");
    *guard = ProctorChainState::new_seeded();
    Json(serde_json::json!({
        "reset": true,
        "total_blocks": guard.chain.len(),
        "message": "Restored clean 6-block seeded ProctorChain-AI state"
    }))
}
