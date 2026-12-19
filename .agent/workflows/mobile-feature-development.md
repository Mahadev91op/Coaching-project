# Workflow: Mobile Feature Development

1. **Consult rules:** Read `05-react-native-expo-rules.md`, `10-ui-ux-design-rules.md`, and `15-accessibility-rules.md`.
2. **Verify packages:** Reuse `@devsamp/types`, `@devsamp/validation`, `@devsamp/api-client`, and `@devsamp/ui-mobile`. Never import `@devsamp/ui-web` or `@devsamp/database`.
3. **Organize code:** Put screens thinly under `apps/mobile/app/` and feature logic/components under `apps/mobile/features/<feature>/`.
4. **Handle states:** Implement loading, empty, error (retry), and success views.
5. **Check security:** Keep tokens in secure storage; never put secrets in `EXPO_PUBLIC_*`.
6. **Verify:** Run `pnpm --filter @devsamp/mobile typecheck` and `lint`.
