# Phase 5 performance backlog

## Protected Preview baseline

Measured on 29 November 2026 at `23a844b` in the in-app browser with Vercel Authentication. Browser timings measure tool-observed elapsed time from navigation or click to the corresponding visible heading or message. They include automation overhead. Full-document visits use the existing signed-in browser profile and may reuse browser caches. The repeated transitions run in the same tab. The queryable Vercel request logs expose edge routing and status but no function duration, and the function-duration query requires Observability Plus. These measurements cannot identify a Vercel cold start.

| Hosted browser sample | Observed time |
|---|---:|
| Full-document login, one observation | 1,539 ms |
| Full-document recovery, first and repeat observation | 763 ms, 563 ms |
| Login to recovery, first and two repeat clicks | 439 ms, 408 ms, 406 ms |
| Recovery to login, first and two repeat clicks | 1,367 ms, 1,275 ms, 946 ms |
| Login click to validation notice, three probes with no Auth call | 1,495 ms, 1,386 ms, 1,607 ms |

The live login button remained enabled when first checked after each submission and had no visible pending state. The invalid-input probes returned before the Supabase password grant. Vercel logged six reads of `/api/account-session` during the 13-second probe window. Supabase logged five provider-settings reads at 0.1–0.2 ms of provider processing each. Returning to login invokes that extra provider request. Its provider processing time accounts for little of the observed transition delay.

| Supabase Auth sample | Provider processing time |
|---|---:|
| Recovery email request | 2,377 ms |
| Recovery-token verification | 44 ms |
| Password update | 198 ms |
| Successful password grants, first and repeat | 1,748 ms, 419 ms |
| Auth user reads, 78 successful requests | 3 ms median, 55 ms p95 |

The Vercel timestamps for the first successful login POST and following My Space document request were about 4.88 seconds apart. The equivalent recovery POST-to-page and password-update POST-to-login gaps were about 3.30 and 5.05 seconds. These gaps include the action, its redirect, and the follow-up request. The remaining time beyond Supabase processing includes network and application work that this sample cannot separate.

## Authentication changes on the refinement branch

Login, recovery, reset and social sign-in now show an accessible pending state and disable the submit button while the action is in flight. Local production browser checks held the server response and detected the pending labels within 28–61 ms. Account navigation skips the redundant initial `pageshow` fetch and still checks on back-forward cache restore, focus, visibility and route changes.

Login and signup can reuse public provider settings with a 60-second revalidation interval. OAuth initiation still checks current provider settings before redirecting. In a newly started loopback production build, the first measured login document reached first byte in 1,456 ms. Five further loads across three browser contexts reached first byte in 9–14 ms. First paint followed the response by 194 ms on the first visit and 33–66 ms on the later visits. Each load recorded 44 resource entries, one account-session request and zero browser long tasks in this sample. The protected Preview still serves `23a844b`. Hosted validation of these changes requires an approved Preview build.

## Remaining work

- Separate regional network time, function initialization and application work on a protected build. Collect fresh-profile and repeat sessions with browser Navigation Timing and a known deployment, and correlate them with per-request function start type where available. Keep all timing telemetry free of account details and secrets.
- Measure how much navigation prefetching contributes to account traffic. Profile same-focus and visibility bursts and the account navigation and private-content boundary together. Maintain a fresh ownership check before displaying private content after a session change.
- Measure click-to-feedback and interaction-to-next-paint on mid-range phones and WebKit, especially during Memory Tree activity and book turns. Compare network wait, hydration and animation work independently. Preserve the approved animations and reduced-motion behavior.
- Rerun the authenticated navigation and recovery baseline on the approved Preview and release origins. Confirm the provider-settings cache, redirect chain, and protected route notifications with a stable test account and a fresh browser context.
