# Re:Charge

Application de suivi personnel des batteries physique, mentale, émotionnelle et sociale.

## Développement

- `npm install`
- `npm run build`
- `npx cap add android`
- `npx cap sync android`
- `cd android && ./gradlew assembleDebug`

Les données sont stockées localement dans IndexedDB sur l'appareil. Les rappels utilisent les notifications locales Android via Capacitor Local Notifications.

Le workflow GitHub Actions `.github/workflows/android.yml` construit un APK debug à chaque push sur `main` ou à la demande (`workflow_dispatch`). L'APK est disponible dans les artefacts du workflow.
