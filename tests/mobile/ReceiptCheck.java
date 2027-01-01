package org.hemoglobird.game;

import static org.junit.Assert.*;

import android.app.Activity;
import android.content.ContentResolver;
import android.content.Intent;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.graphics.Canvas;
import android.net.Uri;
import android.view.View;
import java.io.FileNotFoundException;
import java.io.InputStream;

final class ReceiptCheck {
    @SuppressWarnings("deprecation")
    static void verify(Activity activity, Intent share, View game) throws Exception {
        assertEquals("image/png", share.getType());
        assertTrue((share.getFlags() & Intent.FLAG_GRANT_READ_URI_PERMISSION) != 0);
        assertEquals(0, share.getFlags() & Intent.FLAG_GRANT_WRITE_URI_PERMISSION);
        Uri image = share.getParcelableExtra(Intent.EXTRA_STREAM);
        assertEquals(activity.getPackageName() + ".receipts", image.getAuthority());
        assertEquals(image, share.getClipData().getItemAt(0).getUri());
        ContentResolver resolver = activity.getContentResolver();
        try (InputStream file = resolver.openInputStream(image)) {
            Bitmap png = BitmapFactory.decodeStream(file);
            assertEquals(864, png.getWidth());
            assertEquals(1536, png.getHeight());
            Bitmap frame = Bitmap.createBitmap(game.getWidth(), game.getHeight(), Bitmap.Config.ARGB_8888);
            game.draw(new Canvas(frame));
            // Compare the actual 3× pixels inside the receipt, away from the buttons.
            for (int x = 44; x < 244; x += 7) for (int y = 134; y < 254; y += 5) {
                assertEquals(frame.getPixel(x, y + 56), png.getPixel(x * 3 + 1, y * 3 + 1));
            }
        }
        assertThrows(FileNotFoundException.class, () -> resolver.openFileDescriptor(image, "w"));
    }
}
