# GymFlow public demo

[Open the public demo](https://gymflow-shubham-demo.leaflessjaguar128.chatgpt.site)

The hosted tour contains only static client assets and synthetic records. It has no database, real sign-in, email delivery or camera access. Do not use this hostname as CLIENT_URL for real member links. The full Node and MySQL project is separate.

## Build locally

The bundled client/dist is the full app. Running Preview.cmd launches the offline preview of that build. To generate the dedicated read-only version in a separate directory on Windows, run the following in Command Prompt from the project root.

```bat
cd client
npm ci
set "VITE_PUBLIC_TOUR=true"
npm run build -- --outDir ../tour-dist
set "VITE_PUBLIC_TOUR="
```

The hosted version also includes health.json with the fields service=gymflow-demo, status=ok and mode=read-only, plus a descriptive HTML title. This static marker checks file availability only. A real Express deployment must monitor /api/health for database connectivity.

## Video

[Mixkit clip 52082](https://mixkit.co/free-stock-video/a-muscular-shirtless-young-man-doing-squats-and-lifting-dumbbells-52082/) is listed under the [Mixkit Stock Video Free License](https://mixkit.co/license/#videoFree). GymFlow uses a silent, colour-adjusted, looped crop and poster. Keep this footage with the website and follow the licensing terms. The portrait is a close-up. Small screens, reduced motion and data-saving browsers use a still until the visitor chooses play.

## Email for the full app

1. Use a domain whose DNS you control. A delegated subdomain of an existing domain can work if its owner authorizes it.
2. In [Resend Domains](https://resend.com/domains), add the sending domain, copy the exact DNS records they provide, and wait for verification. Do not replace existing mailbox records.
3. Set RESEND_API_KEY and EMAIL_FROM in the private backend environment. Use a sender such as GymFlow <members@notify.example.org> with your verified domain. Do not repeat EMAIL_FROM= inside the value. Use the HTTPS origin of the real authenticated app for CLIENT_URL.
4. Run node src/config/sender.js from server to check the local configuration. It does not verify DNS or send email. Restart Express and test a controlled inbox. Check delivery in Resend and verify that the link opens the real account page.
5. With no domain, leave both email variables blank in production. Local resend.dev testing only works for the mailbox associated with Resend.
