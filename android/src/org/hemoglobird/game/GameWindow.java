package org.hemoglobird.game;

import android.app.Activity;
import android.content.ClipData;
import android.content.Intent;
import android.graphics.Bitmap;
import android.graphics.Canvas;
import android.graphics.Paint;
import android.graphics.Rect;
import android.media.AudioAttributes;
import android.media.AudioManager;
import android.media.MediaPlayer;
import android.media.SoundPool;
import android.net.Uri;
import android.os.Build;
import android.view.Choreographer;
import android.view.DisplayCutout;
import android.view.HapticFeedbackConstants;
import android.view.KeyEvent;
import android.view.MotionEvent;
import android.view.View;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.window.OnBackInvokedDispatcher;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.nio.ByteBuffer;
import java.nio.charset.StandardCharsets;
import java.util.function.Consumer;
import java.util.function.IntConsumer;

public final class GameWindow {
    private static final int SKY = 0xff1b0b30;
    private static final int[] CUES = {Native.WING, Native.POINT, Native.HIT, Native.DIE, Native.SWOOSH, Native.BITE};
    private final Activity activity;
    private GameView game;
    private boolean resumed, focused;

    public GameWindow(Activity activity) {
        this.activity = activity;
        activity.setVolumeControlStream(AudioManager.STREAM_MUSIC);
        if (Build.VERSION.SDK_INT >= 33) {
            activity.getOnBackInvokedDispatcher().registerOnBackInvokedCallback(
                OnBackInvokedDispatcher.PRIORITY_DEFAULT, this::back);
        }
    }

    public View mount(String profile, Consumer<String> save, IntConsumer share) {
        release();
        game = new GameView(profile, save, share);
        return game;
    }

    public void back() {
        if (game == null || (game.send(Native.BACK, 0, 0) & Native.EXIT) != 0) activity.finish();
    }

    public void shareReceipt(String text) {
        Intent share = new Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_TEXT, text);
        if (game != null && game.image != null) {
            try {
                Uri image = ReceiptProvider.create(activity, game.image);
                share.setType("image/png").putExtra(Intent.EXTRA_STREAM, image);
                share.setClipData(ClipData.newRawUri("Night Receipt", image));
                share.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
            } catch (IOException | SecurityException ignored) {
                // A full or unavailable cache still permits sending the score as text.
            }
        }
        activity.startActivity(Intent.createChooser(share, "Share Night Receipt"));
    }

    @SuppressWarnings("deprecation")
    private void immersive() {
        if (Build.VERSION.SDK_INT >= 30) {
            activity.getWindow().setDecorFitsSystemWindows(false);
            WindowInsetsController bar = activity.getWindow().getInsetsController();
            if (bar != null) {
                bar.setSystemBarsBehavior(WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
                bar.hide(WindowInsets.Type.systemBars());
            }
        } else {
            activity.getWindow().getDecorView().setSystemUiVisibility(
                View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY | View.SYSTEM_UI_FLAG_LAYOUT_STABLE |
                View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN |
                View.SYSTEM_UI_FLAG_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION);
        }
    }

    public void resume() {
        resumed = true;
        focused = activity.hasWindowFocus();
        immersive();
        if (game != null) game.setRunning(focused);
    }

    public void focus(boolean focused) {
        this.focused = focused;
        if (focused) immersive();
        if (game != null) game.setRunning(resumed && focused);
    }

    public void pause() {
        resumed = false;
        if (game != null) game.setRunning(false);
    }

    public void release() {
        if (game != null) game.release();
        game = null;
    }

    private byte[] loadPack() {
        try (InputStream stream = activity.getAssets().open("game.pack")) {
            ByteArrayOutputStream out = new ByteArrayOutputStream(3145728);
            byte[] chunk = new byte[32768];
            int n;
            while ((n = stream.read(chunk)) != -1) out.write(chunk, 0, n);
            return out.toByteArray();
        } catch (IOException e) {
            throw new IllegalStateException("Cannot read game.pack", e);
        }
    }

    private final class GameView extends View implements Choreographer.FrameCallback {
        private final Consumer<String> save;
        private final IntConsumer share;
        private final byte[] saved = new byte[128];
        private final Rect screen = new Rect();
        private final Paint paint = new Paint(0);
        private final Choreographer clock = Choreographer.getInstance();
        private final SoundPool sounds;
        private final int[] clips = new int[8];
        private final boolean[] ready = new boolean[8];
        private MediaPlayer music;
        private boolean playing;
        private long handle;
        private int top, side, pointer = -1;
        private boolean running, muted, blueFirst;
        private Bitmap image;
        private ByteBuffer pixels;

        GameView(String profile, Consumer<String> save, IntConsumer share) {
            super(activity);
            this.save = save;
            this.share = share;
            byte[] settings = profile.getBytes(StandardCharsets.UTF_8);
            handle = Native.open(loadPack(), settings, (int)System.nanoTime());
            if (handle == 0) throw new IllegalStateException("Blood could not initialize the game");
            setBackgroundColor(SKY);
            setFocusableInTouchMode(true);
            paint.setFilterBitmap(false);
            sounds = new SoundPool.Builder().setMaxStreams(10)
                .setAudioAttributes(new AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_GAME)
                    .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION).build()).build();
            sounds.setOnLoadCompleteListener((pool, id, status) -> {
                for (int i = 0; i < clips.length; i++) if (id == clips[i]) ready[i] = status == 0;
            });
            int[] ids = {R.raw.wing, R.raw.point, R.raw.hit, R.raw.die, R.raw.swoosh, R.raw.bite,
                         R.raw.rush, R.raw.snap};
            for (int i = 0; i < ids.length; i++) clips[i] = sounds.load(getContext(), ids[i], 1);
            int track = getResources().getIdentifier("afterdark", "raw", activity.getPackageName());
            if (track != 0) {
                music = MediaPlayer.create(activity, track);
                if (music != null) {
                    music.setLooping(true);
                    music.setVolume(.32f, .32f);
                    music.setOnErrorListener((player, what, extra) -> {
                        player.release();
                        music = null;
                        return true;
                    });
                }
            }
        }

        @Override protected void onAttachedToWindow() {
            super.onAttachedToWindow();
            requestApplyInsets();
            setRunning(resumed && focused);
        }

        @Override protected void onDetachedFromWindow() {
            setRunning(false);
            super.onDetachedFromWindow();
        }

        @Override public WindowInsets onApplyWindowInsets(WindowInsets insets) {
            DisplayCutout cutout = insets.getDisplayCutout();
            top = cutout == null ? 0 : cutout.getSafeInsetTop();
            side = cutout == null ? 0 : Math.max(cutout.getSafeInsetLeft(), cutout.getSafeInsetRight());
            resize();
            return insets;
        }

        @Override protected void onSizeChanged(int w, int h, int oldW, int oldH) { resize(); }

        private void resize() {
            if (getWidth() < 1 || getHeight() < 1 || handle == 0) return;
            screen.set(0, 0, getWidth(), getHeight());
            pointer = -1;
            int size = Native.resize(handle, getWidth(), getHeight(), top, side);
            int width = size >>> 16, height = size & 65535;
            if (width == 0 || height == 0) return;
            if (image == null || image.getWidth() != width || image.getHeight() != height) {
                image = Bitmap.createBitmap(width, height, Bitmap.Config.ARGB_8888);
                pixels = ByteBuffer.allocate(width * height * 4);
                // copyPixelsFromBuffer uses the platform's native channel order.
                // Probe once so RGBA devices can keep the direct copy path.
                image.eraseColor(SKY);
                image.copyPixelsToBuffer(pixels);
                blueFirst = (pixels.get(0) & 255) == (SKY & 255);
                pixels.rewind();
            }
        }

        void setRunning(boolean run) {
            if (running == run || handle == 0) return;
            running = run;
            if (run) {
                clock.postFrameCallback(this);
            } else {
                clock.removeFrameCallback(this);
                pointer = -1;
                send(Native.BLUR, 0, 0);
                sounds.autoPause();
            }
        }

        void release() {
            setRunning(false);
            if (music != null) music.release();
            sounds.release();
            Native.close(handle);
            handle = 0;
        }

        @Override public void doFrame(long nanos) {
            if (!running) return;
            if (image != null) {
                byte[] rgba = pixels.array();
                int flags = Native.frame(handle, nanos, rgba);
                if ((flags & Native.IMAGE) != 0) {
                    if (blueFirst) {
                        for (int i = 0; i < rgba.length; i += 4) {
                            byte red = rgba[i];
                            rgba[i] = rgba[i + 2];
                            rgba[i + 2] = red;
                        }
                    }
                    pixels.rewind();
                    image.copyPixelsFromBuffer(pixels);
                    invalidate();
                }
                requests(flags);
            }
            clock.postFrameCallback(this);
        }

        @Override protected void onDraw(Canvas canvas) {
            if (image != null) canvas.drawBitmap(image, null, screen, paint);
        }

        int send(int action, int x, int y) {
            int flags = Native.input(handle, action, x, y);
            requests(flags);
            return flags;
        }

        private void requests(int flags) {
            boolean off = (flags & Native.MUTED) != 0;
            if (off && !muted) sounds.autoPause();
            muted = off;
            boolean flight = (flags & Native.FLIGHT) != 0;
            boolean hit = (flags & Native.HIT) != 0;
            boolean playMusic = running && !off && flight;
            if (music != null && playMusic != playing) {
                if (playMusic) music.start();
                else music.pause();
                playing = playMusic;
            }
            if (music != null && hit) music.seekTo(0);
            if (running && !off) {
                // Use the system feedback policy, including the user's touch vibration setting.
                if (hit) performHapticFeedback(HapticFeedbackConstants.LONG_PRESS);
                else if (flight && (flags & Native.POINT) != 0)
                    performHapticFeedback(HapticFeedbackConstants.KEYBOARD_TAP);
                else if (flight && (flags & Native.WING) != 0)
                    performHapticFeedback(HapticFeedbackConstants.CLOCK_TICK);
                for (int i = 0; i < CUES.length; i++) {
                    if ((flags & CUES[i]) == 0) continue;
                    int clip = i;
                    if ((flags & Native.RUSH) != 0) {
                        if (CUES[i] == Native.POINT && ready[6]) clip = 6;
                        if (CUES[i] == Native.BITE && ready[7]) clip = 7;
                    }
                    if (ready[clip]) sounds.play(clips[clip], .65f, .65f, 1, 0, 1f);
                }
            }
            if ((flags & Native.SAVE) != 0) {
                int n = Native.profile(handle, saved);
                if (n > 0) save.accept(new String(saved, 0, n, StandardCharsets.UTF_8));
            }
            if ((flags & Native.SHARE) != 0) share.accept(Native.score(handle));
        }

        @Override public boolean onTouchEvent(MotionEvent event) {
            int action = event.getActionMasked();
            if (action == MotionEvent.ACTION_CANCEL) {
                pointer = -1;
                send(Native.CANCEL, 0, 0);
                return true;
            }
            if (action == MotionEvent.ACTION_DOWN) pointer = event.getPointerId(0);
            if (pointer == -1 || event.getPointerId(event.getActionIndex()) != pointer) return true;
            int index = event.findPointerIndex(pointer);
            if (index < 0) return true;
            int x = (int)event.getX(index), y = (int)event.getY(index);
            if (action == MotionEvent.ACTION_DOWN) send(Native.DOWN, x, y);
            else if (action == MotionEvent.ACTION_MOVE) send(Native.DRAG, x, y);
            else if (action == MotionEvent.ACTION_UP || action == MotionEvent.ACTION_POINTER_UP) {
                send(Native.UP, x, y);
                pointer = -1;
            }
            return true;
        }

        @Override public boolean onKeyDown(int code, KeyEvent event) {
            if (code == KeyEvent.KEYCODE_SPACE || code == KeyEvent.KEYCODE_DPAD_UP) {
                if (event.getRepeatCount() == 0) {
                    send(Native.DOWN, getWidth()/2, getHeight()/2);
                    send(Native.UP, getWidth()/2, getHeight()/2);
                }
                return true;
            }
            return super.onKeyDown(code, event);
        }
    }
}
