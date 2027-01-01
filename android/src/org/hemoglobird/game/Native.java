package org.hemoglobird.game;

// All calls run on the creating thread. The Blood side owns the session and canvas.
final class Native {
    static { System.loadLibrary("hemoglobird"); }

    static final int IMAGE = 1, SAVE = 64, SHARE = 128, EXIT = 256, MUTED = 512;
    static final int WING = 2, POINT = 4, HIT = 8, DIE = 16, SWOOSH = 32, BITE = 1024;
    static final int FLIGHT = 2048, RUSH = 4096;
    static final int BLUR = 0, DOWN = 1, UP = 2, DRAG = 3, CANCEL = 4, BACK = 5;

    static native long open(byte[] pack, byte[] profile, int seed);
    static native int resize(long game, int width, int height, int top, int side);
    static native int input(long game, int kind, int x, int y);
    static native int frame(long game, long nanos, byte[] target);
    static native int score(long game);
    static native int profile(long game, byte[] target);
    static native void close(long game);
}
