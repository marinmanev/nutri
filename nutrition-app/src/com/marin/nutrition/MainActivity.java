package com.marin.nutrition;

import android.Manifest;
import android.app.Activity;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.graphics.Color;
import android.hardware.Sensor;
import android.hardware.SensorEvent;
import android.hardware.SensorEventListener;
import android.hardware.SensorManager;
import android.os.Build;
import android.os.Bundle;
import android.webkit.JavascriptInterface;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

public class MainActivity extends Activity implements SensorEventListener {
    private WebView web;
    private SensorManager sm;
    private String pendingPerm = "";

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        getWindow().setStatusBarColor(Color.parseColor("#E8452C"));
        web = new WebView(this);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        web.setWebViewClient(new WebViewClient());
        web.addJavascriptInterface(new Bridge(), "Android");
        setContentView(web);
        sm = (SensorManager) getSystemService(Context.SENSOR_SERVICE);
        Reminders.scheduleStepAlarm(this);
        Reminders.scheduleMidnight(this);
        DailyService.sync(this);
        if (savedInstanceState != null) web.restoreState(savedInstanceState);
        else web.loadUrl("file:///android_asset/index.html");
    }

    @Override protected void onSaveInstanceState(Bundle out) { super.onSaveInstanceState(out); web.saveState(out); }

    @Override protected void onResume() {
        super.onResume();
        DailyService.sync(this);   // restart the all-day counter if Android stopped it
        if (!DailyService.running && has("activity") && sm != null) {
            Sensor st = sm.getDefaultSensor(Sensor.TYPE_STEP_COUNTER);
            if (st != null) sm.registerListener(this, st, SensorManager.SENSOR_DELAY_UI);
        }
        web.evaluateJavascript("window.onNativeResume&&onNativeResume()", null);
    }

    @Override protected void onPause() { super.onPause(); if (sm != null) sm.unregisterListener(this); }

    @Override public void onSensorChanged(SensorEvent e) { if (!DailyService.running) StepStore.sample(this, e.values[0], System.currentTimeMillis()); }
    @Override public void onAccuracyChanged(Sensor s, int a) {}

    @Override public void onBackPressed() {
        web.evaluateJavascript("window.onNativeBack?onNativeBack():false", v -> { if (!"true".equals(v)) finish(); });
    }

    private String[] permsFor(String which) {
        if ("notif".equals(which)) return Build.VERSION.SDK_INT >= 33 ? new String[]{"android.permission.POST_NOTIFICATIONS"} : new String[0];
        if ("location".equals(which)) return new String[]{Manifest.permission.ACCESS_FINE_LOCATION, Manifest.permission.ACCESS_COARSE_LOCATION};
        if ("bglocation".equals(which)) return Build.VERSION.SDK_INT >= 29 ? new String[]{"android.permission.ACCESS_BACKGROUND_LOCATION"} : new String[0];
        if ("activity".equals(which)) return Build.VERSION.SDK_INT >= 29 ? new String[]{"android.permission.ACTIVITY_RECOGNITION"} : new String[0];
        return new String[0];
    }

    boolean has(String which) {
        for (String p : permsFor(which)) {
            if (p.equals(Manifest.permission.ACCESS_COARSE_LOCATION)) continue;
            if (checkSelfPermission(p) != PackageManager.PERMISSION_GRANTED) return false;
        }
        return true;
    }

    @Override
    public void onRequestPermissionsResult(int code, String[] perms, int[] res) {
        final String w = pendingPerm;
        final boolean ok = has(w);
        if (ok && ("activity".equals(w) || "location".equals(w) || "bglocation".equals(w))) DailyService.sync(this);
        if ("activity".equals(w) && ok) onResume();
        web.evaluateJavascript("window.onNativePerm&&onNativePerm('" + w + "'," + ok + ")", null);
    }

    private android.location.LocationListener locL;
    private boolean locDone;

    private void sendLoc(android.location.Location l) {
        String js = l == null ? "window.onNativeLoc&&onNativeLoc(null)"
            : String.format(java.util.Locale.US, "window.onNativeLoc&&onNativeLoc(%.6f,%.6f,%.0f)", l.getLatitude(), l.getLongitude(), l.hasAccuracy() ? l.getAccuracy() : 99f);
        web.evaluateJavascript(js, null);
    }

    private void findLocation() {
        final android.location.LocationManager lm = (android.location.LocationManager) getSystemService(Context.LOCATION_SERVICE);
        if (lm == null || !has("location")) { sendLoc(null); return; }
        try {
            android.location.Location best = null;
            for (String p : new String[]{"gps", "network", "passive"}) {
                android.location.Location l = lm.getLastKnownLocation(p);
                if (l != null && (best == null || l.getTime() > best.getTime())) best = l;
            }
            if (best != null) sendLoc(best);
            if (best != null && System.currentTimeMillis() - best.getTime() < 120000 && best.getAccuracy() < 50) return;
            if (locL != null) lm.removeUpdates(locL);
            locDone = false;
            final android.location.Location fallback = best;
            locL = new android.location.LocationListener() {
                public void onLocationChanged(android.location.Location l) {
                    if (locDone) return;
                    sendLoc(l);
                    if (l.getAccuracy() < 40) { locDone = true; lm.removeUpdates(this); }
                }
                public void onStatusChanged(String p, int s, Bundle b) {}
                public void onProviderEnabled(String p) {}
                public void onProviderDisabled(String p) {}
            };
            if (lm.isProviderEnabled("network")) lm.requestLocationUpdates("network", 1000, 0, locL);
            if (lm.isProviderEnabled("gps")) lm.requestLocationUpdates("gps", 1000, 0, locL);
            web.postDelayed(() -> { if (!locDone) { locDone = true; lm.removeUpdates(locL); if (fallback == null) sendLoc(null); } }, 25000);
        } catch (SecurityException e) { sendLoc(null); }
    }

    /* ---------- backup & restore (Backup.java) ---------- */
    private static final int REQ_SAVE = 41, REQ_OPEN = 42;
    private String pendingWeb;

    private void jsBackup(String status, String info) {
        final String js = "window.onNativeBackup&&onNativeBackup(" + org.json.JSONObject.quote(status) + "," + org.json.JSONObject.quote(info == null ? "" : info) + ")";
        web.post(() -> web.evaluateJavascript(js, null));
    }

    private String appVersion() {
        try { return getPackageManager().getPackageInfo(getPackageName(), 0).versionName; } catch (Exception e) { return ""; }
    }

    @Override
    protected void onActivityResult(int req, int res, Intent data) {
        super.onActivityResult(req, res, data);
        if (req != REQ_SAVE && req != REQ_OPEN) return;
        final android.net.Uri uri = data == null ? null : data.getData();
        if (res != RESULT_OK || uri == null) { jsBackup("cancel", ""); return; }
        if (req == REQ_SAVE) {
            final String w = pendingWeb; pendingWeb = null;
            new Thread(() -> {
                try { Backup.write(this, uri, w, appVersion()); jsBackup("saved", name(uri)); }
                catch (Exception e) { jsBackup("error", String.valueOf(e.getMessage())); }
            }).start();
        } else {
            new Thread(() -> {
                try {
                    final String w = Backup.read(this, uri);
                    runOnUiThread(() -> DailyService.sync(this));
                    final String js = "window.onNativeRestore&&onNativeRestore(" + org.json.JSONObject.quote(w) + ")";
                    web.post(() -> web.evaluateJavascript(js, null));
                } catch (IllegalArgumentException e) { jsBackup("notbackup", ""); }
                catch (Exception e) { jsBackup("error", String.valueOf(e.getMessage())); }
            }).start();
        }
    }

    private String name(android.net.Uri uri) {
        try (android.database.Cursor c = getContentResolver().query(uri, new String[]{android.provider.OpenableColumns.DISPLAY_NAME}, null, null, null)) {
            if (c != null && c.moveToFirst()) return c.getString(0);
        } catch (Exception ignored) {}
        return "";
    }

    class Bridge {
        @JavascriptInterface public boolean isNative() { return true; }
        /** Saves a backup file; the user picks where (phone, Google Drive, …). Answers via onNativeBackup(status, info). */
        @JavascriptInterface public void backupExport(final String webJson, final String fileName) {
            runOnUiThread(() -> {
                pendingWeb = webJson;
                Intent i = new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE)
                    .setType("application/json").putExtra(Intent.EXTRA_TITLE, fileName);
                try { startActivityForResult(i, REQ_SAVE); } catch (Exception e) { jsBackup("error", e.getMessage()); }
            });
        }
        /** Opens a backup file and restores it. Answers via onNativeRestore(webJson) or onNativeBackup(status, info). */
        @JavascriptInterface public void backupImport() {
            runOnUiThread(() -> {
                Intent i = new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("*/*");
                try { startActivityForResult(i, REQ_OPEN); } catch (Exception e) { jsBackup("error", e.getMessage()); }
            });
        }
        @JavascriptInterface public boolean hasPerm(String which) { return has(which); }
        @JavascriptInterface public void requestPerm(final String which) {
            runOnUiThread(() -> {
                String[] p = permsFor(which);
                pendingPerm = which;
                if (p.length == 0 || has(which)) web.evaluateJavascript("window.onNativePerm&&onNativePerm('" + which + "',true)", null);
                else requestPermissions(p, 7);
            });
        }
        @JavascriptInterface public void setReminders(String json) { Reminders.save(MainActivity.this, json); }
        @JavascriptInterface public void testNotification() { Reminders.notify(MainActivity.this, 1999, Lang.t(MainActivity.this, "Reminders are on ✅", "Напомнянията са включени ✅"), Lang.t(MainActivity.this, "You will get water and meal reminders at the planned times.", "Ще получаваш напомняния за вода и хранене в планираните часове.")); }
        @JavascriptInterface public String getSteps() { return StepStore.json(MainActivity.this, sm != null && sm.getDefaultSensor(Sensor.TYPE_STEP_COUNTER) != null); }
        @JavascriptInterface public boolean startTracking(String type, double kg) {
            if (!has("location")) return false;
            Intent i = new Intent(MainActivity.this, TrackService.class).putExtra("type", type).putExtra("kg", kg);
            if (Build.VERSION.SDK_INT >= 26) startForegroundService(i); else startService(i);
            return true;
        }
        @JavascriptInterface public String trackState() { return TrackService.stateJson(false); }
        @JavascriptInterface public boolean historyOn() { return HistoryService.wanted(MainActivity.this); }
        @JavascriptInterface public boolean setHistory(boolean on) {
            HistoryService.setWanted(MainActivity.this, on);
            DailyService.sync(MainActivity.this);
            return !on || has("location");
        }
        @JavascriptInterface public void setLang(String l) { DailyService.prefs(MainActivity.this).edit().putString("lang", "bg".equals(l) ? "bg" : "en").apply(); if (DailyService.instance != null) DailyService.instance.updateNotif(true); }
        @JavascriptInterface public void setStepsAuto(boolean on) { DailyService.setStepsWanted(MainActivity.this, on); DailyService.sync(MainActivity.this); }
        @JavascriptInterface public void setProfile(double heightCm, String sex, double kg) {
            DailyService.prefs(MainActivity.this).edit().putFloat("h", (float) heightCm).putString("sex", sex).putFloat("kg", (float) kg).apply();
        }
        @JavascriptInterface public String historyDay(String date) { return HistoryService.day(MainActivity.this, date); }
        @JavascriptInterface public String historyDays() { return HistoryService.days(MainActivity.this); }
        @JavascriptInterface public void deleteHistory() { HistoryService.deleteAll(MainActivity.this); }
        @JavascriptInterface public void openUrl(String url) {
            runOnUiThread(() -> { try { startActivity(new Intent(Intent.ACTION_VIEW, android.net.Uri.parse(url))); } catch (Exception ignored) {} });
        }
        /** Street address for a place; answers via window.onNativeGeo(id, text). */
        @JavascriptInterface public void geocode(final String id, final double lat, final double lon) {
            new Thread(() -> {
                String t = "";
                try {
                    if (android.location.Geocoder.isPresent()) {
                        java.util.List<android.location.Address> a = new android.location.Geocoder(MainActivity.this).getFromLocation(lat, lon, 1);
                        if (a != null && !a.isEmpty()) {
                            android.location.Address x = a.get(0);
                            t = x.getMaxAddressLineIndex() >= 0 ? x.getAddressLine(0) : (x.getThoroughfare() + " " + x.getLocality());
                        }
                    }
                } catch (Exception ignored) {}
                final String js = "window.onNativeGeo&&onNativeGeo(" + org.json.JSONObject.quote(id) + "," + org.json.JSONObject.quote(t == null ? "" : t) + ")";
                web.post(() -> web.evaluateJavascript(js, null));
            }).start();
        }
        @JavascriptInterface public String trackPoints(int from) { return TrackService.ptsFrom(from); }
        /** Finds the current position; answers via window.onNativeLoc(lat, lon, accuracy) or onNativeLoc(null). */
        @JavascriptInterface public void requestLocation() { runOnUiThread(() -> findLocation()); }
        @JavascriptInterface public String stopTracking() {
            String s = TrackService.stateJson(true);
            stopService(new Intent(MainActivity.this, TrackService.class));
            TrackService.reset();
            TrackService.clearCheckpoint(MainActivity.this);
            return s;
        }
    }
}
