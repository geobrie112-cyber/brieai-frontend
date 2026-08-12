# Android Release Signing

The Android application ID is:

```text
com.brieai.app
```

Before Play Store release:

1. Generate a private upload keystore outside source control.
2. Store passwords in local Gradle properties or CI secrets.
3. Replace debug signing in `android/app/build.gradle.kts`.
4. Recreate any Firebase/OAuth/app-link configuration for `com.brieai.app`.

Do not commit:

- keystores
- passwords
- `key.properties`
- Play Console credentials
