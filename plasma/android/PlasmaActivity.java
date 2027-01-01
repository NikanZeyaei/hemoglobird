package dev.bloodnative.tour;

import android.os.Bundle;
import android.view.View;
import java.util.function.Consumer;
import java.util.function.IntConsumer;
import org.hemoglobird.game.GameWindow;

public final class PlasmaActivity extends MainActivity {
    private GameWindow game;

    @Override protected void onCreate(Bundle state) {
        super.onCreate(state);
        game = new GameWindow(this);
    }

    View mount(String profile, Consumer<String> save, IntConsumer share) {
        return game.mount(profile, save, share);
    }

    void shareReceipt(String text) { game.shareReceipt(text); }

    @Override public void onBackPressed() { game.back(); }
    @Override protected void onResume() { super.onResume(); game.resume(); }
    @Override protected void onPause() { game.pause(); super.onPause(); }
    @Override protected void onDestroy() { game.release(); super.onDestroy(); }

    @Override public void onWindowFocusChanged(boolean focus) {
        super.onWindowFocusChanged(focus);
        if (game != null) game.focus(focus);
    }
}
