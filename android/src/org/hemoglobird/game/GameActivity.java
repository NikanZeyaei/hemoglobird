package org.hemoglobird.game;

import android.app.Activity;
import android.content.SharedPreferences;
import android.os.Bundle;

public final class GameActivity extends Activity {
    private GameWindow game;

    @Override protected void onCreate(Bundle state) {
        super.onCreate(state);
        game = new GameWindow(this);
        SharedPreferences prefs = getSharedPreferences("game", MODE_PRIVATE);
        setContentView(game.mount(prefs.getString("profile", ""),
            profile -> prefs.edit().putString("profile", profile).apply(),
            score -> game.shareReceipt("I scored " + score + " in Hemoglobird! Can you beat it?")));
    }

    @Override public void onBackPressed() { game.back(); }
    @Override protected void onResume() { super.onResume(); game.resume(); }
    @Override protected void onPause() { game.pause(); super.onPause(); }
    @Override protected void onDestroy() { game.release(); super.onDestroy(); }

    @Override public void onWindowFocusChanged(boolean focus) {
        super.onWindowFocusChanged(focus);
        if (game != null) game.focus(focus);
    }
}
