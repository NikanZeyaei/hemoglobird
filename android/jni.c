// JNI for org.hemoglobird.game.Native over the C ABI in bridge/api.blood.
// All calls run on the UI thread. Java owns every array and Blood borrows it for one call.
#include <jni.h>
#include <stddef.h>
#include <stdint.h>

#include "Hemoglobird.h"

#define NATIVE(type, name) JNIEXPORT type JNICALL Java_org_hemoglobird_game_Native_##name

// An absent or oversized array reads as empty.
static uint8_t *borrow(JNIEnv *env, jbyteArray array, jsize limit, size_t *size) {
    jsize length = array ? (*env)->GetArrayLength(env, array) : 0;
    jbyte *bytes = length > 0 && length <= limit ? (*env)->GetByteArrayElements(env, array, NULL) : NULL;
    *size = bytes ? (size_t)length : 0;
    return (uint8_t *)bytes;
}

// `mode` 0 writes Blood's changes back to Java; JNI_ABORT drops them.
static void give_back(JNIEnv *env, jbyteArray array, uint8_t *bytes, jint mode) {
    if (bytes) (*env)->ReleaseByteArrayElements(env, array, (jbyte *)bytes, mode);
}

NATIVE(jlong, open)(JNIEnv *env, jclass type, jbyteArray pack, jbyteArray profile, jint seed) {
    (void)type;
    size_t pack_size, profile_size;
    uint8_t *data = borrow(env, pack, 16 << 20, &pack_size);
    uint8_t *saved = borrow(env, profile, 128, &profile_size);
    uint64_t game = hgb_open(data, pack_size, saved, profile_size, (uint32_t)seed);
    give_back(env, pack, data, JNI_ABORT);
    give_back(env, profile, saved, JNI_ABORT);
    return (jlong)game;
}

NATIVE(jint, resize)(JNIEnv *env, jclass type, jlong game, jint width, jint height, jint top, jint side) {
    (void)env, (void)type;
    return hgb_resize((uint64_t)game, width, height, top, side);
}

NATIVE(jint, input)(JNIEnv *env, jclass type, jlong game, jint kind, jint x, jint y) {
    (void)env, (void)type;
    return (jint)hgb_input((uint64_t)game, kind, x, y);
}

NATIVE(jint, score)(JNIEnv *env, jclass type, jlong game) {
    (void)env, (void)type;
    return hgb_score((uint64_t)game);
}

NATIVE(jint, profile)(JNIEnv *env, jclass type, jlong game, jbyteArray target) {
    (void)type;
    size_t size;
    uint8_t *bytes = borrow(env, target, INT32_MAX, &size);
    jint written = (jint)hgb_profile((uint64_t)game, bytes, size);
    give_back(env, target, bytes, 0);
    return written;
}

NATIVE(jint, frame)(JNIEnv *env, jclass type, jlong game, jlong time, jbyteArray target) {
    (void)type;
    size_t size;
    uint8_t *pixels = borrow(env, target, INT32_MAX, &size);
    uint32_t bits = hgb_frame((uint64_t)game, (uint64_t)time, pixels, size);
    // Bit 0 (mobile.IMAGE) says the pixels changed; otherwise skip the copy back.
    give_back(env, target, pixels, bits & 1 ? 0 : JNI_ABORT);
    return (jint)bits;
}

NATIVE(void, close)(JNIEnv *env, jclass type, jlong game) {
    (void)env, (void)type;
    hgb_close((uint64_t)game);
}
