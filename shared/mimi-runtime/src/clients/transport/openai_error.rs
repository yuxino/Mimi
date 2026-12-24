//! Read only a bounded error envelope, preserving the HTTP status on partial,
//! oversized, invalid or stalled bodies. No body crosses the client boundary.
use crate::core::protocols::openai_error::{Rejection, MAX_ERROR_BYTES};
use std::time::Duration;

pub(crate) async fn http_rejection(mut response: reqwest::Response) -> Option<Rejection> {
    let status = response.status().as_u16();
    if !matches!(status, 400 | 403 | 404 | 429)
        || response
            .content_length()
            .is_some_and(|size| size > MAX_ERROR_BYTES as u64)
    {
        return Rejection::http(status, &[]);
    }
    let body = tokio::time::timeout(Duration::from_millis(500), async {
        let mut bytes = Vec::new();
        while let Some(chunk) = response.chunk().await.ok()? {
            if chunk.len() > MAX_ERROR_BYTES - bytes.len() {
                return None;
            }
            bytes.extend_from_slice(&chunk);
        }
        Some(bytes)
    })
    .await
    .ok()
    .flatten();
    Rejection::http(status, body.as_deref().unwrap_or_default())
}
