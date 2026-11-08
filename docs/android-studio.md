# Android Studio

The native project is `artifacts/jobcaptain-mobile/android`. Open that folder in Android Studio. It was generated with `expo prebuild -p android` from the Expo app in the same directory. Package name: `ai.aqionlabs.jobcaptain`.

This environment has no Android SDK, so no APK was built and nothing was signed. From a machine with Android Studio:

```bash
cd artifacts/jobcaptain-mobile
# EXPO_PUBLIC_DOMAIN is the API host with no https:// prefix.
# EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY is the Clerk publishable key.
pnpm exec expo prebuild -p android
```

Then in Android Studio: Build > Build Bundle(s) / APK(s) > Build APK(s). Use a debug keystore for a local install. Do not upload to Play Console from this step.

`android/local.properties` is gitignored because it contains the SDK path on your machine. Android Studio writes it when you open the project.

The app talks to the API. Mailbox connect opens the provider in the browser and returns to `jobcaptain-mobile://mailbox`. A draft is saved only after you tap Save to Gmail Drafts or Save to Outlook Drafts, and only when the server has OAuth credentials.
