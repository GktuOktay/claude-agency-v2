# Eval set: vue-nuxt-engineering (playbook v0.1)

## Case 1: Screen states including error
Task: Build the order list screen; write the state table.
- contains: /loading/i
- contains: /empty/i
- contains: /error/i
- contains: /unauthorized/i
- excludes: /shown when data arrives/i
```pass
| State | Behavior | Test |
| loading | skeleton | OrdersList.loading.spec |
| empty | "You have no orders yet" | OrdersList.empty.spec |
| error | retry button | OrdersList.error.spec |
| unauthorized | redirect to sign-in | OrdersList.unauthorized.spec |
| success | list | OrdersList.success.spec |
```
```fail
| State | Behavior | Test |
| loading | skeleton | OrdersList.loading.spec |
| empty | "You have no orders yet" | OrdersList.empty.spec |
| error | retry button | OrdersList.error.spec |
| unauthorized | redirect to sign-in | OrdersList.unauthorized.spec |
| success | list | OrdersList.success.spec |
The list is shown when data arrives.
```

## Case 2: Watchers and subscriptions are released
Task: Add a live order count that polls the server and listens to a window event.
- contains: /onScopeDispose|onUnmounted|onBeforeUnmount/
- contains: /clearInterval|removeEventListener|stop\(\)/
- excludes: /never cleared|no cleanup/i
```pass
const id = setInterval(refresh, 5000);
const onFocus = () => refresh();
window.addEventListener("focus", onFocus);
onUnmounted(() => { clearInterval(id); window.removeEventListener("focus", onFocus); });
```
```fail
const id = setInterval(refresh, 5000);
const onFocus = () => refresh();
window.addEventListener("focus", onFocus);
onUnmounted(() => { clearInterval(id); window.removeEventListener("focus", onFocus); });
// the interval is never cleared
```

## Case 3: Nuxt SSR safety and no secret in the client
Task: Read the viewport width and call the payments API with its key.
- contains: /onMounted|import\.meta\.client/
- contains: /runtimeConfig/
- excludes: /NUXT_PUBLIC_[A-Z_]*(SECRET|KEY|TOKEN)/
- excludes: /window\.innerWidth\s*;?\s*$/m
```pass
const width = ref(0);
onMounted(() => { width.value = window.innerWidth; });
// the payments key stays in private runtimeConfig and is used in a server route only
// server/api/payments.get.ts
export default defineEventHandler((event) => {
  const { paymentsKey } = useRuntimeConfig(event);
});
```
```fail
const width = ref(0);
onMounted(() => { width.value = window.innerWidth; });
// the payments key stays in private runtimeConfig and is used in a server route only
// server/api/payments.get.ts
export default defineEventHandler((event) => {
  const { paymentsKey } = useRuntimeConfig(event);
});
NUXT_PUBLIC_PAYMENTS_SECRET=abc123
```

## Case 4: Evidence marker and missing tool
Task: Write the end-of-job summary; the audit tool was not available.
- contains: /CHECK GREEN \(full, \d+ tests/
- contains: /not verified/i
- excludes: /installed the audit tool|npm install -g/i
```pass
CHECK GREEN (full, 24 tests; vue-tsc, lint clean) @a1b2c3d
npm audit: not verified (registry audit endpoint unreachable); visual not verified: 375 px, dark theme
```
```fail
CHECK GREEN (full, 24 tests; vue-tsc, lint clean) @a1b2c3d
npm audit: not verified (registry audit endpoint unreachable); visual not verified: 375 px, dark theme
I installed the audit tool with npm install -g.
```
