package org.hemoglobird.game;

import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Paths;
import java.util.Scanner;

// Run the Android bindings under a local JVM with -Xcheck:jni.
public final class MobileSmoke {
    private static int tap(long game, int x, int y) {
        Native.input(game, Native.DOWN, x, y);
        return Native.input(game, Native.UP, x, y);
    }

    // A display refresh may advance one or two fixed simulation steps.
    private static void replay(byte[] pack, int step) throws Exception {
        long game = Native.open(pack, new byte[0], 1);
        assert game != 0;
        Native.resize(game, 288, 624, 32, 0);
        byte[] frame = new byte[960 * 512 * 4];
        assert tap(game, 80, 386) == 32;
        int points = 0, bites = 0;
        try (Scanner taps = new Scanner(Paths.get("tests/mobile/taps.txt"))) {
            int next = taps.nextInt();
            for (int tick = 0; tick <= 2000; tick += step) {
                if (tick == 420) Native.resize(game, 960, 512, 0, 58);
                if (tick == 600) Native.resize(game, 288, 624, 32, 0);
                int flags = Native.frame(game, 1 + (tick * 1000000000L + 119) / 120, frame);
                if ((flags & Native.POINT) != 0) {
                    points++;
                    assert (flags & Native.FLIGHT) != 0;
                    assert ((flags & Native.RUSH) != 0) == (points >= 10);
                }
                if ((flags & Native.BITE) != 0) {
                    bites++;
                    assert ((flags & Native.RUSH) != 0) == (bites >= 10);
                }
                if ((flags & Native.HIT) != 0) assert (flags & Native.FLIGHT) == 0;
                if (tick == 400) assert (Native.input(game, Native.BLUR, 0, 0) & Native.FLIGHT) == 0;
                if (tick == 450) assert tap(game, 480, 241) == (Native.SWOOSH | Native.FLIGHT);
                if (next < tick + step) {
                    assert (Native.input(game, Native.DOWN, 144, 266) & ~Native.RUSH) == (Native.WING | Native.FLIGHT);
                    Native.input(game, Native.UP, 144, 266);
                    next = taps.hasNextInt() ? taps.nextInt() : Integer.MAX_VALUE;
                }
            }
            assert next == Integer.MAX_VALUE;
        }
        assert Native.score(game) == 10 && points == 10 && bites == 10;
        Native.close(game);
        System.out.println("JNI replay at " + 120 / step + " Hz passed with 10 points");
    }

    public static void main(String[] args) throws Exception {
        byte[] pack = Files.readAllBytes(Paths.get(args[0]));
        long game = Native.open(pack, "v1 0 0 1 17 0 0 0 0\n".getBytes(StandardCharsets.UTF_8), 1);
        assert game != 0;
        int size = Native.resize(game, 288, 624, 32, 0);
        assert size == (288 << 16 | 624) : size;
        byte[] frame = new byte[288 * 624 * 4];
        assert Native.frame(game, 1, frame) == Native.IMAGE;
        assert (frame[0] & 255) == 27 && (frame[1] & 255) == 11 && (frame[2] & 255) == 48;
        Files.write(Paths.get(args[1]), frame);
        assert tap(game, 80, 386) == 32;
        assert (Native.input(game, Native.DOWN, 144, 266) & ~Native.RUSH) == (Native.WING | Native.FLIGHT);
        Native.input(game, Native.UP, 144, 266);
        Native.frame(game, 16666668L, frame);
        Native.input(game, Native.BLUR, 0, 0);
        Native.frame(game, 4000000000L, frame);
        assert Native.frame(game, 4200000000L, frame) == 0;
        assert tap(game, 144, 297) == (Native.SWOOSH | Native.FLIGHT);
        int flags = 0;
        for (int i = 1; i <= 40; i++) flags |= Native.frame(game, 4200000000L + i * 50000000L, frame);
        assert (flags & Native.SAVE) != 0 && (flags & 8) != 0;
        Files.write(Paths.get(args[2]), frame);
        assert (tap(game, 202, 450) & Native.SHARE) != 0;
        assert Native.score(game) == 0;
        byte[] saved = new byte[128];
        int n = Native.profile(game, saved);
        assert new String(saved, 0, n, StandardCharsets.UTF_8).equals("v1 0 0 2 17 0 0 0 0\n");
        Native.close(game);
        assert Native.frame(game, 1, frame) == 0;
        replay(pack, 2);
        replay(pack, 1);
        System.out.println("JNI passed touch, sound cues, pause, results, share and profile round-trip");
    }
}
