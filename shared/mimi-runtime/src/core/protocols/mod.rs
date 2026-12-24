//! Wire protocols for mimi's built-in translation providers.

pub mod endpoint;
pub mod openai_error;
pub mod realtime;
pub mod recognition;
pub mod translation;

#[cfg(test)]
mod translation_contract_tests;
