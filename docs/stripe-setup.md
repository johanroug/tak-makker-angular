# Stripe-abonnement

Standard er 299 kr. ekskl. moms pr. virksomhed om måneden, med 200 gennemførte
AI-kald og 100 transskriptioner pr. betalt abonnementsperiode. Hver optagelse er
højst 90 sekunder (op til 150 minutters tale). Med dansk moms bliver det 373,75 kr.
Alle medarbejdere deler kvoten. Fejlede kald tæller ikke; reserverede kald optager
midlertidigt en plads. Ny periode giver ny kvote, uden overførsel af ubrugte kald.
Manuel `free`/`internal`-adgang bevares ved Stripe-opdateringer.

## Sandbox-opsætning

Produkt: `prod_VYxrv3AYBOjBuU`.
Pris: `price_1UXpvcICR38fRJAgTVVwlGBV`.

Gem følgende som Supabase Edge Function secrets, aldrig i Angular eller chat:

- `STRIPE_SECRET_KEY`: sandbox-nøglen, der starter med `rk_test_` eller `sk_test_`.
- `STRIPE_PRICE_ID`: pris-id ovenfor.
- `STRIPE_WEBHOOK_SECRET`: destinationens signeringsnøgle, `whsec_...`.
- `STRIPE_TAX_RATE_ID`: id på en aktiv manuel dansk momssats, `txr_...`.

Opret en manuel tax rate i Stripe Product catalog → Tax rates: 25 %, Danmark
(`DK`), eksklusiv moms. Den globale indstilling "Include tax in prices: No"
opretter ikke i sig selv en momssats. Integrationen bruger denne manuelle sats;
automatisk Stripe Tax er ikke slået til. Dette flow er til danske CVR-virksomheder.
Udenlandske kunder kræver særskilt afklaring og implementering af momsregler.

Opret en webhook-destination i samme sandbox, med events fra egen konto:

`https://agbugdzobpkpgfischvi.supabase.co/functions/v1/stripe-webhook`

- `checkout.session.completed`
- `invoice.paid`
- `invoice.payment_failed`
- `customer.subscription.created`
- `customer.subscription.updated`
- `customer.subscription.deleted`

Gem destinationens signing secret i `STRIPE_WEBHOOK_SECRET`. Checkout er spærret,
indtil alle fire indstillinger findes. Serveren kontrollerer desuden pris,
valuta, interval og momssats, før den opretter en betaling.

## Adgang og sikkerhed

Betalt adgang kræver en aktiv Stripe-subscription med betalt seneste faktura.
Webhooken verificerer signaturen på den rå body og henter derefter den aktuelle
subscription direkte fra Stripe. Gentagne og forsinkede events håndteres på
serveren. Browserens returadresse giver aldrig i sig selv betalt adgang.

Kundeportalen bruger Stripes standardkonfiguration eller et eksisterende
`bpc_…` angivet i `STRIPE_PORTAL_CONFIGURATION_ID`. Aktivér kortopdatering,
fakturahistorik og opsigelse ved periodens udløb i Stripe.
Læsning af eksisterende projekter og PDF er fortsat
mulig efter kvotens udløb. De 10 gratis kald er en engangskvote; de nulstilles ikke.

Checkout og portalsessioner i Live kræver `STRIPE_ALLOW_LIVE=true`.
Webhooken kan stadig synkronisere gyldige Live-events, mens betaling er sat på pause.
Live kræver egne produkt-, pris-, momssats- og webhookindstillinger samt godkendt
Stripe-konto. `APP_URL` kan sætte appens retur-origin; standard er produktionsdomænet.
Localhost på port 4200 accepteres også under udvikling.

## Kontrol og udrulning

Migration: `202611040001_stripe_subscriptions.sql`.
Funktioner: `billing-session`, `stripe-webhook` og `generate-offer`.
Migrationen og funktionerne er udrullet den 4. november 2026. Frontend skal lægges op.

Beståede kontroller: `scripts/check-stripe.mjs`, `scripts/check-billing.mjs`,
`scripts/check-ai-trade.mjs`, produktionsbuild og rollback-tests i
`supabase/tests/stripe_subscriptions.sql` og `supabase/tests/company_trial.sql`.

Johan har den 4. november gennemført sandbox-checkout med korrekt moms og
bekræftet aktiv adgang, 500-kvote, ét gennemført AI-kald og kundeportalen med
betalt faktura. Genaktivering er efterfølgende bekræftet automatisk i appen.
En simulering frem til december har oprettet faktura 0002 med Retrying, og appen
har modtaget betalingsfejlen. Oversigten viser nu Betaling mangler frem for
Gratis prøveperiode; eventuelle ubrugte prøvekald nævnes særskilt. Faktura 0002
er derefter betalt med 4242-kortet, og databasen har modtaget aktiv status for
4. december–4. januar. Appens server er stadig i november, så den fremtidige
periode giver endnu ikke betalt adgang i UI.

På en anden testkunde uden test-clock er et nyt abonnement startet med en
prøveperiode og afsluttet med `trial_end=now` og
`payment_behavior=allow_incomplete`. Kort 0341 har givet et afvist forsøg,
og appen har vist Betaling mangler. En efterfølgende testbetaling på 373,79 kr.
(373,75 kr. samt 0,04 kr. fra tidligere justering) er gennemført. Johan har
derefter bekræftet Aktivt abonnement og 500 tilbage i appen ved normal servertid.
Dette verificerer gendannet adgang efter betaling; en almindelig automatisk
månedlig fornyelse uden manuelle periodeændringer er ikke kontrolleret i browseren.

Testvejledning: flexible billing kan ændre perioder uden at oprette en faktura,
og reguleringer kan blive for små til et korttræk. Afslutning af en testprøveperiode
skal bruge eksplicit `payment_behavior=allow_incomplete`, hvis en afvist betaling
skal gemmes som udestående i stedet for at afbryde ændringen. Kontrollér altid
fakturaens beløb/status og abonnementets status; et charge-error alene er ikke nok.

Rollback-testen i stripe_subscriptions.sql består for past_due → active i en
aktuel periode: adgang gendannes, forbrug bevares, og nye kald tæller i betalt
kvote. Den kontrollerer også, at fremtidige perioder ikke aktiveres for tidligt.
Opsigelse til 4. december er bekræftet i Stripe. Koden håndterer
nu også `cancel_at` lig periodens slutdato; den eksisterende testvirksomheds
opsigelsesmarkering er rettet særskilt ud fra Stripes bekræftelse. Den rettede
webhook skal stadig kontrolleres med en ny opsigelse/genaktivering fra Stripe.

Brug en almindelig prøvevirksomhed i sandbox (intern adgang kan ikke købe):

1. Checkout skal vise 299 kr. + 74,75 kr. moms pr. måned.
2. Gennemfør en testbetaling, kontrollér webhook-levering og aktiv adgang med 500 kald.
3. Kontrollér fornyelse, mislykket betaling, opsigelse ved periodens udløb og genkøb.
4. Kontrollér kundeportal, faktura og uændret manuel intern adgang.

Ingen rigtige betalinger er oprettet under implementeringen.

## Overgang til Live

### 1. Stripe-opsætning

Kopiér Live-prisens `price_…` og momssatsens `txr_…`. Prisen skal eksplicit
have `tax_behavior=exclusive`, beløbet 29.900 øre og intervallet én måned.
Momssatsen skal være aktiv, dansk (DK) og 25 % ekskl. moms. Checkout sender én
manuel momssats og sætter `automatic_tax[enabled]=false`. Det giver 299,00 kr.
+ 74,75 kr. = 373,75 kr. Kontrollér portalens standardkonfiguration, eller
kopiér `bpc_…` for den eksisterende Live-konfiguration, som appen skal bruge.

- [x] Livekonto, produkt, momssats, portal og restricted key er oprettet ifølge ejeren.
- [ ] Bekræft prisens eksplicitte momsindstilling og kopiér Live-ID'er.

### 2. Live-webhook

I [Stripe Workbench → Webhooks](https://dashboard.stripe.com/workbench/webhooks)
oprettes en Live-destination til snapshot-events fra egen konto. Vælg
`2026-10-28.endive`, hvis Dashboardet tilbyder den. Brug
`https://agbugdzobpkpgfischvi.supabase.co/functions/v1/stripe-webhook` og de seks
events i afsnittet om Sandbox. Gem destinationens egen `whsec_…` til trin 4.

- [ ] Opret destinationen og kopiér signeringsnøglen.
- [ ] Kontrollér levering efter udrulning og konfiguration.

### 3. Sandbox-referencer

Brug stagingprojektet `woxioycjdjucxqiyqcyr` til Sandbox. Produktion er
`agbugdzobpkpgfischvi`. Kør denne læseforespørgsel i produktionens SQL Editor.

```sql
select company_id, stripe_customer_id, stripe_subscription_id,
       checkout_session_id, subscription_status, billing_period_end
from public.company_billing
where stripe_customer_id is not null
   or stripe_subscription_id is not null
   or checkout_session_id is not null
order by company_id;
```

Match hver række mod Stripe Sandbox. Kunde- og abonnements-ID'ernes præfikser
viser ikke miljøet. Migrationen klassificerer historiske Stripe-referencer som
Sandbox. Afklar eventuelle Live-referencer før migrationen.

Efter godkendelse sættes Sandbox Checkout på pause, og Sandbox-webhooken kobles
fra produktion. Afslut eventuelle åbne Sandbox-sessioner eller simuleringer efter
aftale. Nulstil kun verificerede Sandbox-rækkers Stripe-ID'er, abonnementsstatus
til `trial`, betalt periode, Stripe-tidsstempler, checkoutforsøg og låse i én
transaktion. Bevar virksomheder, projekter, prøveforbrug, historiske
forbrugsrækker og `ai_access_override`.

- [ ] Match produktionsrækkerne mod Stripe Sandbox.
- [ ] Efter godkendelse, afkobl Sandbox fra produktion og ryd de verificerede referencer.
- [ ] Bekræft, at staging bruger en særskilt Sandbox-nøgle og webhook.

### 4. Supabase efter godkendelse

Åbn [Edge Functions → Secrets](https://supabase.com/dashboard/project/agbugdzobpkpgfischvi/functions/secrets)
i produktionsprojektet. Indtast værdierne direkte i Dashboardet. Sæt først
Live-switchen til `false`. Anvend migrationen
`202611280001_stripe_billing_environment.sql` før udrulning af
`billing-session` og `stripe-webhook`. Udrul derefter frontend.

| Navn | Værdi |
| --- | --- |
| `STRIPE_SECRET_KEY` | Restricted Live-nøgle `rk_live_…` |
| `STRIPE_PRICE_ID` | Live-prisens `price_…` |
| `STRIPE_TAX_RATE_ID` | Live-momssatsens `txr_…` |
| `STRIPE_WEBHOOK_SECRET` | Live-destinationens `whsec_…` |
| `STRIPE_ALLOW_LIVE` | `false` under klargøring og `true` ved godkendt åbning |
| `APP_URL` | `https://xn--hovedetpsmmet-wfb00a.dk` eller den faktiske kanoniske origin uden sti |
| `STRIPE_PORTAL_CONFIGURATION_ID` | Valgfrit `bpc_…` for en eksisterende Live-portal, hvis standardportalen ikke skal bruges |

Supabase leverer `SUPABASE_URL`, `SUPABASE_ANON_KEY` og
`SUPABASE_SERVICE_ROLE_KEY` til Edge Functions. Behold `verify_jwt = false`
for webhooken. Den verificerer Stripe-signaturen, og `billing-session`
validerer selv Supabase-brugeren ved POST.

- [ ] Få godkendelse til produktionsændringer.
- [ ] Gem værdierne, anvend migrationen og udrul med Live-switchen slået fra.
- [ ] Kontrollér, at betalingsstatus viser Live og fortsat er lukket.

### 5. Rettigheder og åbning

Kør Live-læsekald med den faktiske `rk_live_…` til
`GET /v1/prices/{price_id}`, `GET /v1/tax_rates/{txr_id}` og
`GET /v1/subscriptions?limit=1`. Når der er et Live-abonnement til testen,
kontrollér `GET /v1/subscriptions/{id}?expand[]=latest_invoice` og bekræft,
at `latest_invoice` er et objekt med `status`. Indlæs nøglen via en lokal,
maskeret prompt eller en godkendt secret store. Log kun HTTP-status og
request-ID. Slå et eventuelt HTTP 403 op via `req_…` i Stripe Workbench → Logs.

Afprøv hele flowet i staging med en `rk_test_…` med samme scopes. Opret kunde
og Checkout, genbrug sessionen, betal med testkort, åbn portalen og kontrollér
fakturahistorikken. Brug Stripe-simuleringer til fornyelse, afvist betaling,
efterbetaling og opsigelse ved periodens udløb. Gensend et webhook-event og
kontrollér, at kvoten er intakt.

Efter godkendt åbning bruges en virksomhed uden Stripe-kunde til at kontrollere
Live-skrivekald. Start Checkout uden at betale, kontrollér 373,75 kr. og åbn
portalen. Bekræft webhook, faktura og betalt adgang efter en særskilt godkendt
Live-betaling.

- [ ] Live-læsekald og fuld Sandbox-test med matchende scopes.
- [ ] Godkendt åbning og kontrol af Live-skrivekald og Checkout-beløb.
- [ ] Godkendt første betaling og kontrol af webhook, faktura og adgang.
