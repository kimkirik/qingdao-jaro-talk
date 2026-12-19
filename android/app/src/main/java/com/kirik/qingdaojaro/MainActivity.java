package com.kirik.qingdaojaro;

import android.content.ClipData;
import android.content.ClipboardManager;
import android.content.Context;
import android.os.Bundle;
import android.speech.tts.TextToSpeech;
import android.speech.tts.UtteranceProgressListener;
import android.webkit.JavascriptInterface;
import android.webkit.WebView;
import com.getcapacitor.BridgeActivity;
import java.util.Locale;

public class MainActivity extends BridgeActivity {
    private TextToSpeech tts;
    private boolean ttsReady = false;

    @Override
    public void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        tts = new TextToSpeech(this, status -> {
            if (status == TextToSpeech.SUCCESS) {
                ttsReady = true;
                tts.setLanguage(Locale.SIMPLIFIED_CHINESE);
                tts.setOnUtteranceProgressListener(new UtteranceProgressListener() {
                    @Override public void onStart(String id) {}
                    @Override public void onDone(String id) { notifyDone(); }
                    @Override public void onError(String id) { notifyDone(); }
                });
            }
        });

        if (this.bridge != null && this.bridge.getWebView() != null) {
            WebView webView = this.bridge.getWebView();
            webView.addJavascriptInterface(new AndroidTTSBridge(), "AndroidTTS");
            webView.addJavascriptInterface(new ClipboardBridge(), "AndroidClipboard");
        }
    }

    private void notifyDone() {
        runOnUiThread(() -> {
            try {
                if (bridge != null && bridge.getWebView() != null) {
                    bridge.getWebView().evaluateJavascript("window.__zhTtsDone && window.__zhTtsDone()", null);
                }
            } catch (Exception ignored) {
            }
        });
    }

    public class AndroidTTSBridge {
        @JavascriptInterface
        public void speak(String text, String lang, double rate) {
            if (!ttsReady || tts == null || text == null) { notifyDone(); return; }
            runOnUiThread(() -> {
                try {
                    int r = tts.setLanguage(Locale.SIMPLIFIED_CHINESE);
                    if (r == TextToSpeech.LANG_MISSING_DATA || r == TextToSpeech.LANG_NOT_SUPPORTED) {
                        tts.setLanguage(Locale.CHINESE);
                    }
                    tts.setSpeechRate((float) Math.max(0.5, Math.min(1.5, rate)));
                    tts.speak(text, TextToSpeech.QUEUE_FLUSH, null, "qjt_utt");
                } catch (Exception e) {
                    notifyDone();
                }
            });
        }

        @JavascriptInterface
        public void stop() {
            if (tts != null) {
                runOnUiThread(() -> {
                    try { tts.stop(); } catch (Exception ignored) {}
                });
            }
        }
    }

    public class ClipboardBridge {
        @JavascriptInterface
        public void copy(String text) {
            runOnUiThread(() -> {
                try {
                    ClipboardManager cm = (ClipboardManager) getSystemService(Context.CLIPBOARD_SERVICE);
                    cm.setPrimaryClip(ClipData.newPlainText("qingdao-jaro-talk", text));
                } catch (Exception ignored) {
                }
            });
        }
    }

    @Override
    public void onDestroy() {
        if (tts != null) {
            tts.stop();
            tts.shutdown();
        }
        super.onDestroy();
    }
}
