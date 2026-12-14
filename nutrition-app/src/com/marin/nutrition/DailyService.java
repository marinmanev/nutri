package com.marin.nutrition;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.content.pm.ServiceInfo;
import android.hardware.Sensor;
import android.hardware.SensorEvent;
import android.hardware.SensorEventListener;
import android.hardware.SensorManager;
import android.location.Location;
import android.location.LocationListener;
import android.location.LocationManager;
import android.os.Build;
import android.os.Bundle;
import android.os.IBinder;
import android.os.Looper;
import android.os.PowerManager;
import android.os.SystemClock;
import java.util.Locale;

/** Runs all day: counts steps with the motion sensors (step-counter chip, step detector, or raw accelerometer)
 *  and, if turned on, records location history. Steps are filed by the time they happen, so each day starts at 00:00. */
public class DailyService extends Service implements SensorEventListener, LocationListener {
    static final String CH = "daily";
    static volatile boolean running = false;
    static volatile String mode = "none";
    static DailyService instance;

    private SensorManager sm;
    private LocationManager lm;
    private PowerManager.WakeLock wl;
    private Location lastSaved;
    private long lastNotif = 0, lastStepT = 0;
    private float smooth = 9.81f, avg = 9.81f;
    private boolean above = false;
    private boolean histActive = false;

    static SharedPreferences prefs(Context c) { return c.getSharedPreferences("daily", Context.MODE_PRIVATE); }
    static boolean stepsWanted(Context c) { return prefs(c).getBoolean("steps", true); }
    static void setStepsWanted(Context c, boolean on) { prefs(c).edit().putBoolean("steps", on).apply(); }
    static boolean granted(Context c, String p) { return c.checkSelfPermission(p) == PackageManager.PERMISSION_GRANTED; }
    static boolean canSteps(Context c) { return Build.VERSION.SDK_INT < 29 || granted(c, "android.permission.ACTIVITY_RECOGNITION"); }
    static boolean canLoc(Context c) { return granted(c, android.Manifest.permission.ACCESS_FINE_LOCATION) || granted(c, android.Manifest.permission.ACCESS_COARSE_LOCATION); }

    /** Starts or refreshes the service when something needs it; stops it otherwise. */
    static void sync(Context c) {
        boolean need = (stepsWanted(c) && canSteps(c)) || (HistoryService.wanted(c) && canLoc(c));
        if (need) {
            Intent i = new Intent(c, DailyService.class);
            try { if (Build.VERSION.SDK_INT >= 26) c.startForegroundService(i); else c.startService(i); } catch (Exception ignored) {}
        } else c.stopService(new Intent(c, DailyService.class));
    }

    @Override public IBinder onBind(Intent i) { return null; }

    @Override
    public int onStartCommand(Intent intent, int flags, int id) {
        boolean steps = stepsWanted(this) && canSteps(this);
        boolean hist = HistoryService.wanted(this) && canLoc(this);
        if (!steps && !hist) { stopSelf(); return START_NOT_STICKY; }
        if (!goForeground(steps, hist)) {
            if (hist && steps && goForeground(true, false)) hist = false;   // started from background without "allow all the time"
            else { stopSelf(); return START_NOT_STICKY; }
        }
        instance = this;
        running = true;
        setup(steps, hist);
        updateNotif(true);
        ticker.removeCallbacks(tick);
        ticker.postDelayed(tick, 60000);
        return START_STICKY;
    }

    /** Every minute: close the finished minute (active minutes), flush the step sensor, refresh the notification. */
    private final android.os.Handler ticker = new android.os.Handler(Looper.getMainLooper());
    private final Runnable tick = new Runnable() {
        public void run() {
            StepStore.tick(DailyService.this);
            if (sm != null && "counter".equals(mode)) sm.flush(DailyService.this);
            updateNotif(true);
            ticker.postDelayed(this, 60000);
        }
    };

    private boolean goForeground(boolean steps, boolean hist) {
        try {
            Notification n = build(text());
            if (Build.VERSION.SDK_INT >= 34) {
                int t = (steps ? 256 /* HEALTH */ : 0) | (hist ? ServiceInfo.FOREGROUND_SERVICE_TYPE_LOCATION : 0);
                startForeground(3, n, t);
            } else if (Build.VERSION.SDK_INT >= 29) {
                startForeground(3, n, hist ? ServiceInfo.FOREGROUND_SERVICE_TYPE_LOCATION : 0);
            } else startForeground(3, n);
            return true;
        } catch (Exception e) { return false; }
    }

    private void setup(boolean steps, boolean hist) {
        if (sm == null) sm = (SensorManager) getSystemService(Context.SENSOR_SERVICE);
        sm.unregisterListener(this);
        if (wl != null && wl.isHeld()) wl.release();
        mode = "none";
        if (steps && sm != null) {
            // prefer the "wake-up" step counter: it wakes the phone to deliver (and save) steps at least every minute
            Sensor counter = sm.getDefaultSensor(Sensor.TYPE_STEP_COUNTER, true);
            if (counter == null) counter = sm.getDefaultSensor(Sensor.TYPE_STEP_COUNTER);
            Sensor detector = sm.getDefaultSensor(Sensor.TYPE_STEP_DETECTOR);
            Sensor acc = sm.getDefaultSensor(Sensor.TYPE_ACCELEROMETER);
            if (counter != null) {
                sm.registerListener(this, counter, SensorManager.SENSOR_DELAY_NORMAL, 50 * 1000 * 1000);
                mode = "counter";
            } else if (detector != null) {
                sm.registerListener(this, detector, SensorManager.SENSOR_DELAY_NORMAL, 10 * 1000 * 1000);
                mode = "detector";
            } else if (acc != null) {
                // no step chip: read the accelerometer ourselves (needs the CPU awake)
                PowerManager pm = (PowerManager) getSystemService(Context.POWER_SERVICE);
                wl = pm.newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "nutrition:steps");
                wl.acquire();
                sm.registerListener(this, acc, SensorManager.SENSOR_DELAY_GAME);
                mode = "accel";
            }
        }
        if (lm == null) lm = (LocationManager) getSystemService(Context.LOCATION_SERVICE);
        if (histActive) { lm.removeUpdates(this); histActive = false; }
        if (hist) {
            HistoryService.cleanup(this);
            try {
                // a position every minute (also when not moving)
                if (Build.VERSION.SDK_INT >= 31 && lm.getAllProviders().contains("fused"))
                    lm.requestLocationUpdates("fused", 60000, 0, this, Looper.getMainLooper());
                else if (lm.getAllProviders().contains("network") && lm.isProviderEnabled("network"))
                    lm.requestLocationUpdates("network", 60000, 0, this, Looper.getMainLooper());
                else lm.requestLocationUpdates("gps", 60000, 0, this, Looper.getMainLooper());
                histActive = true;
            } catch (Exception ignored) {}
        }
    }

    /* ---------- steps ---------- */
    @Override
    public void onSensorChanged(SensorEvent e) {
        int type = e.sensor.getType();
        long now = System.currentTimeMillis();
        if (type == Sensor.TYPE_STEP_COUNTER) {
            long t = now - (SystemClock.elapsedRealtimeNanos() - e.timestamp) / 1000000L;
            StepStore.sample(this, e.values[0], Math.min(now, t));
        } else if (type == Sensor.TYPE_STEP_DETECTOR) {
            long t = now - (SystemClock.elapsedRealtimeNanos() - e.timestamp) / 1000000L;
            StepStore.addSteps(this, 1, Math.min(now, t));
        } else if (type == Sensor.TYPE_ACCELEROMETER) {
            float mag = (float) Math.sqrt(e.values[0] * e.values[0] + e.values[1] * e.values[1] + e.values[2] * e.values[2]);
            smooth = smooth * 0.75f + mag * 0.25f;          // remove jitter
            avg = avg * 0.985f + mag * 0.015f;               // slow baseline (gravity)
            float d = smooth - avg;
            if (!above && d > 1.25f) {
                above = true;
                if (now - lastStepT > 280) { lastStepT = now; StepStore.addSteps(this, 1, now); }
            } else if (above && d < 0.2f) above = false;
        }
        updateNotif(false);
    }
    @Override public void onAccuracyChanged(Sensor s, int a) {}

    /* ---------- location history ---------- */
    @Override
    public void onLocationChanged(Location l) {
        if (!l.hasAccuracy() || l.getAccuracy() > 150) return;
        long now = System.currentTimeMillis();
        if (lastSaved != null) {
            boolean moved = lastSaved.distanceTo(l) >= 25;
            boolean minute = now - lastSaved.getTime() >= 55000L || !HistoryService.dayOf(lastSaved.getTime()).equals(HistoryService.dayOf(now));
            if (!moved && !minute) return;   // save at most every minute unless moved
        }
        Location copy = new Location(l);
        copy.setTime(now);
        lastSaved = copy;
        HistoryService.append(this, copy);
    }
    @Override public void onStatusChanged(String p, int s, Bundle b) {}
    @Override public void onProviderEnabled(String p) {}
    @Override public void onProviderDisabled(String p) {}

    /* ---------- notification ---------- */
    String text() {
        String d = StepStore.today();
        int st = StepStore.stepsOn(this, d);
        int[] m = StepStore.minutesOn(this, d);
        SharedPreferences pr = prefs(this);
        float stride = pr.getFloat("h", 175) * ("f".equals(pr.getString("sex", "m")) ? 0.413f : 0.415f) / 100f;
        String s = String.format(Locale.US, Lang.t(this, "%,d steps · %.2f km · %d active min", "%,d крачки · %.2f км · %d активни мин"), st, st * stride / 1000f, m[1] + m[2]);
        if (histActive) s += Lang.t(this, " · location history on", " · историята на местоположенията е включена");
        return s;
    }

    void updateNotif(boolean force) {
        long now = System.currentTimeMillis();
        if (!force && now - lastNotif < 60000) return;
        lastNotif = now;
        try { ((NotificationManager) getSystemService(Context.NOTIFICATION_SERVICE)).notify(3, build(text())); } catch (Exception ignored) {}
    }

    private Notification build(String text) {
        if (Build.VERSION.SDK_INT >= 26) {
            NotificationManager nm = getSystemService(NotificationManager.class);
            nm.createNotificationChannel(new NotificationChannel(CH, Lang.t(this, "Daily steps & activity", "Крачки и активност за деня"), NotificationManager.IMPORTANCE_MIN));
        }
        PendingIntent op = PendingIntent.getActivity(this, 3, new Intent(this, MainActivity.class).setFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP),
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        Notification.Builder b = Build.VERSION.SDK_INT >= 26 ? new Notification.Builder(this, CH) : new Notification.Builder(this);
        return b.setSmallIcon(R.drawable.ic_fg).setContentTitle(Lang.t(this, "Today", "Днес")).setContentText(text)
                .setOngoing(true).setOnlyAlertOnce(true).setShowWhen(false).setContentIntent(op).build();
    }

    @Override
    public void onDestroy() {
        ticker.removeCallbacks(tick);
        StepStore.finishMinute(this);
        running = false;
        instance = null;
        mode = "none";
        if (sm != null) sm.unregisterListener(this);
        if (lm != null && histActive) lm.removeUpdates(this);
        if (wl != null && wl.isHeld()) wl.release();
        super.onDestroy();
    }
}
