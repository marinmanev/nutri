package com.marin.nutrition;

import android.content.Context;
import android.location.Location;
import java.io.BufferedReader;
import java.io.File;
import java.io.FileReader;
import java.io.FileWriter;
import java.text.SimpleDateFormat;
import java.util.Arrays;
import java.util.Date;
import java.util.Locale;

/** Location history storage (one CSV file per day, on the device only). Recording is done by DailyService. */
public class HistoryService {
    static File dir(Context c) { File d = new File(c.getFilesDir(), "history"); d.mkdirs(); return d; }
    static String dayOf(long t) { return new SimpleDateFormat("yyyy-MM-dd", Locale.US).format(new Date(t)); }

    static boolean wanted(Context c) { return c.getSharedPreferences("hist", Context.MODE_PRIVATE).getBoolean("on", false); }
    static void setWanted(Context c, boolean on) { c.getSharedPreferences("hist", Context.MODE_PRIVATE).edit().putBoolean("on", on).apply(); }

    /** Points of one day as JSON: [[timeMs,lat,lon,acc],...] */
    static synchronized String day(Context c, String date) {
        StringBuilder b = new StringBuilder("[");
        File f = new File(dir(c), date + ".csv");
        if (f.exists()) {
            try (BufferedReader r = new BufferedReader(new FileReader(f))) {
                String line;
                while ((line = r.readLine()) != null) {
                    if (line.split(",").length != 4) continue;
                    if (b.length() > 1) b.append(',');
                    b.append('[').append(line).append(']');
                }
            } catch (Exception ignored) {}
        }
        return b.append(']').toString();
    }

    static String days(Context c) {
        String[] n = dir(c).list();
        if (n == null) n = new String[0];
        Arrays.sort(n);
        StringBuilder b = new StringBuilder("[");
        for (String s : n) if (s.endsWith(".csv")) { if (b.length() > 1) b.append(','); b.append('"').append(s, 0, 10).append('"'); }
        return b.append(']').toString();
    }

    static synchronized void deleteAll(Context c) {
        File[] fs = dir(c).listFiles();
        if (fs != null) for (File f : fs) f.delete();
    }

    static synchronized void append(Context c, Location l) {
        File f = new File(dir(c), dayOf(l.getTime()) + ".csv");
        try (FileWriter w = new FileWriter(f, true)) {
            w.write(String.format(Locale.US, "%d,%.6f,%.6f,%.0f\n", l.getTime(), l.getLatitude(), l.getLongitude(), l.hasAccuracy() ? l.getAccuracy() : 99f));
        } catch (Exception ignored) {}
    }

    static void cleanup(Context c) {
        String keepFrom = dayOf(System.currentTimeMillis() - 400L * 86400000L);
        File[] fs = dir(c).listFiles();
        if (fs != null) for (File f : fs) if (f.getName().compareTo(keepFrom) < 0) f.delete();
    }
}
