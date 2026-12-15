mod api;
mod blockchain;
mod consensus;
mod crypto;
mod models;
mod storage;

use std::net::SocketAddr;
use std::sync::{Arc, RwLock};

use tower_http::cors::{Any, CorsLayer};

use crate::api::build_router;
use crate::blockchain::ProctorChainState;

#[tokio::main]
async fn main() {
    let _ = dotenvy::dotenv();

    let pinata_enabled = std::env::var("PINATA_JWT")
        .map(|v| !v.trim().is_empty())
        .unwrap_or(false);

    let seeded_state = ProctorChainState::new_seeded();
    let total_blocks = seeded_state.chain.len();
    let total_validators = seeded_state.validators.len();

    let shared_state = Arc::new(RwLock::new(seeded_state));

    let cors = CorsLayer::new()
        .allow_origin(Any)
        .allow_methods(Any)
        .allow_headers(Any);

    let app = build_router(shared_state).layer(cors);

    let addr = SocketAddr::from(([127, 0, 0, 1], 3001));
    println!("============================================================");
    println!("  ProctorChain-AI — Rust Blockchain Core & PoIA Node");
    println!("  Listening on: http://{}", addr);
    println!("  Seeded Blocks: {} (Genesis #0 + 5 Exam Blocks)", total_blocks);
    println!("  Validator Nodes: {} (PoIA Weighted BFT >= 66.7%)", total_validators);
    println!(
        "  Off-Chain Cloud: {}",
        if pinata_enabled {
            "Pinata IPFS Cloud ENABLED (+ Local .enc Vault)"
        } else {
            "Local Encrypted Vault (set PINATA_JWT in backend/.env for Pinata IPFS Cloud)"
        }
    );
    println!("============================================================");

    let listener = tokio::net::TcpListener::bind(addr)
        .await
        .expect("Failed to bind port 3001");
    axum::serve(listener, app)
        .await
        .expect("Axum server error");
}
