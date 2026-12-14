package com.marin.nutrition;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Context;
import android.content.Intent;
import android.content.pm.ServiceInfo;
import android.location.Location;
import android.location.LocationListener;
import android.location.LocationManager;
import android.os.Build;
import android.os.Bundle;
import android.os.IBinder;
import android.os.Looper;
import java.util.ArrayList;
import java.util.Locale;

/** Foreground GPS tracker: distance, speed and live calories (MET x weight x time). */
public class TrackService extends Service implements LocationListener {
    static final String CH = "tracking";
    static boolean running = false;
    static String type = "walk";
    static double kg = 75, distM = 0, kcal = 0, speed = 0, acc = -1;
    static long startMs = 0, lastT = 0, lastNotif = 0;
    static Location last = null, lastPt = null;
    static final ArrayList<double[]> pts = new ArrayList<>();
    private LocationManager lm;

    static synchronized void reset() { running = false; distM = 0; kcal = 0; speed = 0; acc = -1; startMs = 0; lastT = 0; last = null; lastPt = null; pts.clear(); }

    static double met(String t, double kmh) {
        if (kmh < 1) return 1.3;
        if ("run".equals(t)) return kmh < 6.4 ? 6.0 : kmh < 8 ? 8.3 : kmh < 9.7 ? 9.0 : kmh < 11.3 ? 9.8 : kmh < 12.9 ? 11.0 : kmh < 14.5 ? 11.8 : 12.8;
        if ("bike".equals(t)) return kmh < 16 ? 4.0 : kmh < 19 ? 6.8 : kmh < 22.5 ? 8.0 : kmh < 25.7 ? 10.0 : 12.0;
        return kmh < 3.2 ? 2.0 : kmh < 4.8 ? 2.8 : kmh < 5.6 ? 3.5 : kmh < 6.4 ? 4.3 : kmh < 7.2 ? 5.0 : kmh < 8 ? 6.0 : 8.0;
    }

    static synchronized String stateJson(boolean withPts) {
        StringBuilder b = new StringBuilder();
        b.append(String.format(Locale.US, "{\"running\":%b,\"type\":\"%s\",\"start\":%d,\"elapsed\":%d,\"dist\":%.1f,\"kcal\":%.1f,\"speed\":%.2f,\"acc\":%.0f,\"npts\":%d",
                running, type, startMs, running ? System.currentTimeMillis() - startMs : 0, distM, kcal, speed, acc, pts.size()));
        if (withPts) {
            b.append(",\"pts\":[");
            int step = Math.max(1, pts.size() / 400);
            for (int i = 0; i < pts.size(); i += step) {
                if (i > 0) b.append(',');
                b.append(String.format(Locale.US, "[%.6f,%.6f]", pts.get(i)[0], pts.get(i)[1]));
            }
            b.append(']');
        }
        return b.append('}').toString();
    }

    /** Track points from index `from` on, for drawing the live route. */
    static synchronized String ptsFrom(int from) {
        StringBuilder b = new StringBuilder("[");
        for (int i = Math.max(0, from); i < pts.size(); i++) {
            if (b.length() > 1) b.append(',');
            b.append(String.format(Locale.US, "[%.6f,%.6f]", pts.get(i)[0], pts.get(i)[1]));
        }
        return b.append(']').toString();
    }

    /* ---------- saved every minute, so a workout survives the app being closed by Android ---------- */
    static long lastCkpt = 0;

    static synchronized void checkpoint(Context c) {
        StringBuilder p = new StringBuilder();
        int step = Math.max(1, pts.size() / 2000);
        for (int i = 0; i < pts.size(); i += step) p.append(String.format(Locale.US, "%.6f,%.6f;", pts.get(i)[0], pts.get(i)[1]));
        c.getSharedPreferences("track", Context.MODE_PRIVATE).edit()
            .putBoolean("on", running).putString("type", type).putFloat("kg", (float) kg).putLong("start", startMs)
            .putFloat("dist", (float) distM).putFloat("kcal", (float) kcal).putString("pts", p.toString()).apply();
    }

    static void clearCheckpoint(Context c) { c.getSharedPreferences("track", Context.MODE_PRIVATE).edit().clear().apply(); }

    static synchronized boolean restore(Context c) {
        android.content.SharedPreferences sp = c.getSharedPreferences("track", Context.MODE_PRIVATE);
        long st = sp.getLong("start", 0);
        if (!sp.getBoolean("on", false) || st == 0 || System.currentTimeMillis() - st > 12 * 3600000L) return false;
        reset();
        type = sp.getString("type", "walk"); kg = sp.getFloat("kg", 75); startMs = st;
        distM = sp.getFloat("dist", 0); kcal = sp.getFloat("kcal", 0); lastT = System.currentTimeMillis();
        for (String s : sp.getString("pts", "").split(";")) {
            String[] x = s.split(",");
            if (x.length == 2) try { pts.add(new double[]{Double.parseDouble(x[0]), Double.parseDouble(x[1])}); } catch (Exception ignored) {}
        }
        running = true;
        return true;
    }

    @Override public IBinder onBind(Intent i) { return null; }

    @Override
    public int onStartCommand(Intent intent, int flags, int id) {
        if (intent != null && !running) {
            reset();
            type = intent.getStringExtra("type");
            if (type == null) type = "walk";
            kg = intent.getDoubleExtra("kg", 75);
            startMs = System.currentTimeMillis();
            lastT = startMs;
            running = true;
        }
        boolean nothing = intent == null && !running && !restore(this);
        Notification n = build(Lang.t(this, "Starting GPS…", "Стартиране на GPS…"));
        try {
            if (Build.VERSION.SDK_INT >= 29) startForeground(1, n, ServiceInfo.FOREGROUND_SERVICE_TYPE_LOCATION);
            else startForeground(1, n);
        } catch (Exception e) { nothing = true; }
        if (nothing) { stopSelf(); return START_NOT_STICKY; }
        lm = (LocationManager) getSystemService(Context.LOCATION_SERVICE);
        try { lm.requestLocationUpdates(LocationManager.GPS_PROVIDER, 2000, 0, this, Looper.getMainLooper()); } catch (SecurityException ignored) {}
        return START_STICKY;
    }

    private Notification build(String text) {
        if (Build.VERSION.SDK_INT >= 26) {
            NotificationManager nm = getSystemService(NotificationManager.class);
            nm.createNotificationChannel(new NotificationChannel(CH, Lang.t(this, "Workout tracking", "Проследяване на тренировка"), NotificationManager.IMPORTANCE_LOW));
        }
        PendingIntent op = PendingIntent.getActivity(this, 1, new Intent(this, MainActivity.class).setFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP),
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        Notification.Builder b = Build.VERSION.SDK_INT >= 26 ? new Notification.Builder(this, CH) : new Notification.Builder(this);
        boolean bg = Lang.bg(this); String name = "run".equals(type) ? (bg ? "Бягане" : "Run") : "bike".equals(type) ? (bg ? "Колоездене" : "Bike ride") : (bg ? "Ходене" : "Walk");
        return b.setSmallIcon(R.drawable.ic_fg).setContentTitle(name + (bg ? " – в ход" : " in progress")).setContentText(text)
                .setOngoing(true).setOnlyAlertOnce(true).setColor(0xFFE8452C).setContentIntent(op).build();
    }

    @Override
    public void onLocationChanged(Location l) {
        synchronized (TrackService.class) {
            if (!running) return;
            long now = System.currentTimeMillis();
            double dt = (now - lastT) / 1000.0;
            acc = l.hasAccuracy() ? l.getAccuracy() : 99;
            if (acc <= 35) {
                if (last != null && dt > 0) {
                    double d = last.distanceTo(l);
                    double sp = d / dt;
                    if (sp < 45) {
                        if (d >= 2) distM += d;
                        double inst = d >= 2 ? sp : 0;
                        speed = speed * 0.6 + inst * 0.4;
                    }
                }
                last = l;
                if (lastPt == null || lastPt.distanceTo(l) >= 5) {
                    lastPt = l;
                    if (pts.size() < 20000) pts.add(new double[]{l.getLatitude(), l.getLongitude()});
                }
            }
            if (dt > 0) kcal += met(type, speed * 3.6) * 3.5 * kg / 200.0 * (dt / 60.0);
            lastT = now;
            if (now - lastCkpt > 60000) { lastCkpt = now; checkpoint(this); }
            if (now - lastNotif > 10000) {
                lastNotif = now;
                String t = String.format(Locale.US, Lang.t(this, "%.2f km · %.0f kcal · %.1f km/h", "%.2f км · %.0f kcal · %.1f км/ч"), distM / 1000, kcal, speed * 3.6);
                ((NotificationManager) getSystemService(Context.NOTIFICATION_SERVICE)).notify(1, build(t));
            }
        }
    }

    @Override public void onStatusChanged(String p, int s, Bundle b) {}
    @Override public void onProviderEnabled(String p) {}
    @Override public void onProviderDisabled(String p) {}

    @Override
    public void onDestroy() {
        if (lm != null) lm.removeUpdates(this);
        super.onDestroy();
    }
}
