# Palate

Palate is a self-hosted journal for personal oropharyngeal exercise tracking. This project provides source code only. To use Palate, run your own copy on your computer or deploy it to your own Cloudflare account. Each instance is for one person and has its own practice database.

## Personal use and medical disclaimer

The author has no medical qualifications. The app, its content, and its source code provide no medical advice, diagnosis, or treatment. The example routine, counts, and timers are tracking defaults. Consult a qualified healthcare professional about which movements, if any, are suitable for you and before changing prescribed treatment.

Use the app, its content, and its source code at your own risk. To the fullest extent permitted by applicable law, the author provides them as is, without warranties, and disclaims liability for any loss, damage, or injury arising from their use or from reliance on them.

## Run locally

Clone or download this repository and open a terminal in the project directory. Use Node.js **26.13.1**. Compatible version managers read `.node-version`. With fnm, run `fnm use --install-if-missing`.

```sh
npm ci
npm run dev
```

Open [Palate on your computer](http://127.0.0.1:8787). This setup uses a local D1 database and works without a Cloudflare account. Keep the development server on loopback and use it from the same computer. Practice data persists in the ignored `.wrangler` directory.

## Deploy a private copy to Cloudflare

Use your own Cloudflare account with Workers, D1, and Zero Trust Access, and an unused hostname in an active Cloudflare zone in that account. Install dependencies with `npm ci` from the project directory. [Cloudflare Custom Domains](https://developers.cloudflare.com/workers/configuration/routing/custom-domains/)

1. Sign in and create a D1 database. Save the database name and UUID Wrangler prints. [D1 commands](https://developers.cloudflare.com/d1/wrangler-commands/#d1-create)

   ```sh
   npx wrangler login
   npx wrangler d1 create palate-practice --update-config=false
   ```

2. In Cloudflare Zero Trust, add a self-hosted Access application for your entire hostname, leaving the path blank. Add an **Allow** policy with **Include → Emails** set to your exact sign-in address. Enable a sign-in method such as **One-time PIN**. In the application's **Additional settings**, copy its **Application Audience (AUD) Tag**. [Access setup](https://developers.cloudflare.com/cloudflare-one/access-controls/applications/http-apps/self-hosted-public-app/), [One-time PIN](https://developers.cloudflare.com/cloudflare-one/integrations/identity-providers/one-time-pin/), [Audience tag](https://developers.cloudflare.com/cloudflare-one/access-controls/applications/http-apps/authorization-cookie/validating-json/#get-your-aud-tag)

3. Copy [`wrangler.example.jsonc`](wrangler.example.jsonc) to `wrangler.jsonc`. Fill in these settings. Git ignores the completed file.

   | Setting | Value |
   | --- | --- |
   | `name` | A Worker name in your account |
   | `routes[0].pattern` | The hostname you protected with Access |
   | `vars.ACCESS_TEAM_DOMAIN` | Your team hostname, such as `your-team.cloudflareaccess.com`, without `https://` |
   | `vars.ACCESS_AUD` | The Access application's AUD tag |
   | `d1_databases[0].database_name` and `database_id` | The name and UUID from step 1 |

4. Build, migrate, and deploy. Then set `OWNER_EMAIL` to the same address you allowed in Access. Wrangler prompts for the secret value. Until you set it, the Worker serves a configuration error to signed-in requests. [Worker secrets](https://developers.cloudflare.com/workers/configuration/secrets/#adding-secrets-to-your-project)

   ```sh
   node --run deploy
   npx wrangler secret put OWNER_EMAIL
   ```

5. Open your hostname in a private window and confirm that both `/` and `/api/history` require sign-in. Sign in as the owner and confirm that the journal loads. Use `node --run deploy` for updates.

The production Worker checks the Access token and owner email before serving pages or data. Keep Access active for the entire hostname. The template disables `workers.dev` and preview URLs.

## Progress storage

D1 stores one row per practice date with the current exercise, confirmed count, revision, and completion status. The first logged session starts a 12-week calendar, and practice dates follow Europe/Amsterdam time. An unconfirmed save can be retried from the same tab after reloading. A stale client displays the latest saved progress. After midnight, start the new day's session from Today.

## Development

Run `npm test` to check the practice and access logic. `npm run build` builds browser assets with Vite and generates HTML with Eleventy. Restart `npm run dev` after editing templates or browser assets. Edit the example routine in `shared/exercises.js` and preserve its order for sessions already in progress.

## License

The source code is available for reuse under the [Zero-Clause BSD license (0BSD)](LICENSE).
