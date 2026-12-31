/**
 * Copy-paste code for the Android setup guide. Plain functions (no React), like
 * guide-snippets.ts for iOS, so the exact text is unit tested. The code must
 * match the public API of the Android SDK (project api-observability-android).
 */

export const ANDROID_CONFIG_FILE_NAME = "api-observability.json";

/** The two files a developer copies from the Android SDK folder into the app module. */
export const ANDROID_SDK_FILE_NAME = "api-observability-sdk.aar";
export const ANDROID_GRADLE_SCRIPT_NAME = "api-observability.gradle";

/** The file the SDK reads from app/src/main/assets/ when the app starts. */
export function androidConfig(values: { apiKey: string; baseUrl: string }): string {
  return JSON.stringify({ apiKey: values.apiKey, baseUrl: values.baseUrl }, null, 2) + "\n";
}

export const androidGradleCode = `// Below the plugins { } block:
apply(from = "${ANDROID_GRADLE_SCRIPT_NAME}")

dependencies {
    implementation(files("libs/${ANDROID_SDK_FILE_NAME}"))
}`;

export const androidGroovyGradleCode = `// Below the plugins { } block:
apply from: '${ANDROID_GRADLE_SCRIPT_NAME}'

dependencies {
    implementation files('libs/${ANDROID_SDK_FILE_NAME}')
}`;

export const androidStartCode = `import android.app.Application
import com.apiobservability.sdk.APIObservability

class MyApp : Application() {
    override fun onCreate() {
        super.onCreate()
        // Your own check for this user. false = nothing is captured or sent.
        val isSdkEnabled = true
        if (isSdkEnabled) APIObservability.start(this)
    }
}`;

export const androidManifestCode = `<application
    android:name=".MyApp"
    ... >`;

export const androidUserCode = `// After login and signup, and when the email changes
APIObservability.setUser(id = user.id, email = user.email, loginType = "google")

// After logout
APIObservability.setUser(null)`;

export const androidInterceptorCode = `val client = OkHttpClient.Builder()
    // ... the interceptors you already have
    .addInterceptor(APIObservabilityInterceptor()) // last, so it sees the headers the others add
    .build()

// Retrofit: use that client
val retrofit = Retrofit.Builder()
    .baseUrl(baseUrl)
    .client(client)
    .build()`;

export const androidOptionsCode = `val config = APIObservabilityConfig().apply {
    captureBodies = true                  // false: no request and response bodies at all
    maxBodyBytes = 1_000_000              // larger bodies are left out
    ignoredHosts = setOf("maps.example.com")
    sensitiveHeaders += "x-session"       // added to the default list
    sensitiveBodyKeys += "card_number"
    captureLogcat = true                  // Log.d, Timber and println in Realtime and Saved logs
    logToConsole = BuildConfig.DEBUG      // what the SDK does, in Logcat
}
APIObservability.start(this, config)`;

export const androidEventCode = `APIAnalytics.logEvent("add_to_cart", mapOf("sku" to "A1", "price" to 9.99))

// An error the app handled itself
APIAnalytics.logError(error, context = "checkout")`;

export const androidScreenCode = `@Composable
fun CartScreen() {
    LaunchedEffect(Unit) { APIAnalytics.logScreen("Cart") }
    // ...
}`;

/** One place for all screens of a Navigation Compose app. */
export const androidNavigationCode = `LaunchedEffect(navController) {
    navController.currentBackStackEntryFlow.collect { entry ->
        // The route pattern ("product/{id}"), so an ID never becomes a screen name.
        entry.destination.route?.let { APIAnalytics.logScreen(it) }
    }
}`;

export const androidLogCode = `APILog.info("Checkout opened")
APILog.error("Payment failed: $reason")`;

export const androidPlayerCode = `val player = ExoPlayer.Builder(context).build()
APIPlayerObserver.attach(player) // once per player

val item = MediaItem.Builder()
    .setUri(url)
    .setMediaId("movie-42")
    .setMediaMetadata(MediaMetadata.Builder().setTitle("Trailer").build())
    .build()`;

export const androidCrashTestCode = `if (BuildConfig.DEBUG) {
    Button(onClick = { throw IllegalStateException("Test crash") }) { Text("Test crash") }
}`;

export const androidReleaseBuildCode = `./gradlew assembleRelease   # or bundleRelease for the Play Store`;

export const androidObsignoreExample = `# Paths (from the project folder) that are never uploaded
app/src/main/java/com/company/app/Secrets.kt
vendor`;

/**
 * Sends the audio, subtitle and quality options of a stream as one event. Media3 has
 * already downloaded and parsed the manifest, so nothing is loaded a second time.
 */
export const androidPlayerAnalyticsCode = `import androidx.annotation.OptIn
import androidx.media3.common.Player
import androidx.media3.common.Timeline
import androidx.media3.common.util.UnstableApi
import androidx.media3.exoplayer.ExoPlayer
import androidx.media3.exoplayer.hls.HlsManifest
import com.apiobservability.sdk.APIAnalytics

/** Sends \`player_manifest_loaded\` once per video. Never changes the player. */
@OptIn(UnstableApi::class)
class PlayerAnalytics private constructor(private val player: ExoPlayer) : Player.Listener {

    private var lastUrl: String? = null

    override fun onTimelineChanged(timeline: Timeline, reason: Int) {
        val playlist = (player.currentManifest as? HlsManifest)?.multivariantPlaylist ?: return
        // A live stream reloads its manifest every few seconds: report each video once.
        if (playlist.baseUri == lastUrl) return
        lastUrl = playlist.baseUri

        APIAnalytics.logEvent(
            "player_manifest_loaded",
            mapOf(
                "content_id" to (player.currentMediaItem?.mediaId ?: "unknown"),
                "audio_tracks" to listText(playlist.audios.map { it.name }),
                "audio_track_count" to playlist.audios.size,
                "subtitle_tracks" to listText(playlist.subtitles.map { it.name }),
                "subtitle_count" to playlist.subtitles.size,
                "video_qualities" to listText(playlist.variants.map { "\${it.format.height}p \${it.format.bitrate / 1000}kbps" }),
                "quality_count" to playlist.variants.size,
            ),
        )
    }

    /** Event values are single texts, so lists are joined and kept short. */
    private fun listText(names: List<String>): String = names.distinct().joinToString(", ").take(500)

    companion object {
        fun attach(player: ExoPlayer) = player.addListener(PlayerAnalytics(player))
    }
}`;
