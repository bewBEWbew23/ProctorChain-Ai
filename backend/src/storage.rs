use std::fs;
use std::path::PathBuf;

use serde::Deserialize;

use crate::crypto::sha256_hex;

pub struct StoredEncryptedObject {
    pub cid: String,
    pub storage_provider: String,
    pub gateway_url: Option<String>,
    pub local_file_path: String,
}

#[derive(Deserialize)]
struct PinataPinResponse {
    #[serde(rename = "IpfsHash")]
    ipfs_hash: String,
}

fn storage_dir() -> PathBuf {
    let dir = PathBuf::from("offchain_storage");
    let _ = fs::create_dir_all(&dir);
    dir
}

/// Persist AES-256-GCM encrypted evidence locally as a real `.enc` file,
/// and if `PINATA_JWT` is configured in `.env`, also pin it directly to Pinata IPFS Cloud.
pub async fn store_encrypted_evidence(
    record_id: &str,
    nonce_hex: &str,
    ciphertext_hex: &str,
) -> StoredEncryptedObject {
    let payload_text = format!(
        "PROCTORCHAIN_AES256GCM_V1\nNONCE:{}\nCIPHERTEXT:{}\n",
        nonce_hex, ciphertext_hex
    );
    let payload_bytes = payload_text.as_bytes().to_vec();

    // Deterministic fallback CID if Pinata is not configured or offline
    let cid_digest = sha256_hex(&format!("{}:{}", nonce_hex, ciphertext_hex));
    let mut cid = format!("QmPc{}", &cid_digest[..42]);
    let mut storage_provider = "Local Encrypted Off-Chain Vault (backend/offchain_storage/)".to_string();
    let mut gateway_url: Option<String> = None;

    // Try Pinata IPFS Cloud if PINATA_JWT is set
    if let Ok(jwt) = std::env::var("PINATA_JWT") {
        let jwt = jwt.trim().to_string();
        if !jwt.is_empty() {
            match upload_to_pinata(&jwt, record_id, payload_bytes.clone()).await {
                Ok(pinata_cid) => {
                    cid = pinata_cid.clone();
                    storage_provider = "Pinata IPFS Cloud (AES-256-GCM Encrypted)".to_string();
                    gateway_url = Some(format!("https://gateway.pinata.cloud/ipfs/{}", pinata_cid));
                    println!("[Off-Chain Cloud] Pinned encrypted evidence {} -> Pinata IPFS CID: {}", record_id, cid);
                }
                Err(err) => {
                    eprintln!(
                        "[Off-Chain Cloud] Pinata upload fallback to local vault for {}: {}",
                        record_id, err
                    );
                }
            }
        }
    }

    // Always write real `.enc` ciphertext file on disk so committee can audit/inspect locally
    let dir = storage_dir();
    let file_path = dir.join(format!("{}.enc", cid));
    let _ = fs::write(&file_path, &payload_bytes);

    StoredEncryptedObject {
        cid,
        storage_provider,
        gateway_url,
        local_file_path: file_path.to_string_lossy().to_string(),
    }
}

async fn upload_to_pinata(
    jwt: &str,
    record_id: &str,
    file_bytes: Vec<u8>,
) -> Result<String, String> {
    let client = reqwest::Client::builder()
        .timeout(std::time::Duration::from_secs(20))
        .build()
        .map_err(|e| format!("HTTP client error: {}", e))?;

    let part = reqwest::multipart::Part::bytes(file_bytes)
        .file_name(format!("{}_evidence.enc", record_id))
        .mime_str("application/octet-stream")
        .map_err(|e| format!("Multipart mime error: {}", e))?;

    let metadata_json = serde_json::json!({
        "name": format!("ProctorChain-{}-EncryptedEvidence", record_id),
        "keyvalues": {
            "project": "ProctorChain-AI",
            "encryption": "AES-256-GCM",
            "pdpa": "encrypted-offchain"
        }
    })
    .to_string();

    let form = reqwest::multipart::Form::new()
        .part("file", part)
        .text("pinataMetadata", metadata_json);

    let resp = client
        .post("https://api.pinata.cloud/pinning/pinFileToIPFS")
        .bearer_auth(jwt)
        .multipart(form)
        .send()
        .await
        .map_err(|e| format!("Pinata request failed: {}", e))?;

    if !resp.status().is_success() {
        let status = resp.status();
        let body = resp.text().await.unwrap_or_default();
        return Err(format!("Pinata HTTP {}: {}", status, body));
    }

    let parsed: PinataPinResponse = resp
        .json()
        .await
        .map_err(|e| format!("Invalid Pinata JSON: {}", e))?;

    Ok(parsed.ipfs_hash)
}
