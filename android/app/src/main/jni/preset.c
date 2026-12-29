#include <jni.h>
#include "quirc/lib/quirc.h"

// Match the Build 25 wire format. Never return a partial C string.
JNIEXPORT jbyteArray JNICALL
Java_app_yuxino_mimi_android_presets_PresetQr_decode(
        JNIEnv *env, jobject self, jint width, jint height, jbyteArray gray) {
    if (!gray || width < 21 || height < 21 || width > 2048 || height > 2048 ||
        (*env)->GetArrayLength(env, gray) != width * height) return NULL;
    struct quirc *q = quirc_new();
    if (!q) return NULL;
    jbyteArray result = NULL;
    if (quirc_resize(q, width, height)) goto done;
    uint8_t *pixels = quirc_begin(q, NULL, NULL);
    if (!pixels) goto done;
    (*env)->GetByteArrayRegion(env, gray, 0, width * height, (jbyte *)pixels);
    if ((*env)->ExceptionCheck(env)) goto done;
    quirc_end(q);
    if (quirc_count(q) != 1) goto done;
    struct quirc_code code = {0};
    struct quirc_data data = {0};
    quirc_extract(q, 0, &code);
    if (quirc_decode(&code, &data) != QUIRC_SUCCESS || data.eci != 0 ||
        data.data_type != QUIRC_DATA_TYPE_BYTE || data.payload_len < 1 ||
        data.payload_len > 32) goto done;
    for (int i = 0; i < data.payload_len; ++i) {
        if (data.payload[i] < 0x20 || data.payload[i] > 0x7e) goto done;
    }
    result = (*env)->NewByteArray(env, data.payload_len);
    if (result) (*env)->SetByteArrayRegion(env, result, 0, data.payload_len, (jbyte *)data.payload);
done:
    quirc_destroy(q);
    return result;
}
