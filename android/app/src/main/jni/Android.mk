LOCAL_PATH := $(call my-dir)
include $(CLEAR_VARS)
LOCAL_MODULE := mimi_preset_qr
LOCAL_SRC_FILES := preset.c quirc/lib/decode.c quirc/lib/identify.c quirc/lib/quirc.c quirc/lib/version_db.c
LOCAL_CFLAGS := -fvisibility=hidden
LOCAL_LDLIBS := -lm
LOCAL_LDFLAGS := -Wl,-z,max-page-size=16384
include $(BUILD_SHARED_LIBRARY)
