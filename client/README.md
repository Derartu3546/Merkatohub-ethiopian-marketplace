# MerkatoHub client

React + Vite. Talks to the Express API through a dev proxy, so the httpOnly session cookie is first-party.

    npm install
    npm run dev        # http://localhost:5173  (API expected on :4000)

Backend .env for local development:

    CLIENT_URL=http://localhost:5173
    CHAPA_RETURN_URL=http://localhost:5173/payment/return
    CHAPA_CALLBACK_URL=<public https URL of the API>/api/payments/chapa/callback

Production: serve the built client and the API from the same site (or rewrite /api to the API host),
because the session cookie is SameSite=Lax. Set CLIENT_URL to the production origin.

Routes: / (shop), /products/:id, /cart, /checkout, /orders, /payment/return, /sell, /admin, /login, /register
