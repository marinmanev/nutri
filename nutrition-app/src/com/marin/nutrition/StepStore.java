package com.marin.nutrition;

import android.content.Context;
import android.content.SharedPreferences;
import org.json.JSONArray;
import org.json.JSONObject;
import java.text.SimpleDateFormat;
import java.util.ArrayList;
import java.util.Calendar;
import java.util.Collections;
import java.util.Date;
import java.util.Iterator;
import java.util.List;
import java.util.Locale;
import java.util.Map;

/** Saves steps on the device: per day ("days"), per hour ("h_<date>") and active minutes ("m_<date>" = light,walk,run).
 *  Each step is filed under the day and hour it happened, so every day starts at 0 at 00:00. */
public class StepStore {
    static SharedPreferences p(Context c) { return c.getSharedPreferences("steps", Context.MODE_PRIVATE); }
    static String day(long t) { return new SimpleDateFormat("yyyy-MM-dd", Locale.US).format(new Date(t)); }
    static String today() { return day(System.currentTimeMillis()); }
    static int hour(long t) { Calendar c = Calendar.getInstance(); c.setTimeInMillis(t); return c.get(Calendar.HOUR_OF_DAY); }

    private static long curMin = -1;
    private static int curMinSteps = 0;

    /** Hardware step counter: cumulative since boot. */
    public static synchronized void sample(Context c, float value, long t) {
        SharedPreferences sp = p(c);
        float last = sp.getFloat("last", -1f);
        sp.edit().putFloat("last", value).apply();
        if (last < 0) return;
        float delta = value >= last ? value - last : value; // counter resets after reboot
        if (delta > 0 && delta < 60000) addSteps(c, Math.round(delta), t);
    }

    /** Adds steps that happened at time t (ms). */
    public static synchronized void addSteps(Context c, int n, long t) {
        if (n <= 0) return;
        SharedPreferences sp = p(c);
        SharedPreferences.Editor ed = sp.edit();
        String d = day(t);
        long lastT = sp.getLong("lastT", 0);
        try {
            JSONObject days = new JSONObject(sp.getString("days", "{}"));
            days.put(d, days.optInt(d, 0) + n);
            if (days.length() > 800) {
                List<String> keys = new ArrayList<>();
                Iterator<String> it = days.keys();
                while (it.hasNext()) keys.add(it.next());
                Collections.sort(keys);
                for (int i = 0; i < keys.size() - 800; i++) days.remove(keys.get(i));
            }
            ed.putString("days", days.toString());
        } catch (Exception ignored) {}
        int[] hrs = ints(sp.getString("h_" + d, null), 24);
        hrs[hour(t)] += n;
        ed.putString("h_" + d, join(hrs));
        ed.putLong("lastT", t);
        ed.apply();
        // active minutes from steps per minute
        long m = t / 60000L;
        if (n > 250 && lastT > 0 && t - lastT > 3 * 60000L) {
            // steps arrived after a gap (phone asleep / app restarted): count them as walking minutes
            addMinutes(c, d, 1, Math.max(1, Math.round(n / 100f)));
            return;
        }
        if (m != curMin) { finishMinute(c); curMin = m; curMinSteps = 0; }
        curMinSteps += n;
    }

    /** Classifies the last finished minute by cadence: light (15–59 spm), walking (60–139), running (140+). */
    static synchronized void finishMinute(Context c) {
        if (curMin < 0 || curMinSteps < 15) return;
        int type = curMinSteps >= 140 ? 2 : curMinSteps >= 60 ? 1 : 0;
        addMinutes(c, day(curMin * 60000L), type, 1);
        curMinSteps = 0;
    }

    /** Called every minute: saves the minute that just ended even if no new steps came in. */
    static synchronized void tick(Context c) {
        long m = System.currentTimeMillis() / 60000L;
        if (curMin >= 0 && curMin < m) { finishMinute(c); curMin = -1; }
    }

    static void addMinutes(Context c, String d, int type, int n) {
        SharedPreferences sp = p(c);
        int[] m = ints(sp.getString("m_" + d, null), 3);
        m[type] += n;
        sp.edit().putString("m_" + d, join(m)).apply();
    }

    static int[] ints(String s, int len) {
        int[] a = new int[len];
        if (s == null) return a;
        String[] x = s.split(",");
        for (int i = 0; i < len && i < x.length; i++) try { a[i] = Integer.parseInt(x[i].trim()); } catch (Exception ignored) {}
        return a;
    }
    static String join(int[] a) { StringBuilder b = new StringBuilder(); for (int i = 0; i < a.length; i++) { if (i > 0) b.append(','); b.append(a[i]); } return b.toString(); }

    static int stepsOn(Context c, String d) {
        try { return new JSONObject(p(c).getString("days", "{}")).optInt(d, 0); } catch (Exception e) { return 0; }
    }
    static int[] minutesOn(Context c, String d) { return ints(p(c).getString("m_" + d, null), 3); }

    /** Removes hourly/minute details older than 400 days. */
    static void cleanup(Context c) {
        String keepFrom = day(System.currentTimeMillis() - 400L * 86400000L);
        SharedPreferences sp = p(c);
        SharedPreferences.Editor ed = sp.edit();
        for (Map.Entry<String, ?> e : sp.getAll().entrySet()) {
            String k = e.getKey();
            if ((k.startsWith("h_") || k.startsWith("m_")) && k.substring(2).compareTo(keepFrom) < 0) ed.remove(k);
        }
        ed.apply();
    }

    public static String json(Context c, boolean sensor) {
        try {
            SharedPreferences sp = p(c);
            JSONObject o = new JSONObject();
            o.put("days", new JSONObject(sp.getString("days", "{}")));
            JSONObject hours = new JSONObject(), mins = new JSONObject();
            for (Map.Entry<String, ?> e : sp.getAll().entrySet()) {
                String k = e.getKey();
                if (!(e.getValue() instanceof String)) continue;
                if (k.startsWith("h_")) hours.put(k.substring(2), new JSONArray("[" + e.getValue() + "]"));
                else if (k.startsWith("m_")) mins.put(k.substring(2), new JSONArray("[" + e.getValue() + "]"));
            }
            o.put("hours", hours);
            o.put("mins", mins);
            o.put("sensor", sensor);
            o.put("mode", DailyService.mode);
            o.put("service", DailyService.running);
            o.put("auto", DailyService.stepsWanted(c));
            o.put("today", today());
            return o.toString();
        } catch (Exception e) { return "{\"days\":{},\"sensor\":false}"; }
    }
}
