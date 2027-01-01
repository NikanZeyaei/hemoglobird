package org.hemoglobird.game;

import static org.junit.Assert.*;
import static org.robolectric.Shadows.shadowOf;

import android.content.Intent;
import android.content.SharedPreferences;
import android.graphics.Bitmap;
import android.graphics.Canvas;
import android.os.Looper;
import android.os.SystemClock;
import android.view.Choreographer;
import android.view.MotionEvent;
import android.view.View;
import android.view.ViewGroup;
import dev.bloodnative.tour.PlasmaActivity;
import java.time.Duration;
import java.util.function.BooleanSupplier;
import org.junit.Test;
import org.junit.runner.RunWith;
import org.robolectric.Robolectric;
import org.robolectric.RobolectricTestRunner;
import org.robolectric.android.controller.ActivityController;
import org.robolectric.annotation.Config;
import org.robolectric.annotation.GraphicsMode;
import org.robolectric.annotation.LooperMode;
import org.robolectric.shadows.ShadowChoreographer;

@RunWith(RobolectricTestRunner.class)
@Config(sdk = {28, 35, 36})
@GraphicsMode(GraphicsMode.Mode.NATIVE)
@LooperMode(LooperMode.Mode.PAUSED)
public class PlasmaTest {
    private static void tap(View view, int x, int y) {
        long time = SystemClock.uptimeMillis();
        for (int action : new int[]{MotionEvent.ACTION_DOWN, MotionEvent.ACTION_UP}) {
            MotionEvent event = MotionEvent.obtain(time, time, action, x, y, 0);
            assertTrue(view.dispatchTouchEvent(event));
            event.recycle();
        }
    }

    private static void await(String what, BooleanSupplier ready) throws Exception {
        for (int i = 0; i < 300; i++) {
            shadowOf(Looper.getMainLooper()).idleFor(Duration.ofMillis(16));
            if (ready.getAsBoolean()) return;
            Thread.sleep(5);
        }
        fail("Timed out waiting for " + what);
    }

    private static View game(View v) {
        if (v instanceof Choreographer.FrameCallback) return v;
        if (v instanceof ViewGroup) {
            ViewGroup group = (ViewGroup)v;
            for (int i = 0; i < group.getChildCount(); i++) {
                View found = game(group.getChildAt(i));
                if (found != null) return found;
            }
        }
        return null;
    }

    private static void size(View root, int w, int h) {
        // Plasma measures after Android lays out the host, then requests a pass for its children.
        for (int pass = 0; pass < 2; ++pass) {
            root.forceLayout();
            root.measure(View.MeasureSpec.makeMeasureSpec(w, View.MeasureSpec.EXACTLY),
                         View.MeasureSpec.makeMeasureSpec(h, View.MeasureSpec.EXACTLY));
            root.layout(0, 0, w, h);
        }
    }

    @SuppressWarnings("deprecation")
    @Test public void plasmaHostsGameAndHandlesItsEvents() throws Exception {
        ShadowChoreographer.setPaused(true);
        ShadowChoreographer.setFrameDelay(Duration.ofMillis(16));
        ActivityController<PlasmaActivity> controller = Robolectric.buildActivity(PlasmaActivity.class).setup();
        PlasmaActivity activity = controller.get();
        activity.onWindowFocusChanged(true);
        View root = ((ViewGroup)activity.findViewById(android.R.id.content)).getChildAt(0);
        SharedPreferences prefs = activity.getSharedPreferences("blood.storage", 0);
        size(root, 288, 624);
        await("Plasma to load storage and mount the game", () -> game(root) != null);
        View view = game(root);
        size(root, 288, 624);
        assertEquals(288, view.getWidth());
        assertEquals(624, view.getHeight());
        Choreographer.FrameCallback callback = (Choreographer.FrameCallback)view;
        callback.doFrame(1);
        Bitmap screen = Bitmap.createBitmap(288, 624, Bitmap.Config.ARGB_8888);
        view.draw(new Canvas(screen));
        assertEquals(0xff1b0b30, screen.getPixel(0, 0));
        assertEquals(0xff1b0b28, screen.getPixel(144, 623));
        tap(view, 258, 29);
        await("Blood storage.set", () -> prefs.getString("profile", "").startsWith("v1 1"));
        size(root, 288, 624);
        assertSame(view, game(root));
        tap(view, 258, 29);
        tap(view, 80, 386);
        tap(view, 144, 266);
        assertEquals(android.view.HapticFeedbackConstants.CLOCK_TICK, shadowOf(view).lastHapticFeedbackPerformed());
        controller.pause();
        controller.resume();
        activity.onWindowFocusChanged(true);
        size(root, 960, 512);
        assertEquals(960, view.getWidth());
        assertSame(view, game(root));
        size(root, 288, 624);
        callback.doFrame(4000000000L);
        tap(view, 144, 297);
        for (int i = 1; i <= 45; i++) callback.doFrame(4000000000L + i * 50000000L);
        await("score save", () -> prefs.getString("profile", "").equals("v1 0 0 1 0 0 0 0 0\n"));
        size(root, 288, 624);
        assertEquals(android.view.HapticFeedbackConstants.LONG_PRESS, shadowOf(view).lastHapticFeedbackPerformed());
        tap(view, 202, 450);
        shadowOf(Looper.getMainLooper()).idle();
        Intent chooser = shadowOf(activity).getNextStartedActivity();
        assertNotNull(chooser);
        assertEquals(Intent.ACTION_CHOOSER, chooser.getAction());
        Intent share = chooser.getParcelableExtra(Intent.EXTRA_INTENT);
        ReceiptCheck.verify(activity, share, view);
        assertEquals("I scored 0 in Hemoglobird! Can you beat it?", share.getStringExtra(Intent.EXTRA_TEXT));
        activity.onBackPressed();
        assertFalse(activity.isFinishing());
        activity.onBackPressed();
        assertTrue(activity.isFinishing());
        controller.pause().stop().destroy();

        ActivityController<PlasmaActivity> reopened = Robolectric.buildActivity(PlasmaActivity.class).setup();
        reopened.get().onWindowFocusChanged(true);
        View restored = ((ViewGroup)reopened.get().findViewById(android.R.id.content)).getChildAt(0);
        size(restored, 288, 624);
        await("Plasma to restore the saved run", () -> game(restored) != null);
        size(restored, 288, 624);
        tap(game(restored), 258, 29);
        await("mute change preserving the previous run",
            () -> prefs.getString("profile", "").equals("v1 1 0 1 0 0 0 0 0\n"));
        reopened.pause().stop().destroy();
    }
}
