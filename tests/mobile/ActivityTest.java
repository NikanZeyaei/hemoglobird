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
import java.time.Duration;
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
public class ActivityTest {
    private static void tap(View view, int x, int y) {
        long time = SystemClock.uptimeMillis();
        for (int action : new int[]{MotionEvent.ACTION_DOWN, MotionEvent.ACTION_UP}) {
            MotionEvent event = MotionEvent.obtain(time, time, action, x, y, 0);
            assertTrue(view.dispatchTouchEvent(event));
            event.recycle();
        }
    }

    @SuppressWarnings("deprecation")
    @Test public void tapPauseSaveAndShare() throws Exception {
        ShadowChoreographer.setPaused(true);
        ShadowChoreographer.setFrameDelay(Duration.ofMillis(16));
        ActivityController<GameActivity> controller = Robolectric.buildActivity(GameActivity.class).setup();
        GameActivity activity = controller.get();
        activity.onWindowFocusChanged(true);
        View view = ((ViewGroup)activity.findViewById(android.R.id.content)).getChildAt(0);
        SharedPreferences prefs = activity.getSharedPreferences("game", 0);
        shadowOf(Looper.getMainLooper()).idleFor(Duration.ofMillis(50));
        view.layout(0, 0, 288, 624);
        Choreographer.FrameCallback callback = (Choreographer.FrameCallback)view;
        callback.doFrame(1);
        Bitmap screen = Bitmap.createBitmap(288, 624, Bitmap.Config.ARGB_8888);
        view.draw(new Canvas(screen));
        assertEquals(0xff1b0b30, screen.getPixel(0, 0));
        assertEquals(0xff1b0b28, screen.getPixel(144, 623));

        tap(view, 258, 29);
        assertTrue(prefs.getString("profile", "").startsWith("v1 1"));
        tap(view, 258, 29);
        tap(view, 80, 386);
        tap(view, 144, 266);
        assertEquals(android.view.HapticFeedbackConstants.CLOCK_TICK, shadowOf(view).lastHapticFeedbackPerformed());
        callback.doFrame(16666668L);
        controller.pause();
        controller.resume();
        activity.onWindowFocusChanged(true);
        view.layout(0, 0, 288, 624);
        callback.doFrame(4000000000L);
        tap(view, 144, 297);
        for (int i = 1; i <= 45; i++) callback.doFrame(4000000000L + i * 50000000L);
        assertEquals("v1 0 0 1 0 0 0 0 0\n", prefs.getString("profile", ""));
        assertEquals(android.view.HapticFeedbackConstants.LONG_PRESS, shadowOf(view).lastHapticFeedbackPerformed());
        tap(view, 202, 450);
        Intent chooser = shadowOf(activity).getNextStartedActivity();
        assertNotNull(chooser);
        assertEquals(Intent.ACTION_CHOOSER, chooser.getAction());
        Intent share = chooser.getParcelableExtra(Intent.EXTRA_INTENT);
        ReceiptCheck.verify(activity, share, view);
        assertTrue(share.getStringExtra(Intent.EXTRA_TEXT).contains("scored 0"));
        controller.pause().stop().destroy();
    }
}
