// One resident CPU worker per capture source. Only framed replies go to stdout.
#include "whisper.h"
#include <array>
#include <cmath>
#include <cstdint>
#include <cstdio>
#include <cstring>
#include <limits>
#include <memory>
#include <string>
#include <vector>

namespace {
constexpr uint32_t frame_bytes = 512 * 2;
constexpr uint32_t max_pcm_bytes = 12 * WHISPER_SAMPLE_RATE * 2 + frame_bytes;
constexpr uint32_t max_text_bytes = 4096;
using Word = std::array<unsigned char, 4>;

Word little_endian(uint32_t n) {
    return {uint8_t(n), uint8_t(n >> 8), uint8_t(n >> 16), uint8_t(n >> 24)};
}

bool reply(const void *data = nullptr, uint32_t size = 0) {
    auto header = little_endian(size);
    return std::fwrite(header.data(), 1, 4, stdout) == 4 &&
           (!size || std::fwrite(data, 1, size, stdout) == size) &&
           std::fflush(stdout) == 0;
}

bool detect(whisper_vad_context *ctx, const std::vector<float> &pcm) {
    if (!whisper_vad_detect_speech_no_reset(ctx, pcm.data(), int(pcm.size())) ||
        whisper_vad_n_probs(ctx) != 1) return false;
    const float p = *whisper_vad_probs(ctx);
    if (!std::isfinite(p) || p < 0 || p > 1) return false;
    static_assert(sizeof(float) == 4 && std::numeric_limits<float>::is_iec559);
    uint32_t bits;
    std::memcpy(&bits, &p, sizeof(bits));
    auto body = little_endian(bits);
    return reply(body.data(), 4);
}

// A truncated token sequence must never produce a malformed text frame.
bool valid_utf8(const std::string &text) {
    size_t i = 0;
    while (i < text.size()) {
        const uint8_t first = text[i++];
        if (first < 0x80) continue;
        if (first < 0xc2 || first > 0xf4) return false;
        const size_t extra = first < 0xe0 ? 1 : first < 0xf0 ? 2 : 3;
        if (i + extra > text.size()) return false;
        const uint8_t second = text[i];
        if ((first == 0xe0 && second < 0xa0) || (first == 0xed && second >= 0xa0) ||
            (first == 0xf0 && second < 0x90) || (first == 0xf4 && second >= 0x90)) return false;
        for (size_t j = 0; j < extra; ++j) {
            if ((text[i++] & 0xc0) != 0x80) return false;
        }
    }
    return true;
}

bool transcribe(whisper_context *ctx, const std::vector<float> &pcm) {
    // Keep the same greedy fallback and beam width as the resident benchmark.
    auto p = whisper_full_default_params(WHISPER_SAMPLING_GREEDY);
    p.strategy = WHISPER_SAMPLING_BEAM_SEARCH;
    p.beam_search.beam_size =
        whisper_full_default_params(WHISPER_SAMPLING_BEAM_SEARCH).beam_search.beam_size;
    p.n_threads = 4;
    p.language = "en";
    p.translate = false;
    p.no_context = true;
    p.print_realtime = p.print_progress = p.print_special = p.print_timestamps = false;
    if (whisper_full(ctx, p, pcm.data(), int(pcm.size())) != 0) return false;
    std::string text;
    const int count = whisper_full_n_segments(ctx);
    for (int i = 0; i < count; ++i) {
        if (i) text += '\n';
        text += whisper_full_get_segment_text(ctx, i);
        if (text.size() > max_text_bytes) return false;
    }
    return valid_utf8(text) && reply(text.data(), uint32_t(text.size()));
}

bool serve(whisper_context *asr, whisper_vad_context *vad) {
    if (!reply("READY", 5)) return false;
    for (;;) {
        const int op = std::fgetc(stdin);
        if (op == EOF) return std::feof(stdin) && !std::ferror(stdin);
        Word b;
        if (std::fread(b.data(), 1, 4, stdin) != 4) return false;
        const uint32_t size = b[0] | (uint32_t(b[1]) << 8) |
                              (uint32_t(b[2]) << 16) | (uint32_t(b[3]) << 24);
        if (op == 'R' && size == 0) {
            whisper_vad_reset_state(vad);
            if (!reply()) return false;
            continue;
        }
        if (!((op == 'V' && size == frame_bytes) ||
              (op == 'A' && size && size <= max_pcm_bytes && size % 2 == 0))) return false;
        std::vector<unsigned char> raw(size);
        if (std::fread(raw.data(), 1, size, stdin) != size) return false;
        std::vector<float> pcm(size / 2);
        for (size_t i = 0; i < pcm.size(); ++i) {
            const int sample = raw[2*i] | (int(raw[2*i + 1]) << 8);
            pcm[i] = (sample < 32768 ? sample : sample - 65536) / 32768.0f;
        }
        if (!(op == 'V' ? detect(vad, pcm) : transcribe(asr, pcm))) return false;
    }
}
} // namespace

int main(int argc, char **argv) {
    if (argc != 2 || !argv[1][0]) return 2;
    whisper_log_set([](ggml_log_level, const char *, void *) {}, nullptr);
    const std::string dir(argv[1]);
    auto cp = whisper_context_default_params();
    cp.use_gpu = false;
    std::unique_ptr<whisper_context, decltype(&whisper_free)> asr(
        whisper_init_from_file_with_params((dir + "/ggml-base-q5_1.bin").c_str(), cp),
        whisper_free);
    if (!asr) return 3;
    auto vp = whisper_vad_default_context_params();
    vp.use_gpu = false;
    vp.n_threads = 1;
    std::unique_ptr<whisper_vad_context, decltype(&whisper_vad_free)> vad(
        whisper_vad_init_from_file_with_params((dir + "/ggml-silero-v6.2.0.bin").c_str(), vp),
        whisper_vad_free);
    if (!vad) return 3;
    return serve(asr.get(), vad.get()) ? 0 : 4;
}
