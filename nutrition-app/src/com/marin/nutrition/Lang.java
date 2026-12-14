package com.marin.nutrition;

import android.content.Context;

/** Language of native texts (notifications). Set from the app with Android.setLang("en"|"bg"). */
public class Lang {
    static boolean bg(Context c) {
        String l = DailyService.prefs(c).getString("lang", null);
        if (l == null) l = java.util.Locale.getDefault().getLanguage();
        return "bg".equals(l);
    }
    static String t(Context c, String en, String bg) { return bg(c) ? bg : en; }
}
