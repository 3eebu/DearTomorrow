# Phase 3 · Private accounts and cloud reliability

The revision was built from the approved refinement branch. The original audit and its protected staging deployment are separate from this candidate.

## Phase 3.1 · Protected Preview acceptance

Verified on 1 December 2026 against the [protected Phase 3.1 Preview](https://dear-tomorrow-git-phase-3-1-preview-biyabeebu-8063.vercel.app) at `a5483cc08117015ab69a24b08b3ad2dec2b4e8aa` (Vercel deployment `dpl_2YXqfTJQWEmiq2Br6LpL2Zw9cmSB`). Vercel Authentication reported All Deployments. An anonymous request to each of the Preview branch alias, its immutable deployment URL, and the custom domain received a 302 to Vercel Authentication. The custom domain serves the separate staging revision `8f1dce4`.

| Check | Actual result |
| --- | --- |
| DT-QA-08 · Large transfers | A 5,644,056-byte fictional book with four JPEGs and a WAV passed staged upload, single commit, duplicate completion rejection and byte-for-byte retrieval. The first run encountered a connection reset during seeding. A targeted rerun passed the upload. |
| DT-QA-08 · Recovery and backups | The browser aborted the second fragment and exposed Retry saving. The old revision and its photos remained readable, a double click on retry committed once, and a reload during a later transfer kept the last saved revision. A backup downloaded from the library validated and re-imported with all photo and audio bytes. |
| DT-QA-09 · Google OAuth | The real Google button led to the hosted callback (HTTP 307 at 19:42 PKT) and authenticated My Space. Settings and Sign out appeared, and three reloads kept the session. The browser reused its existing Google session. A new consent screen and first-time Google onboarding were outside this run. Apple was absent from the login screen. Actual email signup, confirmation and recovery previously passed on Preview `23a844b`. The custom domain still needs its own release-origin verification. |
| Pairing and sharing | Two disposable accounts recovered from rejected outdated lookup and invitation actions, paired through the ID-only UI, and shared a specific book. The other private book stayed inaccessible. The authorized partner's reader decoded its photo. Direct application reads returned 404 before sharing, after revocation and after disconnect. Copying a guest book retained the original, and repeating the copy added no duplicate. |
| Scheduled letters | A paired recipient was denied before sharing. After sharing, the future-dated letter returned locked metadata and no content. A saved revision with an elapsed opening time became readable. This checked the authorization boundary using a schedule change across the cutoff. |
| DT-QA-16 · Account closure | A disposable password account rejected the incorrect password, then closed with the correct password and had no remaining Storage objects. An earlier test with a media-heavy account exceeded the browser's 30-second redirect timeout. Its fixture was absent on follow-up. A focused rerun waited for navigation to commit and verified closure with 15 photographed books, empty owner Storage, and intact photo bytes in a separate account. Real Google-only closure still requires a disposable Google identity and access to its password-setup email. |

Authenticated browser tests used Vercel's CLI-provided temporary access in isolated contexts. The project continued to deny anonymous access. The suite used only the designated development Supabase project, fictional accounts and synthetic media. The 104 automated tests, lint and standalone TypeScript check passed. The exact Preview build reached Ready on Vercel. [Hosted responsiveness measurements](PHASE_5.md#protected-preview-follow-up)


## Custom-domain release verification

On 2 December 2026, the approved Git push fast-forwarded `staging` from `8f1dce45366214c6a19f1ed617699d024f13617e` to `a5483cc08117015ab69a24b08b3ad2dec2b4e8aa`. [deartomorrow.site](https://deartomorrow.site) serves the ready Vercel Preview `dpl_754sW7M1DWn7PPyutHZGqLxXrZRy`. The previous ready deployment `dpl_HUVeyQPseKJFrLrwqFUyeCKuMJvt` is retained for rollback. The custom domain and both immutable deployments redirected anonymous login requests to Vercel Authentication. The project continued to report All Deployments protection.

The staging environment's canonical origin equals `https://deartomorrow.site`. A Supabase CLI dry run confirmed the exact allowlist entries `https://deartomorrow.site/auth/confirm` and `https://deartomorrow.site/auth/callback`. The live Google button sent the browser through Supabase to Google with `https://ryubhqpqfwuwrtyomsmz.supabase.co/auth/v1/callback` as Google's return URI. The Supabase request carried the exact application callback.

On the deployed custom domain, an isolated Edge run verified the signed-out My Space redirect and the enabled native signup form. A generated signup confirmation link reached Welcome, completed onboarding, and opened authenticated My Space and Settings. A generated recovery link reached the reset form. Setting a new password ended the session, and signing in with the new password restored the same account after reload. These generated links establish route and session behavior. Actual inbox receipt and closure of a real disposable Google-only identity remain pending.

On 2 December at 17:31 PKT, a real Google sign-in on the custom domain reached `/auth/callback` (HTTP 307) and then My Space. The browser showed authenticated account navigation after reloading. Supabase recorded a matching sign-in for an existing Google-linked account. First-time consent and first-time Google onboarding remain pending for a verified disposable identity.

DT-QA-08 passed on the custom domain. The 5,644,056-byte book staged in three fragments, rejected duplicate completion and restored the original media bytes. The browser interrupted a fragment, confirmed the old revision remained readable, retried once, and retained the saved revision after reloading during a later transfer. The first full run timed out waiting for a backup re-import. A focused rerun completed the re-import as a new document with identical photo and audio bytes. The partner received those bytes after an explicit share and was denied before the share and after revocation.

## DT-QA-07

- The book shelf uses an authorized metadata projection. Opening, editing, duplicating, archiving, and exporting hydrate only the chosen book. Existing books work without a migration. The shelf uses the saved cover color, material, title, and subtitle. The full cover design and its photos open with the book.
- The Memory Tree index includes the text and settings needed for the calendar, filters, and timeline. It defers private photographs until the corresponding memory is selected. Whole-tree saves and full backups retrieve that tree’s existing photos as needed. Saving and exporting a full tree still scale with that tree’s media size.
- Individual reads check the workspace revision before using the returned content. Writes use the same optimistic revision check and owned-document scope as before. Full private artwork remains in the existing Storage bucket.

### Browser performance

Five fresh 390 × 844 Edge sessions per case on a loopback production build connected to the hosted development backend. The baseline replays the previous summary plus full-document reads in batches of four. Candidate time starts at navigation and ends at a usable shelf or at the tree index and its first selected photograph. Baseline time starts with the first data request and ends when all responses are decoded. Baseline JS heap is from the replay page, and candidate heap includes the actual editor shell. These are different kinds of timing and memory measurements. Transfer bytes count private API responses as measured by the browser, including response headers.

| Library | Read path | Requests | Transfer bytes | Load median / p95 | JS heap median / p95 | Longest task median / p95 |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| 1 book | Previous data read | 2 | 134,697 | 1,125 / 4,878 ms | 4.00 / 4.01 MB | 0 / 0 ms |
| 1 book | Candidate page | 1 | 554 | 2,360 / 2,752 ms | 4.93 / 4.97 MB | 58 / 64 ms |
| 13 books | Previous data read | 14 | 5,723,704 | 5,483 / 20,725 ms | 11.54 / 11.55 MB | 0 / 0 ms |
| 13 books | Candidate page | 1 | 958 | 2,095 / 2,181 ms | 5.19 / 5.19 MB | 0 / 55 ms |
| 1 memory | Previous data read | 2 | 134,667 | 1,074 / 1,135 ms | 3.97 / 4.00 MB | 0 / 0 ms |
| 1 memory | Candidate page | 3 | 135,019 | 2,258 / 3,054 ms | 7.54 / 7.68 MB | 57 / 61 ms |
| 33 memories across 2 trees | Previous data read | 3 | 4,402,407 | 13,700 / 17,292 ms | 9.58 / 9.58 MB | 0 / 0 ms |
| 33 memories across 2 trees | Candidate page | 4 | 137,090 | 4,173 / 16,217 ms | 8.37 / 8.66 MB | 53 / 63 ms |

With five samples, p95 is the largest observed value. A zero long-task reading means no task over the browser observer threshold was reported. The 13-book corpus included one media-heavy book and twelve small books. The shelf fetched no photographs or audio. The large tree fetched one selected photograph and left the remaining 32 deferred. Its p95 included a slow request during a run alongside another fictional upload test. The browser loaded and decoded a second memory’s photo and saved Calendar view with all 32 original photo values in the active tree intact. [Aggregate measurements](evidence/phase-3/results.json)

## DT-QA-08

Large browser saves exercise the same fragment transport on loopback and HTTPS. A fragment requires a staging acknowledgment. Save success requires the next workspace revision or the existing import receipt on a repeated import. A canceled or missing fragment cannot acknowledge a save. If the final response is lost after the database commits, reopen the library and compare the saved version before retrying.

The 5,644,056-byte fictional backup contained four JPEGs and a 45-second WAV. It saved, restored identical bytes, and rejected duplicate completion. A browser request aborted the second fragment of an import. The retry control showed up and the preceding revision and its files remained readable. A double click on Retry advanced the revision once. Reloading during a subsequent second fragment retained the preceding saved revision. A downloaded backup validated and re-imported with all photograph and audio bytes. The paired recipient got identical bytes after the grant and got 404 before sharing and after revocation.

The application, Auth project, Postgres and private Storage can be exercised with a loopback production build. The Vercel gateway remains a separate release gate. Authorize a protected candidate deployment and confirm the intended HTTPS origin and exact commit before repeating the large upload, interruption, refresh, retry, download, re-import, partner read and revocation there.

## DT-QA-09

The existing hosted development regression confirmed generated verification and recovery links, the verified-session gate, onboarding, login after password recovery, pairing, logout behavior and session restoration. The responsive account browser suite exercised invalid and canceled OAuth callbacks, malformed codes and an exchange missing its browser’s PKCE state. Generated links exercise callback logic without demonstrating email delivery.

The existing [staging alias](https://deartomorrow.site/) returned an anonymous 302. The audit identified that alias as serving an earlier revision. The Phase 3 candidate was not deployed or verified there. On protected staging, verify the Supabase allowlist contains the precise release origin’s `/auth/confirm` and `/auth/callback`, the Google client’s redirect points to the designated Supabase provider callback, and the consent screen permits the approved test user. Verify confirmation and recovery templates against actual received messages. Record timestamps, outcome, release SHA and redirect route. Keep mailbox credentials, message contents and tokens out of the evidence.

On 28 November 2026, Supabase Auth logged one successful signup at 14:19:15 UTC and two requests for the same address rejected by its per-address email cooldown. Resend recorded delivery. The delivered link pointed first to the Supabase verification endpoint and specified the staging origin as its return address. The Auth record was still unconfirmed when inspected. The protected Preview at `7f4e22d` blocked anonymous callback access with Vercel Authentication, and the approved Chrome session reached the application callback.

The hosted confirmation template used the default verification link. The template was updated to send the configured application callback the token hash and email verification type, and the change persisted after a dashboard reload. The signup form now prevents repeated submissions while a request is pending and shows where to look for an already dispatched confirmation message.

Later on 28 November, the protected Preview at `187c422` returned HTTP 409 for two signup submissions. Vercel reported an unrecognized Server Action on both requests. Supabase recorded zero new accounts, confirmation sends or confirmation audit events during the failure window. Production builds of `7f4e22d` and `187c422` both handled a fresh form. Sending the previous build’s signup action identifier to the newer build reproduced the 409 and error page. Signup now uses a stable same-origin POST endpoint with the existing Supabase rate limits.

On 29 November, the protected Preview at `23a844b` logged one registration POST to `/signup/submit` with HTTP 303 at 02:09:52 PKT. Supabase recorded one signup and confirmation dispatch to the exact Preview callback. The browser opened `/auth/confirm` at 02:10:23 PKT, and Supabase accepted verification with HTTP 200, marked the email confirmed and recorded the sign-in. The user reached `/welcome` and authenticated `/my-space` on the same Preview. The fresh message's link was used successfully. The test window contained zero duplicate signup POSTs, HTTP 409s, Auth email rate-limit events or generated-link requests.

The same test account completed real password recovery on `23a844b`. At 02:29:53 PKT, Supabase accepted the recovery request with the Preview callback. At 02:30:05 it accepted the email link and issued a recovery session. Vercel recorded the callback redirect and successful reset-page load. At 02:32:16, Supabase confirmed the password update and global logout. Password-grant sign-ins succeeded at 02:33:46 and 02:33:51, with two matching new session records for the test account and successful hosted My Space requests. Google consent and verification on the release origin remain open. See the [Phase 5 performance backlog](PHASE_5.md) for response and interaction measurements.

### Account operations across deployments

The protected Preview at `23a844b` builds `POST /signup/submit`. The source and production browser regression show that the email signup form submits a native request without a Server Action identifier. Anonymous GET and POST requests to the hosted endpoint were redirected to Vercel Authentication.

| Operation | Outdated browser behavior |
|---|---|
| Password sign-in, recovery email request, Google sign-in initiation | Each uses a Server Action. The production browser test reproduced HTTP 409 before the provider call on each path. The error screen reloads with GET and requires a fresh submission. |
| Password reset, sign-out, account closure, profile edits, sharing, and accepting or revoking a connection | These forms use Server Actions and carry the same deployment risk. The shared error screen reloads the page without replaying the rejected submission. Repeat sensitive operations only after reviewing the refreshed account state. |
| Account lookup and sending a connection request | The interactive form catches these errors before the shared error screen. Its stale-action handling offers a page reload and prevents retry against the stale page. |
| Email and OAuth callback routes, private API reads and writes | These use stable HTTP routes and have no Server Action identifier. Their session, token, ownership and revision checks still apply. |

A tab loaded before the corrected build can still display its older error UI until the next full navigation.

## DT-QA-16

Settings offers a password setup link to the verified address on the current account. After using the recovery link, the owner sets a password, signs in, returns to Settings and enters the password again with `DELETE`. Password-based closure retains the same confirmation. The reset action and page require a short-lived, server-signed proof bound to the recovered session. A regular authenticated session cannot use the application’s reset action alone. [Supabase supports adding a password to an OAuth account](https://supabase.com/docs/guides/auth/auth-identity-linking#how-to-add-emailpassword-sign-in-to-an-oauth-account).

The customer closure form rejected an incorrect password. It then removed the fictional owner’s Auth identity and private Storage objects when the correct password was entered. The partner’s independently owned book and media bytes remained readable. A separate confirmed account created without a password completed the same closure flow after using a generated recovery link.

Use a fresh Google-only disposable identity to verify the complete route on the release origin, including receipt of the setup message and deletion through Settings. The founder needs to authorize protected staging, provide Vercel tester access, and make an approved disposable mailbox and Google consent identity available. Supabase custom SMTP, a verified sender and the confirmation and recovery templates must be working on that project.

## Reproducing the local evidence

Build with Node 22 and the designated development configuration. Start the production build on loopback. Set `DT_TEST_SUPABASE_HOSTED_REF` to the authorized development project and supply the test browser path in `ACCOUNTS_CHROMIUM` and, if needed, the Playwright module path in `ACCOUNTS_PLAYWRIGHT`. Run `node --env-file=.env.local tests/accounts-phase3.browser.cjs`. The runner creates and removes only its own disposable identities and Storage objects. Set `PHASE3_RESULTS` for the redacted aggregate evidence. The existing account API and browser regressions remain separate runners.

## Regression coverage

- Production build, lint, standalone type checking and all 100 automated tests passed on the reconciled candidate. The suite includes disposable PostgreSQL coverage for paired-account transitions, explicit sharing, stale revisions, idempotent imports, timed visibility, revocation and private Storage. It also checks the recovery proof and rejection of unconfirmed transport acknowledgments.
- The current candidate passed the hosted development Auth and RLS integration runner with three fictional accounts. The separate browser runner passed device copy with its photograph, retention of the guest original, idempotent retry, pairing, selective sharing, photo read, revocation and disconnect.
- Edge verified the unauthenticated boundary, fixed callback origin and responsive signup, login and recovery at desktop and mobile widths. The passwordless fixture was able to deny a regular-session reset, consume a generated recovery link, reject replay of that link, sign in with the new password and close successfully through Settings.
