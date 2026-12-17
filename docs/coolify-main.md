# Deploy the NYC web apps from Git

Use Bolivar1234/linky, branch `main`, with the repository root as build context for both applications. The API worker has a separate release process. Each build consumes the Git checkout supplied by Coolify. Never fetch the moving branch again inside an image.

| Application | Dockerfile | Internal port | Readiness |
| --- | --- | --- | --- |
| linky-marketing | apps/marketing/Dockerfile | 3000 | GET /i returns 200 with NYC content |
| linky-frontend | apps/frontend/Dockerfile | 3000 | Signed-out GET / returns 200 with NYC content |

1. Back up both current application configurations and image references privately. Test Git-backed replacements on an isolated network with separate test data and no production domains. Keep marketing internal. Verify the current proxy port mappings before cutover. Both servers respect a runtime PORT override.
2. Supply the public build arguments declared in each Dockerfile. Set NEXT_PUBLIC_ROOT_DOMAIN to the bare public host, NEXT_PUBLIC_APP_URL and NEXT_PUBLIC_BASE_URL to its HTTPS origin, NEXT_PUBLIC_API_URL to the correct API origin and NEXT_PUBLIC_MARKETING_URL to the separate reachable marketing origin without /i. Preserve the current asset host, provider settings and corresponding runtime values. Rebuild after changes to public variables.
3. Preserve each app's private runtime settings using Coolify secrets. Never put credentials into public variables, Docker build arguments or the Git checkout. The marketing build runs without private blog sync by default. Check whether the current site uses external content and verify parity before switching traffic.
4. Use a single GitHub integration for main pushes. Prefer an installed Coolify GitHub App with access to this repository. If using a manual signed webhook instead, verify the delivery reaches the endpoint through the existing access policy. Keep the dashboard protected. Do not add a second Actions trigger. Turn on Auto Deploy for both resources and disable preview deployments unless separately required.
5. Verify one push with one delivery and exactly one successful build per resource at that SHA. Capture trigger type, commit, UTC timestamps, build IDs and counts on LINKY-18. Manual rebuilds do not establish automation. Confirm no additional build was queued for that push.
6. Validate marketing first, then the frontend. Run `node apps/frontend/scripts/check-public.mjs https://abtme.nyc` after cutover. Also verify profile, signed-in editor, drag, reload and mobile tap on a test account. If checks fail, switch traffic back to the saved images and configuration, stop the new trigger and record the failure on LINKY-18.
