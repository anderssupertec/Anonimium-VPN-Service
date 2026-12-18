# Cardlink payment configuration

The payment integration reads these environment variables in the `auth.cjs` process (port 4000):

```env
CARDLINK_API_TOKEN=replace_with_cardlink_api_token
CARDLINK_SHOP_ID=replace_with_cardlink_shop_id
```

`CARDLINK_API_TOKEN` is used for the Bearer API request and for validating the Cardlink Postback signature:

`UPPERCASE(MD5(OutSum + ":" + InvId + ":" + CARDLINK_API_TOKEN))`

The callback endpoint is:

`POST /api/payment/callback`

Configure this URL as the Cardlink Result URL. Cardlink sends the Postback as
`application/x-www-form-urlencoded`; the public `server.cjs` proxy parses that
content type and forwards the fields to the auth service.

The backend calculates prices from its own tariff catalogue. The client must send
`items: [{ tariffId, subscriptionId, quantity }]`; client-supplied `amount` is ignored.
The order is persisted before the Cardlink API call. The callback is checked against
the stored order ID, amount, currency, and transaction ID before fulfillment.

Do not commit real Cardlink credentials to Git.
