package com.marin.nutrition;

import android.app.AlarmManager;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.hardware.Sensor;
import android.hardware.SensorEvent;
import android.hardware.SensorEventListener;
import android.hardware.SensorManager;
import android.os.Build;
import android.os.Handler;
import android.os.Looper;
import org.json.JSONArray;
import org.json.JSONObject;
import java.util.Calendar;

/** Daily water/meal reminders, hourly step sampling and re-arming after reboot. */
public class Reminders extends BroadcastReceiver {
    static final String CH = "reminders";
    static final int MAX = 40;

    static SharedPreferences p(Context c) { return c.getSharedPreferences("rem", Context.MODE_PRIVATE); }

    static PendingIntent pi(Context c, int idx) {
        Intent i = new Intent(c, Reminders.class).setAction("com.marin.nutrition.REMIND").putExtra("idx", idx);
        return PendingIntent.getBroadcast(c, 1000 + idx, i, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    /** json: [{"time":"07:30","title":"...","text":"..."}] */
    static void save(Context c, String json) {
        p(c).edit().putString("list", json).apply();
        scheduleAll(c);
    }

    static void scheduleAll(Context c) {
        AlarmManager am = (AlarmManager) c.getSystemService(Context.ALARM_SERVICE);
        for (int i = 0; i < MAX; i++) am.cancel(pi(c, i));
        try {
            JSONArray a = new JSONArray(p(c).getString("list", "[]"));
            for (int i = 0; i < a.length() && i < MAX; i++) arm(c, i, a.getJSONObject(i).getString("time"));
        } catch (Exception ignored) {}
    }

    static void arm(Context c, int idx, String time) {
        String[] hm = time.split(":");
        Calendar cal = Calendar.getInstance();
        cal.set(Calendar.HOUR_OF_DAY, Integer.parseInt(hm[0]));
        cal.set(Calendar.MINUTE, Integer.parseInt(hm[1]));
        cal.set(Calendar.SECOND, 0);
        cal.set(Calendar.MILLISECOND, 0);
        if (cal.getTimeInMillis() <= System.currentTimeMillis() + 30000) cal.add(Calendar.DAY_OF_YEAR, 1);
        AlarmManager am = (AlarmManager) c.getSystemService(Context.ALARM_SERVICE);
        am.setWindow(AlarmManager.RTC_WAKEUP, cal.getTimeInMillis(), 5 * 60 * 1000L, pi(c, idx));
    }

    static void scheduleStepAlarm(Context c) {
        Intent i = new Intent(c, Reminders.class).setAction("com.marin.nutrition.STEPS");
        PendingIntent sp = PendingIntent.getBroadcast(c, 999, i, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        AlarmManager am = (AlarmManager) c.getSystemService(Context.ALARM_SERVICE);
        am.setInexactRepeating(AlarmManager.RTC, System.currentTimeMillis() + AlarmManager.INTERVAL_HOUR, AlarmManager.INTERVAL_HOUR, sp);
    }

    /** Fires just after 00:00 every night: closes the day and posts yesterday's summary. */
    static void scheduleMidnight(Context c) {
        Calendar cal = Calendar.getInstance();
        cal.add(Calendar.DAY_OF_YEAR, 1);
        cal.set(Calendar.HOUR_OF_DAY, 0);
        cal.set(Calendar.MINUTE, 0);
        cal.set(Calendar.SECOND, 5);
        cal.set(Calendar.MILLISECOND, 0);
        Intent i = new Intent(c, Reminders.class).setAction("com.marin.nutrition.MIDNIGHT");
        PendingIntent mp = PendingIntent.getBroadcast(c, 998, i, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        AlarmManager am = (AlarmManager) c.getSystemService(Context.ALARM_SERVICE);
        am.setWindow(AlarmManager.RTC_WAKEUP, cal.getTimeInMillis(), 60 * 1000L, mp);
    }

    static void ensureChannel(Context c) {
        if (Build.VERSION.SDK_INT >= 26) {
            NotificationManager nm = c.getSystemService(NotificationManager.class);
            NotificationChannel ch = new NotificationChannel(CH, Lang.t(c, "Water & meal reminders", "Напомняния за вода и хранене"), NotificationManager.IMPORTANCE_DEFAULT);
            nm.createNotificationChannel(ch);
        }
    }

    static void notify(Context c, int id, String title, String text) {
        ensureChannel(c);
        Intent open = new Intent(c, MainActivity.class).setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        PendingIntent op = PendingIntent.getActivity(c, 0, open, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        Notification.Builder b = Build.VERSION.SDK_INT >= 26 ? new Notification.Builder(c, CH) : new Notification.Builder(c);
        b.setSmallIcon(R.drawable.ic_fg).setContentTitle(title).setContentText(text)
         .setStyle(new Notification.BigTextStyle().bigText(text))
         .setColor(0xFFE8452C).setAutoCancel(true).setContentIntent(op);
        try { ((NotificationManager) c.getSystemService(Context.NOTIFICATION_SERVICE)).notify(id, b.build()); } catch (Exception ignored) {}
    }

    @Override
    public void onReceive(final Context c, Intent intent) {
        String a = intent.getAction();
        if (Intent.ACTION_BOOT_COMPLETED.equals(a) || "android.intent.action.MY_PACKAGE_REPLACED".equals(a)) {
            scheduleAll(c);
            scheduleStepAlarm(c);
            scheduleMidnight(c);
            DailyService.sync(c);
        } else if ("com.marin.nutrition.MIDNIGHT".equals(a)) {
            StepStore.tick(c);
            String y = StepStore.day(System.currentTimeMillis() - 12 * 3600000L);
            int st = StepStore.stepsOn(c, y);
            int[] m = StepStore.minutesOn(c, y);
            if (st > 0) {
                android.content.SharedPreferences pr = DailyService.prefs(c);
                float stride = pr.getFloat("h", 175) * ("f".equals(pr.getString("sex", "m")) ? 0.413f : 0.415f) / 100f;
                String t = String.format(java.util.Locale.US, Lang.t(c, "%,d steps · %.2f km · %d active minutes", "%,d крачки · %.2f км · %d активни минути"), st, st * stride / 1000f, m[1] + m[2]);
                notify(c, 4000, st >= 10000 ? Lang.t(c, "Yesterday: goal reached! 🎉", "Вчера: целта е постигната! 🎉") : Lang.t(c, "Yesterday's activity", "Вчерашна активност"), t + Lang.t(c, ". A new day starts now.", ". Започва нов ден."));
            }
            StepStore.cleanup(c);
            HistoryService.cleanup(c);
            if (DailyService.instance != null) DailyService.instance.updateNotif(true);
            else DailyService.sync(c);
            scheduleMidnight(c);
        } else if ("com.marin.nutrition.REMIND".equals(a)) {
            int idx = intent.getIntExtra("idx", -1);
            try {
                JSONObject o = new JSONArray(p(c).getString("list", "[]")).getJSONObject(idx);
                notify(c, 2000 + idx, o.optString("title"), o.optString("text"));
                arm(c, idx, o.getString("time"));
            } catch (Exception ignored) {}
        } else if ("com.marin.nutrition.STEPS".equals(a)) {
            final SensorManager sm = (SensorManager) c.getSystemService(Context.SENSOR_SERVICE);
            final Sensor st = sm == null ? null : sm.getDefaultSensor(Sensor.TYPE_STEP_COUNTER);
            if (st == null || DailyService.running) return;   // the all-day service already saves every minute
            final PendingResult pr = goAsync();
            final Handler h = new Handler(Looper.getMainLooper());
            final SensorEventListener[] l = new SensorEventListener[1];
            final Runnable done = new Runnable() { public void run() { try { sm.unregisterListener(l[0]); pr.finish(); } catch (Exception ignored) {} } };
            l[0] = new SensorEventListener() {
                boolean got = false;
                public void onSensorChanged(SensorEvent e) { if (got) return; got = true; StepStore.sample(c, e.values[0], System.currentTimeMillis()); h.removeCallbacks(done); done.run(); }
                public void onAccuracyChanged(Sensor s, int x) {}
            };
            sm.registerListener(l[0], st, SensorManager.SENSOR_DELAY_NORMAL, h);
            h.postDelayed(done, 8000);
        }
    }
}
