package org.hemoglobird.game;

import android.content.ContentProvider;
import android.content.ContentValues;
import android.content.Context;
import android.database.Cursor;
import android.database.MatrixCursor;
import android.graphics.Bitmap;
import android.net.Uri;
import android.os.ParcelFileDescriptor;
import android.provider.OpenableColumns;
import java.io.File;
import java.io.FileNotFoundException;
import java.io.FileOutputStream;
import java.io.IOException;
import java.util.UUID;

// Private, read-only PNGs. The chooser grants access to one URI at a time.
// Each send has its own file so a second run cannot overwrite an earlier share.
public final class ReceiptProvider extends ContentProvider {
    private static File directory(Context context) {
        return new File(context.getCacheDir(), "receipts");
    }

    static Uri create(Context context, Bitmap frame) throws IOException {
        File dir = directory(context);
        if (!dir.isDirectory() && !dir.mkdirs()) throw new IOException("No receipt cache");
        File[] old = dir.listFiles();
        long cutoff = System.currentTimeMillis() - 86_400_000L;
        if (old != null) for (File entry : old) {
            if (entry.lastModified() < cutoff) entry.delete();
        }
        // The center of the Blood canvas is the same 288 x 512 in every orientation.
        Bitmap card = Bitmap.createBitmap(frame, (frame.getWidth() - 288)/2, (frame.getHeight() - 512)/2, 288, 512);
        Bitmap png = Bitmap.createScaledBitmap(card, 864, 1536, false);
        File file = new File(dir, UUID.randomUUID() + ".png");
        try (FileOutputStream stream = new FileOutputStream(file)) {
            if (!png.compress(Bitmap.CompressFormat.PNG, 100, stream)) throw new IOException("PNG export failed");
        } finally {
            png.recycle();
        }
        return new Uri.Builder().scheme("content").authority(context.getPackageName() + ".receipts")
            .appendPath(file.getName()).build();
    }

    private File file(Uri uri) {
        String name = uri.getLastPathSegment();
        if (name == null || uri.getPathSegments().size() != 1 || !name.matches("[0-9a-f-]{36}\\.png"))
            throw new IllegalArgumentException("Unknown receipt");
        return new File(directory(getContext()), name);
    }

    @Override public boolean onCreate() { return true; }
    @Override public String getType(Uri uri) { return "image/png"; }

    @Override public ParcelFileDescriptor openFile(Uri uri, String mode) throws FileNotFoundException {
        if (!"r".equals(mode)) throw new FileNotFoundException("Read-only receipt");
        return ParcelFileDescriptor.open(file(uri), ParcelFileDescriptor.MODE_READ_ONLY);
    }

    @Override public Cursor query(Uri uri, String[] projection, String selection, String[] args, String sort) {
        File image = file(uri);
        String[] columns = projection == null
            ? new String[]{OpenableColumns.DISPLAY_NAME, OpenableColumns.SIZE} : projection;
        MatrixCursor cursor = new MatrixCursor(columns);
        if (image.isFile()) {
            MatrixCursor.RowBuilder row = cursor.newRow();
            for (String column : columns) {
                if (OpenableColumns.DISPLAY_NAME.equals(column)) row.add("Hemoglobird-Night-Receipt.png");
                else if (OpenableColumns.SIZE.equals(column)) row.add(image.length());
                else row.add(null);
            }
        }
        return cursor;
    }

    @Override public Uri insert(Uri uri, ContentValues values) { throw new UnsupportedOperationException(); }
    @Override public int update(Uri uri, ContentValues values, String where, String[] args) { return 0; }
    @Override public int delete(Uri uri, String where, String[] args) { return 0; }
}
