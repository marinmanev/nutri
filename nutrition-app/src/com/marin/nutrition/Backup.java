package com.marin.nutrition;

import android.content.Context;
import android.content.SharedPreferences;
import android.net.Uri;
import android.util.JsonReader;
import android.util.JsonToken;
import android.util.JsonWriter;

import java.io.BufferedReader;
import java.io.File;
import java.io.FileReader;
import java.io.FileWriter;
import java.io.InputStreamReader;
import java.io.OutputStreamWriter;
import java.nio.charset.StandardCharsets;
import java.util.Map;

/**
 * One backup file (JSON) with all the user's data, to keep it safe or move it to another phone.
 * {"app":"nutri-backup","format":1,"created":ms,"appVersion":"…",
 *  "web":"<JSON of the app's localStorage>",
 *  "prefs":{"steps":{key:[type,value]},"daily":{…},"rem":{…},"hist":{…}},
 *  "history":{"YYYY-MM-DD.csv":"…"}}
 * Restore MERGES: steps keep the higher number per day, location-history days missing here are added.
 */
public class Backup {
    static final String[] PREFS = {"steps", "daily", "rem", "hist"};
    // device-specific: the step sensor's running total belongs to the old phone
    static boolean skip(String pref, String key) { return "steps".equals(pref) && ("last".equals(key) || "lastT".equals(key)); }

    static void write(Context c, Uri uri, String web, String appVersion) throws Exception {
        try (JsonWriter w = new JsonWriter(new OutputStreamWriter(c.getContentResolver().openOutputStream(uri, "wt"), StandardCharsets.UTF_8))) {
            w.beginObject();
            w.name("app").value("nutri-backup");
            w.name("format").value(1);
            w.name("created").value(System.currentTimeMillis());
            w.name("appVersion").value(appVersion);
            w.name("web").value(web == null ? "{}" : web);
            w.name("prefs").beginObject();
            for (String p : PREFS) {
                w.name(p).beginObject();
                for (Map.Entry<String, ?> e : c.getSharedPreferences(p, Context.MODE_PRIVATE).getAll().entrySet()) {
                    if (skip(p, e.getKey())) continue;
                    Object v = e.getValue();
                    w.name(e.getKey()).beginArray();
                    if (v instanceof Boolean) w.value("b").value((Boolean) v);
                    else if (v instanceof Integer) w.value("i").value((Integer) v);
                    else if (v instanceof Long) w.value("l").value((Long) v);
                    else if (v instanceof Float) w.value("f").value((Float) v);
                    else w.value("s").value(String.valueOf(v));
                    w.endArray();
                }
                w.endObject();
            }
            w.endObject();
            w.name("history").beginObject();
            File[] fs = HistoryService.dir(c).listFiles();
            if (fs != null) for (File f : fs) {
                if (!f.getName().endsWith(".csv")) continue;
                w.name(f.getName()).value(readFile(f));
            }
            w.endObject();
            w.endObject();
        }
    }

    /** Restores native data and returns the web part (localStorage JSON) for the page to restore. */
    static String read(Context c, Uri uri) throws Exception {
        String web = null; boolean ok = false;
        try (JsonReader r = new JsonReader(new InputStreamReader(c.getContentResolver().openInputStream(uri), StandardCharsets.UTF_8))) {
            r.beginObject();
            while (r.hasNext()) {
                String n = r.nextName();
                if ("app".equals(n)) ok = "nutri-backup".equals(r.nextString());
                else if ("web".equals(n)) web = r.nextString();
                else if ("prefs".equals(n) && ok) readPrefs(c, r);
                else if ("history".equals(n) && ok) readHistory(c, r);
                else r.skipValue();
            }
            r.endObject();
        }
        if (!ok) throw new IllegalArgumentException("not a Nutri backup");
        return web == null ? "{}" : web;
    }

    private static void readPrefs(Context c, JsonReader r) throws Exception {
        r.beginObject();
        while (r.hasNext()) {
            String p = r.nextName();
            boolean known = false;
            for (String k : PREFS) if (k.equals(p)) known = true;
            if (!known) { r.skipValue(); continue; }
            SharedPreferences sp = c.getSharedPreferences(p, Context.MODE_PRIVATE);
            SharedPreferences.Editor ed = sp.edit();
            r.beginObject();
            while (r.hasNext()) {
                String key = r.nextName();
                r.beginArray();
                String t = r.nextString();
                if (skip(p, key)) { r.skipValue(); r.endArray(); continue; }
                switch (t) {
                    case "b": ed.putBoolean(key, r.nextBoolean()); break;
                    case "i": ed.putInt(key, r.nextInt()); break;
                    case "l": ed.putLong(key, r.nextLong()); break;
                    case "f": ed.putFloat(key, (float) r.nextDouble()); break;
                    default: {
                        String v = r.peek() == JsonToken.NULL ? "" : r.nextString();
                        if ("steps".equals(p)) v = mergeSteps(sp, key, v);
                        if (v != null) ed.putString(key, v);
                    }
                }
                r.endArray();
            }
            r.endObject();
            ed.apply();
        }
        r.endObject();
    }

    /** steps: "days" = {date: steps} → keep the higher value per day; h_/m_ (per-day lists) → keep the fuller one. */
    private static String mergeSteps(SharedPreferences sp, String key, String v) {
        String cur = sp.getString(key, null);
        if (cur == null || cur.isEmpty()) return v;
        try {
            if ("days".equals(key)) {
                org.json.JSONObject a = new org.json.JSONObject(cur), b = new org.json.JSONObject(v);
                java.util.Iterator<String> it = b.keys();
                while (it.hasNext()) { String d = it.next(); if (b.optLong(d) > a.optLong(d)) a.put(d, b.optLong(d)); }
                return a.toString();
            }
            return sum(v) > sum(cur) ? v : null;
        } catch (Exception e) { return null; }
    }
    private static long sum(String list) {
        long s = 0;
        for (String x : list.split(",")) try { s += Long.parseLong(x.trim()); } catch (Exception ignored) {}
        return s;
    }

    private static void readHistory(Context c, JsonReader r) throws Exception {
        File dir = HistoryService.dir(c);
        r.beginObject();
        while (r.hasNext()) {
            String name = r.nextName();
            String text = r.nextString();
            if (!name.matches("\\d{4}-\\d{2}-\\d{2}\\.csv")) continue;   // file names only, no paths
            File f = new File(dir, name);
            if (f.exists() && f.length() >= text.length()) continue;     // this phone already has as much or more
            try (FileWriter w = new FileWriter(f, false)) { w.write(text); }
        }
        r.endObject();
    }

    private static String readFile(File f) throws Exception {
        StringBuilder b = new StringBuilder();
        try (BufferedReader r = new BufferedReader(new FileReader(f))) {
            char[] buf = new char[8192]; int n;
            while ((n = r.read(buf)) > 0) b.append(buf, 0, n);
        }
        return b.toString();
    }
}
