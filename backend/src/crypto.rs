use aes_gcm::{
    aead::{Aead, KeyInit},
    Aes256Gcm, Nonce,
};
use rand::RngCore;
use sha2::{Digest, Sha256};

/// Compute SHA-256 hash of a UTF-8 string and return lowercase hex string.
pub fn sha256_hex(input: &str) -> String {
    let mut hasher = Sha256::new();
    hasher.update(input.as_bytes());
    hex::encode(hasher.finalize())
}

/// Hash a student ID with a campus salt for PDPA privacy (On-Chain anonymized identity).
pub fn hash_student_id(student_id: &str) -> String {
    let normalized = student_id.trim().to_uppercase();
    sha256_hex(&format!("PROCTORCHAIN_PDPA_SALT::{}", normalized))
}

/// Hash an exam score payload deterministically so any DB tampering is detectable.
pub fn hash_exam_score(student_id: &str, course_code: &str, exam_score: f64, timestamp: &str) -> String {
    let payload = format!(
        "{}|{}|{:.2}|{}",
        student_id.trim().to_uppercase(),
        course_code.trim().to_uppercase(),
        exam_score,
        timestamp
    );
    sha256_hex(&payload)
}

/// Encrypted IPFS package result (ciphertext + nonce stay on IPFS, key stays in University DB).
pub struct EncryptedPackage {
    pub ciphertext_hex: String,
    pub nonce_hex: String,
    pub aes_key_hex: String,
    pub plaintext_hash: String,
    pub ipfs_cid: String,
}

/// Encrypt off-chain evidence (webcam clip metadata / AI proctoring log) with AES-256-GCM.
pub fn encrypt_evidence_aes256(plaintext: &str) -> Result<EncryptedPackage, String> {
    let mut key_bytes = [0u8; 32]; // 256-bit key
    let mut nonce_bytes = [0u8; 12]; // 96-bit GCM nonce
    rand::thread_rng().fill_bytes(&mut key_bytes);
    rand::thread_rng().fill_bytes(&mut nonce_bytes);

    let cipher = Aes256Gcm::new_from_slice(&key_bytes)
        .map_err(|e| format!("AES-256 init error: {}", e))?;
    let nonce = Nonce::from_slice(&nonce_bytes);

    let ciphertext = cipher
        .encrypt(nonce, plaintext.as_bytes())
        .map_err(|e| format!("AES-256 encryption failed: {}", e))?;

    let ciphertext_hex = hex::encode(&ciphertext);
    let nonce_hex = hex::encode(nonce_bytes);
    let aes_key_hex = hex::encode(key_bytes);
    let plaintext_hash = sha256_hex(plaintext);

    // Deterministic IPFS-like Content Identifier derived from encrypted payload
    let cid_digest = sha256_hex(&format!("{}:{}", nonce_hex, ciphertext_hex));
    let ipfs_cid = format!("QmPc{}", &cid_digest[..42]);

    Ok(EncryptedPackage {
        ciphertext_hex,
        nonce_hex,
        aes_key_hex,
        plaintext_hash,
        ipfs_cid,
    })
}

/// Decrypt off-chain IPFS evidence using the AES-256 key retrieved from University DB.
pub fn decrypt_evidence_aes256(
    ciphertext_hex: &str,
    nonce_hex: &str,
    aes_key_hex: &str,
) -> Result<String, String> {
    let key_bytes = hex::decode(aes_key_hex).map_err(|_| "Invalid AES key hex".to_string())?;
    let nonce_bytes = hex::decode(nonce_hex).map_err(|_| "Invalid nonce hex".to_string())?;
    let ciphertext = hex::decode(ciphertext_hex).map_err(|_| "Invalid ciphertext hex".to_string())?;

    if key_bytes.len() != 32 {
        return Err("AES-256 key must be 32 bytes".to_string());
    }
    if nonce_bytes.len() != 12 {
        return Err("AES-GCM nonce must be 12 bytes".to_string());
    }

    let cipher = Aes256Gcm::new_from_slice(&key_bytes)
        .map_err(|e| format!("AES-256 init error: {}", e))?;
    let nonce = Nonce::from_slice(&nonce_bytes);

    let plaintext = cipher
        .decrypt(nonce, ciphertext.as_ref())
        .map_err(|_| "AES-256 decryption failed (ciphertext or key tampered!)".to_string())?;

    String::from_utf8(plaintext).map_err(|_| "Decrypted bytes are not valid UTF-8".to_string())
}
